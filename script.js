/* Rinse Hair Salon: small enhancements. The page works without this file. */
(function () {
  'use strict';

  /* ---------- Opening hours (salon time: America/Denver) ----------
     0 = Sunday ... 6 = Saturday. [open, close] in 24h, or null = closed. */
  var HOURS = {
    0: [11, 17],
    1: null,
    2: [10, 19],
    3: [10, 19],
    4: [10, 19],
    5: [10, 19],
    6: [10, 19]
  };
  var ES = document.documentElement.lang === 'es';
  var DAY_NAMES = ES
    ? ['el domingo', 'el lunes', 'el martes', 'el miércoles', 'el jueves', 'el viernes', 'el sábado']
    : ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  var T = ES ? {
    openUntil: 'Abierto ahora · hasta las ', opensToday: 'Abre hoy a las ', tomorrow: 'mañana',
    closedOpens: 'Cerrado ahora · abre ', at: ' a las ', openNow: 'Abierto ahora', closed: 'Cerrado', closedNow: 'Cerrado ahora'
  } : {
    openUntil: 'Open now · until ', opensToday: 'Opens today at ', tomorrow: 'tomorrow',
    closedOpens: 'Closed now · opens ', at: ' at ', openNow: 'Open now', closed: 'Closed', closedNow: 'Closed now'
  };

  function salonNow() {
    var parts = new Intl.DateTimeFormat('en-US', {
      timeZone: 'America/Denver', weekday: 'short', hour: 'numeric', minute: 'numeric', hourCycle: 'h23'
    }).formatToParts(new Date());
    var get = function (type) { return parts.filter(function (p) { return p.type === type; })[0].value; };
    var day = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(get('weekday'));
    return { day: day, hour: parseInt(get('hour'), 10) + parseInt(get('minute'), 10) / 60 };
  }

  function fmt(h) {
    var suffix = h >= 12 ? 'PM' : 'AM';
    var hr = h % 12 === 0 ? 12 : h % 12;
    return hr + ' ' + suffix;
  }

  function openStatus() {
    var now = salonNow();
    var today = HOURS[now.day];
    if (today && now.hour >= today[0] && now.hour < today[1]) {
      return { open: true, text: T.openUntil + fmt(today[1]) };
    }
    if (today && now.hour < today[0]) {
      return { open: false, text: T.opensToday + fmt(today[0]) };
    }
    for (var i = 1; i <= 7; i++) {
      var d = (now.day + i) % 7;
      if (HOURS[d]) {
        var when = i === 1 ? T.tomorrow : DAY_NAMES[d];
        return { open: false, text: T.closedOpens + when + T.at + fmt(HOURS[d][0]), day: now.day };
      }
    }
    return { open: false, text: '' };
  }

  try {
    var status = openStatus();
    var statusEl = document.querySelector('[data-open-status]');
    if (statusEl && status.text) {
      statusEl.querySelector('[data-open-text]').textContent = status.text;
      statusEl.classList.toggle('is-open', status.open);
    }
    var todayRow = document.querySelector('[data-hours] tr[data-day="' + salonNow().day + '"]');
    if (todayRow) todayRow.classList.add('is-today');
  } catch (e) { /* keep static hours text */ }

  /* ---------- GPS card HUD: salon clock + open/closed ---------- */
  var hudTime = document.querySelector('[data-hud-time]');
  var hudStatus = document.querySelector('[data-hud-status]');
  function updateHud() {
    try {
      if (hudTime) {
        hudTime.textContent = new Intl.DateTimeFormat('en-US', {
          timeZone: 'America/Denver', hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
        }).format(new Date());
      }
      if (hudStatus) {
        var s = openStatus();
        hudStatus.textContent = s.open ? T.openNow : T.closed;
        [].forEach.call(document.querySelectorAll('.gps-place [data-hud-status]'), function (el) { el.textContent = s.open ? T.openNow : T.closedNow; });
        hudStatus.classList.toggle('is-open', s.open);
        hudStatus.classList.toggle('is-closed', !s.open);
      }
    } catch (e) { /* keep static text */ }
  }
  updateHud();
  setInterval(updateHud, 30000);

  /* ---------- Map screen: stand the markers up on the tilted map ---------- */
  var mapScreen = document.querySelector('.gps-screen');
  function placeMarkers() {
    if (!mapScreen) return;
    var box = mapScreen.getBoundingClientRect();
    if (!box.width) return;
    mapScreen.querySelectorAll('[data-anchor]').forEach(function (m) {
      var a = document.getElementById(m.getAttribute('data-anchor'));
      if (!a) return;
      var r = a.getBoundingClientRect();
      m.style.left = ((r.left + r.width / 2 - box.left) / box.width * 100) + '%';
      m.style.top = ((r.top + r.height / 2 - box.top) / box.height * 100) + '%';
    });
  }
  if (mapScreen) {
    placeMarkers();
    window.addEventListener('load', placeMarkers);
    if ('ResizeObserver' in window) new ResizeObserver(placeMarkers).observe(mapScreen);
    else window.addEventListener('resize', placeMarkers);
  }

  /* ---------- Header shadow on scroll ---------- */
  var header = document.querySelector('.site-header');
  var onScroll = function () { header.classList.toggle('is-scrolled', window.scrollY > 8); };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- Mobile menu ---------- */
  var toggle = document.querySelector('.nav-toggle');
  var nav = document.getElementById('site-nav');
  function setMenu(open) {
    toggle.setAttribute('aria-expanded', String(open));
    nav.classList.toggle('is-open', open);
  }
  toggle.addEventListener('click', function () {
    setMenu(toggle.getAttribute('aria-expanded') !== 'true');
  });
  nav.addEventListener('click', function (e) {
    if (e.target.closest('a')) setMenu(false);
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') setMenu(false);
  });

  /* ---------- Reveal on scroll ---------- */
  var reveals = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          io.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    reveals.forEach(function (el) { io.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add('is-visible'); });
  }

  /* ---------- Gallery lightbox ---------- */
  var box = document.querySelector('.lightbox');
  if (box && typeof box.showModal === 'function') {
    var boxImg = box.querySelector('img');
    document.querySelectorAll('[data-full]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var thumb = btn.querySelector('img');
        boxImg.src = btn.getAttribute('data-full');
        boxImg.alt = thumb ? thumb.alt : '';
        box.showModal();
      });
    });
    box.addEventListener('click', function (e) {
      if (e.target === box || e.target.closest('.lightbox-close')) box.close();
    });
  }

  /* ---------- Gallery tabs + swipe strip ----------
     One category at a time (Color, Barbershop, The salon) in a single
     row that scrolls sideways; the arrows move it about one screen. */
  var gTabs = document.querySelectorAll('.g-tab');
  if (gTabs.length) {
    var gPrev = document.querySelector('.g-arrow[data-dir="-1"]');
    var gNext = document.querySelector('.g-arrow[data-dir="1"]');
    var activeStrip = function () {
      var panel = document.querySelector('.g-panel:not([hidden])');
      return panel && panel.querySelector('.g-strip');
    };
    var syncArrows = function () {
      var st = activeStrip();
      if (!st || !gPrev) return;
      gPrev.disabled = st.scrollLeft < 4;
      gNext.disabled = st.scrollLeft + st.clientWidth > st.scrollWidth - 4;
    };
    gTabs.forEach(function (tab) {
      tab.addEventListener('click', function () {
        gTabs.forEach(function (t) {
          var on = t === tab;
          t.setAttribute('aria-selected', on ? 'true' : 'false');
          document.getElementById(t.getAttribute('aria-controls')).hidden = !on;
        });
        var st = activeStrip();
        if (st) { st.style.scrollBehavior = 'auto'; st.scrollLeft = 0; st.style.scrollBehavior = ''; }
        syncArrows();
      });
      tab.addEventListener('keydown', function (e) {
        if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
        var list = Array.prototype.slice.call(gTabs);
        var i = list.indexOf(tab) + (e.key === 'ArrowRight' ? 1 : -1);
        var next = list[(i + list.length) % list.length];
        next.focus(); next.click();
      });
    });
    document.querySelectorAll('.g-arrow').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var st = activeStrip();
        if (st) st.scrollBy({ left: Number(btn.getAttribute('data-dir')) * st.clientWidth * 0.8 });
      });
    });
    document.querySelectorAll('.g-strip').forEach(function (st) {
      st.addEventListener('scroll', syncArrows, { passive: true });
    });
    window.addEventListener('resize', syncArrows);
    window.addEventListener('load', syncArrows);
    syncArrows();
  }

  /* ---------- Scroll tour ("Come on in") ----------
     The stage stays pinned while the page scrolls through the section, and
     the scroll position (0 at the start, 1 at the end) drives everything:
     the first photo opens out of an arch,
     and each photo drifts forward and hands over to the next one.
     Visitors who ask for reduced motion get the plain photo list instead. */
  var tour = document.querySelector('[data-tour]');
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (tour && !reduceMotion && window.requestAnimationFrame) {
    try { initTour(tour); } catch (e) { tour.classList.remove('is-live'); }
  }

  function initTour(tour) {
    /* Timeline, as fractions of the scroll through the section.
       in/full: the photo fades in; out/gone: the next photo takes over.
       cap: when the caption is on screen. drift: slow zoom over the photo's
       time on screen; push: the extra zoom as it hands over. */
    var TIMELINE = [
      { in: 0, full: 0, out: 0.17, gone: 0.25, cap: [0.10, 0.18], drift: 0.06, push: 0.3 },
      { in: 0.17, full: 0.25, out: 0.34, gone: 0.42, cap: [0.25, 0.35], drift: 0.03, push: 0.1 },
      { in: 0.34, full: 0.42, out: 0.51, gone: 0.59, cap: [0.42, 0.52], drift: 0.04, push: 0.12 },
      { in: 0.51, full: 0.59, out: 0.68, gone: 0.76, cap: [0.59, 0.69], drift: 0.03, push: 0.1 },
      { in: 0.68, full: 0.76, out: 2, gone: 2, cap: [0.76, 0.86], drift: 0.04, push: 0 }
    ];
    var ARCH_OPEN = [0.01, 0.11];   // the first photo opens from the arch to full screen
    var END_CARD = [0.86, 0.92];    // "Your chair is waiting" fades in

    var stage = tour.querySelector('.tour-stage');
    var intro = tour.querySelector('.tour-intro');
    var end = tour.querySelector('.tour-end');
    var endInner = tour.querySelector('.tour-end-inner');
    var rail = tour.querySelector('.tour-rail');
    var railItems = rail.querySelectorAll('li');
    var railFill = tour.querySelector('.tour-rail-line i');
    var skip = tour.querySelector('.tour-skip');
    var scenes = [].map.call(tour.querySelectorAll('.tour-scene'), function (el, i) {
      var focus = (el.getAttribute('data-focus') || '0.5 0.5').split(' ').map(parseFloat);
      return { el: el, img: el.querySelector('img'), cap: el.querySelector('.tour-caption'), focus: focus, t: TIMELINE[i] };
    });

    tour.classList.add('is-live');

    var W, H, arch = {}, blurOK = false;

    function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
    function range(p, a, b) { return b <= a ? (p >= a ? 1 : 0) : clamp((p - a) / (b - a), 0, 1); }
    function smooth(t) { return t * t * (3 - 2 * t); }
    function lerp(a, b, t) { return a + (b - a) * t; }

    /* Size each photo so it just covers the stage, placed so its focus point
       stays in view on both wide and tall screens. The whole photo is laid
       out (not cropped), so zooming out can show the parts off screen. */
    function measure(sc) {
      var iw = sc.img.naturalWidth || +sc.img.getAttribute('width');
      var ih = sc.img.naturalHeight || +sc.img.getAttribute('height');
      var k = Math.max(W / iw, H / ih), dw = iw * k, dh = ih * k;
      sc.lx = (W - dw) * sc.focus[0];
      sc.ly = (H - dh) * sc.focus[1];
      sc.img.style.width = dw.toFixed(1) + 'px';
      sc.img.style.height = dh.toFixed(1) + 'px';
      sc.fx = sc.lx + sc.focus[0] * dw;
      sc.fy = sc.ly + sc.focus[1] * dh;
      return { iw: iw, ih: ih, k: k };
    }

    function layout() {
      W = stage.clientWidth;
      H = stage.clientHeight;
      var VH = Math.min(window.innerHeight, H);
      blurOK = W >= 900 && window.matchMedia('(pointer: fine)').matches;

      // The arch: below the intro title, above the bottom edge (and the phone call bar).
      var top = Math.max(VH * 0.34, intro.offsetTop + intro.offsetHeight + 28);
      var bottom = W <= 720 ? 104 : 40;
      var h = Math.max(VH - top - bottom, 180);
      var w = Math.min(h / 1.3, W - 48);
      h = Math.min(h, w * 1.45);
      arch = { x: (W - w) / 2, y: top, w: w, h: h };

      scenes.forEach(measure);

      // Inside the arch the whole storefront shows: the photo shrinks to
      // just cover the arch, keeping the sign and the door in view.
      var m = measure(scenes[0]);
      var ka = Math.max(w / m.iw, h / m.ih);
      arch.s = ka / m.k;
      arch.tx = arch.x + (w - m.iw * ka) * 0.5;
      arch.ty = arch.y + (h - m.ih * ka) * 0.3;
    }

    function show(el, on) { el.style.visibility = on ? 'visible' : 'hidden'; }

    function render(p) {
      // Intro title leaves as the arch opens
      var introOut = range(p, 0, 0.07);
      intro.style.opacity = 1 - introOut;
      intro.style.transform = 'translate3d(0,' + (-40 * introOut).toFixed(1) + 'px,0)';
      show(intro, introOut < 1);

      var e = smooth(range(p, ARCH_OPEN[0], ARCH_OPEN[1]));

      scenes.forEach(function (sc, i) {
        var t = sc.t;
        var enter = i === 0 ? 1 : smooth(range(p, t.in, t.full));
        var leave = range(p, t.out, t.gone);
        var on = enter > 0 && leave < 1;
        show(sc.el, on);
        if (!on) { show(sc.cap, false); return; }
        sc.el.style.opacity = enter;

        var life = range(p, i === 0 ? ARCH_OPEN[1] : t.in, Math.min(t.gone, 1));
        var z = 1 + t.drift * life + t.push * leave * leave;
        var s = 1, tx = sc.lx, ty = sc.ly;
        if (i === 0 && e < 1) {
          s = lerp(arch.s, 1, e); tx = lerp(arch.tx, sc.lx, e); ty = lerp(arch.ty, sc.ly, e);
        }
        var X = z * tx + sc.fx * (1 - z);
        var Y = z * ty + sc.fy * (1 - z);
        sc.img.style.transform = 'translate3d(' + X.toFixed(2) + 'px,' + Y.toFixed(2) + 'px,0) scale(' + (z * s).toFixed(4) + ')';
        if (blurOK) {
          var b = Math.max((1 - enter) * 10, leave * 10);
          sc.img.style.filter = b > 0.2 ? 'blur(' + b.toFixed(1) + 'px)' : '';
        }

        var cIn = smooth(range(p, t.cap[0], t.cap[0] + 0.04));
        var cOut = smooth(range(p, t.cap[1] - 0.04, t.cap[1]));
        var cv = cIn * (1 - cOut);
        sc.cap.style.opacity = cv;
        sc.cap.style.transform = 'translate3d(0,' + ((1 - cIn) * 32 - cOut * 32).toFixed(1) + 'px,0)';
        show(sc.cap, cv > 0.01);
      });

      // The arch around the storefront
      var front = scenes[0].el;
      var clip = '';
      if (e < 1) {
        var k = 1 - e, R = arch.w / 2 * k, r = 18 * k;
        clip = 'inset(' + (arch.y * k).toFixed(1) + 'px ' + ((W - arch.x - arch.w) * k).toFixed(1) + 'px ' +
          ((H - arch.y - arch.h) * k).toFixed(1) + 'px ' + (arch.x * k).toFixed(1) + 'px round ' +
          R.toFixed(1) + 'px ' + R.toFixed(1) + 'px ' + r.toFixed(1) + 'px ' + r.toFixed(1) + 'px)';
      }
      front.style.webkitClipPath = clip;
      front.style.clipPath = clip;

      // Closing card
      var ev = smooth(range(p, END_CARD[0], END_CARD[1]));
      end.style.opacity = ev;
      endInner.style.transform = 'translate3d(0,' + ((1 - ev) * 28).toFixed(1) + 'px,0)';
      show(end, ev > 0.01);

      // Rail (only while the photos fill the screen) and skip link
      var railOn = e * (1 - ev);
      rail.style.opacity = railOn;
      show(rail, railOn > 0.01);
      // the photo that is fully on screen (half way through its fade-in)
      var active = 0;
      for (var q = 1; q < TIMELINE.length; q++) if (p >= (TIMELINE[q].in + TIMELINE[q].full) / 2) active = q;
      for (var j = 0; j < railItems.length; j++) railItems[j].classList.toggle('is-active', j === active);
      railFill.style.transform = 'scaleY(' + p.toFixed(4) + ')';
      skip.classList.toggle('is-hidden', p < 0.02 || p > 0.86);
    }

    /* Scroll sets the target; each frame eases the current value toward it,
       which gives the slow, cinematic follow of the video. */
    var target = 0, current = null, running = false;

    function readScroll() {
      var span = tour.offsetHeight - stage.offsetHeight;
      target = span > 0 ? clamp(-tour.getBoundingClientRect().top / span, 0, 1) : 0;
    }
    function tick() {
      var d = target - current;
      current = Math.abs(d) < 0.0004 ? target : current + d * 0.14;
      render(current);
      if (current !== target) { requestAnimationFrame(tick); } else { running = false; }
    }
    function kick() {
      readScroll();
      if (current === null) { current = target; render(current); return; }
      if (!running && current !== target) { running = true; requestAnimationFrame(tick); }
    }
    function relayout() { layout(); if (current !== null) render(current); kick(); }

    layout();
    kick();
    window.addEventListener('scroll', kick, { passive: true });
    window.addEventListener('resize', relayout);
    scenes.forEach(function (sc) {
      if (!sc.img.complete) sc.img.addEventListener('load', relayout);
    });

    // The browser won't lazy-load photos it can't see yet, so start loading
    // all of them once the tour is about two screens away.
    function loadPhotos() { scenes.forEach(function (sc) { sc.img.loading = 'eager'; if (sc.img.decode) sc.img.decode().catch(function () {}); }); }
    if ('IntersectionObserver' in window) {
      var near = new IntersectionObserver(function (entries) {
        if (entries[0].isIntersecting) { loadPhotos(); near.disconnect(); }
      }, { rootMargin: '200% 0px' });
      near.observe(tour);
    } else {
      loadPhotos();
    }
  }

  /* ---------- Product show: pinned scroll story ----------
     A 3D turntable with the six products: each one turns to the front
     under the light while its card says what the salon uses it for.
     Reduced motion: the line-up and the six cards, still. */
  var prodshow = document.querySelector('[data-prodshow]');
  if (prodshow) {
    try { initProdShow(prodshow, reduceMotion || !window.requestAnimationFrame); } catch (e) { prodshow.classList.remove('is-live', 'is-ready'); }
  }

  function initProdShow(root, still) {
    var stage = root.querySelector('.ps-stage');
    var world = root.querySelector('.ps-world'), ring = root.querySelector('.ps-ring');
    var disc = root.querySelector('.ps-disc');
    var word = root.querySelector('.ps-word'), spot = root.querySelector('.ps-spot');
    var bar = root.querySelector('.ps-bar span');
    var intro = root.querySelector('.ps-intro'), last = root.querySelector('.ps-last');
    var items = [].map.call(root.querySelectorAll('.ps-item'), function (el) {
      return { key: el.getAttribute('data-key'), el: el, img: el.querySelector('img'), cap: el.querySelector('figcaption') };
    });
    var infos = [].slice.call(root.querySelectorAll('.ps-info'));
    var N = items.length, STEP = 360 / N;
    /* product height in px at scale 1 */
    var BASE = { redken: 340, kenra: 300, joico: 330, matrix: 220, k18: 320, biolage: 250 };

    /* Scroll map (0 = section top, 1 = end):
       0–.10 intro title, the turntable swings in;
       .10–.86 one slot per product: it holds in front with its card, then turns on;
       .86–1 finale: the camera rises over the whole shelf. */
    var P0 = .10, P1 = .86;

    var dust = root.querySelector('.ps-dust'), motes = [];
    for (var i = 0; i < 26; i++) {
      var m = document.createElement('i'), d = 1.5 + Math.random() * 2.5;
      m.style.width = m.style.height = d + 'px';
      m.style.left = (Math.random() * 100) + '%';
      dust.appendChild(m);
      motes.push({ el: m, y: Math.random(), speed: .3 + Math.random() * .9, sway: Math.random() * 6.28, a: .25 + Math.random() * .6 });
    }

    function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
    function ease(t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
    function mix(a, b, t) { return a + (b - a) * t; }

    var W, H, S, R, CX, FLOOR, PERSP, narrow;
    function measure() {
      W = stage.clientWidth; H = stage.clientHeight;
      narrow = W < 820;
      if (narrow) {
        /* card on top, turntable centred below it, above the call bar */
        S = Math.max(.5, Math.min(.85, (H - 440) / 400, W / 440));
        R = Math.min(W * .4, 190);
        CX = W / 2;
        FLOOR = H - (W <= 720 ? 150 : 90);
        PERSP = 900;
      } else {
        /* card on the left, turntable on the right */
        S = Math.max(.6, Math.min(1.15, (H - 260) / 420, W / 1250));
        R = Math.min(440 * S, W * .25);
        CX = W * .64;
        FLOOR = H - Math.round(H * .13);
        PERSP = 1500;
      }
      stage.style.setProperty('--floor', (H - FLOOR) + 'px');
      world.style.perspective = PERSP + 'px';
      var dd = R * 2.3;
      disc.style.width = disc.style.height = dd.toFixed(0) + 'px';
      disc.style.transform = 'rotateX(90deg) translate(' + (-dd / 2).toFixed(1) + 'px,' + (-dd / 2).toFixed(1) + 'px)';
      items.forEach(function (it) { it.img.style.height = ((BASE[it.key] || 300) * S).toFixed(1) + 'px'; });
    }

    /* where the shelf is for a scroll position p */
    function state(p) {
      var f, tilt, zoom, fin = 0, mid = 0;   // mid: 1 = turntable centred (intro, finale)
      if (p < P0) {
        var t = ease(clamp(p / P0));
        f = -1.2 + t * 1.2; tilt = mix(28, 15, t); zoom = mix(.82, 1, t); mid = 1 - t;
      } else if (p < P1) {
        var u = (p - P0) / (P1 - P0) * N, k = Math.floor(u), fr = u - k;
        f = k >= N - 1 ? N - 1 : k + ease(clamp((fr - .66) / .34));
        tilt = 15; zoom = 1;
      } else {
        fin = ease(clamp((p - P1) / (1 - P1)));
        f = N - 1 + fin; tilt = mix(15, 22, fin); zoom = mix(1, narrow ? .8 : .74, fin); mid = fin;
      }
      return { f: f, tilt: tilt, zoom: zoom, fin: fin, mid: mid };
    }

    function render(p) {
      var st = state(p), rad = Math.PI / 180;
      var R2 = R * st.zoom;
      /* lift the ring so the product in front stands on the floor line */
      var front = R2 * Math.sin(st.tilt * rad);
      var depth = R2 - R2 * Math.cos(st.tilt * rad);
      var top = FLOOR - front * PERSP / (PERSP + depth) + st.fin * H * .05;
      var cx = mix(CX, W / 2, st.mid);
      ring.style.left = cx.toFixed(1) + 'px';
      world.style.perspectiveOrigin = cx.toFixed(0) + 'px ' + Math.round(FLOOR - H * .45) + 'px';
      ring.style.top = top.toFixed(1) + 'px';
      ring.style.transform = 'translateZ(' + (-R2).toFixed(1) + 'px) rotateX(' + (-st.tilt).toFixed(2) + 'deg) rotateY(' + (-st.f * STEP).toFixed(2) + 'deg)';

      items.forEach(function (it, k) {
        var a = k * STEP;
        var ang = (k - st.f) * STEP * rad;
        var c = Math.cos(ang);                     // 1 = in front, -1 = at the back
        var near = Math.pow((c + 1) / 2, 3);        // 1 in front, falls off fast to the sides
        var light = .22 + .78 * near;
        var hero = 1 + .32 * Math.pow((c + 1) / 2, 6) * (1 - st.fin);   // the front product steps up
        light = mix(light, .55 + .45 * (c + 1) / 2, st.fin);
        it.el.style.transform = 'rotateY(' + a.toFixed(2) + 'deg) translateZ(' + R2.toFixed(1) + 'px) rotateY(' + (-a + st.f * STEP).toFixed(2) + 'deg) rotateX(' + st.tilt.toFixed(2) + 'deg) scale(' + (st.zoom * hero).toFixed(3) + ') translate(-50%,-100%)';
        var lq = Math.round(light * 20) / 20;      // step of .05: repaint only when it visibly changes
        if (it.lq !== lq) { it.lq = lq; it.el.style.filter = lq >= 1 ? '' : 'brightness(' + lq.toFixed(2) + ')'; }
        it.cap.style.opacity = (st.fin * clamp((c + .3) / .6)).toFixed(3);
      });

      /* the card of the product in front */
      var u = (p - P0) / (P1 - P0) * N;
      infos.forEach(function (card, k) {
        var end = k === N - 1 ? k + .98 : k + .72;
        var o = Math.min(clamp((u - k + .04) / .12), clamp((end - u) / .1));
        card.style.opacity = o.toFixed(3);
        card.style.visibility = o > .01 ? 'visible' : 'hidden';
        var shift = (1 - o) * (u < k + .3 ? 24 : -24);
        card.style.transform = (narrow ? '' : 'translateY(-50%) ') + 'translateY(' + shift.toFixed(1) + 'px)';
      });

      var oi = clamp((P0 - .015 - p) / .03);
      intro.style.opacity = oi.toFixed(3);
      intro.style.visibility = oi > .01 ? 'visible' : 'hidden';
      intro.style.transform = 'translateY(' + ((1 - oi) * -20).toFixed(1) + 'px)';
      var ol = clamp((p - P1 - .03) / .05);
      last.style.opacity = ol.toFixed(3);
      last.style.visibility = ol > .01 ? 'visible' : 'hidden';
      last.style.transform = 'translateY(' + ((1 - ol) * 20).toFixed(1) + 'px)';

      word.style.transform = 'translate(' + ((.15 - p * 1.1) * W).toFixed(1) + 'px,-60%)';
      spot.style.left = (cx / W * 100).toFixed(2) + '%';
      spot.style.opacity = (.75 + .25 * Math.sin(p * Math.PI)).toFixed(3);
      spot.style.transform = 'scaleX(' + (1 + st.fin * .6).toFixed(3) + ')';

      motes.forEach(function (m) {
        var yy = ((m.y - p * m.speed) % 1 + 1) % 1;
        m.el.style.transform = 'translate(' + (Math.sin(m.sway + p * 9) * 14).toFixed(1) + 'px,' + (yy * H).toFixed(1) + 'px)';
        m.el.style.opacity = (Math.min(yy * 3, 1) * m.a).toFixed(2);
      });
      bar.style.width = (p * 100).toFixed(1) + '%';
    }

    root.classList.add('is-ready');
    if (still) return;   /* CSS shows the line-up and all six cards */

    root.classList.add('is-live');
    /* scroll sets the target; each frame eases toward it for a smooth follow */
    var target = 0, current = null, running = false;
    function readScroll() {
      var r = root.getBoundingClientRect();
      var span = r.height - stage.clientHeight;
      target = span > 0 ? clamp(-r.top / span) : 0;
    }
    function tick() {
      var d = target - current;
      current = Math.abs(d) < .0003 ? target : current + d * .14;
      render(current);
      if (current !== target) { requestAnimationFrame(tick); } else { running = false; }
    }
    function kick() {
      readScroll();
      if (current === null) { current = target; render(current); return; }
      if (!running && current !== target) { running = true; requestAnimationFrame(tick); }
    }
    window.addEventListener('scroll', kick, { passive: true });
    window.addEventListener('resize', function () { measure(); render(current || 0); kick(); });
    /* load the photos early so they are ready when the section arrives */
    items.forEach(function (it) { it.img.loading = 'eager'; if (it.img.decode) it.img.decode().catch(function () {}); });
    measure(); kick();
  }

  /* ---------- Footer year ---------- */
  var year = document.querySelector('[data-year]');
  if (year) year.textContent = new Date().getFullYear();

  /* ---------- Logo: jump straight back to the very top ---------- */
  var brand = document.querySelector('.brand');
  if (brand) brand.addEventListener('click', function (e) {
    e.preventDefault();
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    if (location.hash) history.replaceState(null, '', location.pathname + location.search);
  });
})();
