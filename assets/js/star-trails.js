/* Zhenhao Ni — colour mode, sidebar star-trail plate, news rail, scroll-spy.
   The trail field is rendered once per size/mode; rotation is a CSS animation. */
(function () {
  var root = document.documentElement;
  var lightMq = window.matchMedia('(prefers-color-scheme: light)');
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Colour mode ---------- */
  function syncBody() {
    if (!document.body) return;
    var mode = root.dataset.mode || 'dark';
    document.body.classList.toggle('dark-mode', mode === 'dark');
    document.body.classList.toggle('light-mode', mode === 'light');
    var tc = document.querySelector('meta[name="theme-color"]');
    if (tc) tc.setAttribute('content', mode === 'dark' ? '#0E0E10' : '#F5F2EC');
  }

  function applyPref(pref) {
    if (pref !== 'light' && pref !== 'dark') pref = 'auto';
    root.dataset.pref = pref;
    root.dataset.mode = pref === 'auto' ? (lightMq.matches ? 'light' : 'dark') : pref;
    syncBody();
    document.querySelectorAll('.modes button').forEach(function (b) {
      var on = b.dataset.pref === pref;
      b.classList.toggle('on', on);
      b.setAttribute('aria-checked', on ? 'true' : 'false');
    });
  }

  document.querySelectorAll('.modes button').forEach(function (b) {
    b.setAttribute('role', 'radio');
    b.addEventListener('click', function () {
      try { localStorage.setItem('tr-mode', b.dataset.pref); } catch (e) {}
      applyPref(b.dataset.pref);
    });
  });

  if (lightMq.addEventListener) {
    lightMq.addEventListener('change', function () {
      if (root.dataset.pref === 'auto') applyPref('auto');
    });
  }
  applyPref(root.dataset.pref || 'auto');

  /* Local preview: publication layout switcher */
  function applyLayout(v) {
    root.dataset.layout = v === 'grid' ? 'grid' : 'spread';
    document.querySelectorAll('.layouts button').forEach(function (b) {
      b.classList.toggle('on', b.dataset.layout === root.dataset.layout);
    });
  }
  document.querySelectorAll('.layouts button').forEach(function (b) {
    b.addEventListener('click', function () { applyLayout(b.dataset.layout); });
  });
  applyLayout(root.dataset.layout);

  /* ---------- Sidebar star-trail plate ---------- */
  var sideBg = document.querySelector('#_sidebar .sidebar-bg');
  var field = null, canvas = null, ctx = null;
  var D2R = Math.PI / 180;

  /* One exposure: every star sweeps the same angle, so arcs read as a single
     clean photograph. Most stars are faint; only a handful carry the image. */
  var EXPOSURE = 32 * D2R;
  var stars = (function () {
    var seed = 41;
    function r() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }
    var list = [];
    for (var i = 0; i < 1150; i++) {
      var mag = Math.pow(r(), 4.2), t = r();
      list.push({
        u: Math.pow(r(), 0.62),          /* radius as a fraction of the field */
        a0: r() * Math.PI * 2,
        len: EXPOSURE * (0.97 + r() * 0.06),
        mag: mag,
        col: t < 0.72 ? 0 : t < 0.92 ? 1 : 2,
        w: 0.35 + mag * 0.95
      });
    }
    return list;
  })();

  if (sideBg) {
    field = document.createElement('div');
    field.className = 'trail-field';
    canvas = document.createElement('canvas');
    field.appendChild(canvas);
    var veil = document.createElement('div');
    veil.className = 'trail-veil';
    sideBg.appendChild(field);
    sideBg.appendChild(veil);
    ctx = canvas.getContext('2d');
  }

  var drawn = { w: 0, h: 0, mode: '' };

  function drawPlate(force) {
    if (!ctx) return;
    var w = sideBg.clientWidth, h = sideBg.clientHeight;
    var mode = root.dataset.mode || 'dark';
    if (!force && w === drawn.w && h === drawn.h && mode === drawn.mode) return;
    if (w < 10 || h < 10) return;
    drawn = { w: w, h: h, mode: mode };

    /* Pole sits near the top-right of the plate, so arcs sweep across it
       instead of forming a target around the centre */
    var px = w / 2 + 112;
    var py = Math.max(80, Math.min(160, h * 0.13));
    var R = Math.ceil(Math.min(1300, Math.hypot(Math.max(px, w - px), Math.max(py, h - py))));

    /* Keep the backing bitmap bounded: a few MB, not hundreds */
    var dpr = Math.min(window.devicePixelRatio || 1, 2, 2800 / (2 * R));
    canvas.width = Math.round(2 * R * dpr);
    canvas.height = Math.round(2 * R * dpr);
    field.style.width = field.style.height = (2 * R) + 'px';
    field.style.left = (px - R) + 'px';
    field.style.top = (py - R) + 'px';

    var dark = mode === 'dark';
    /* warm white, pale blue-white, faint amber */
    var cols = dark
      ? ['238,232,222', '214,224,240', '228,196,156']
      : ['40,36,31', '52,60,74', '122,88,52'];

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, 2 * R, 2 * R);
    ctx.lineCap = 'round';

    /* very soft sky glow around the pole */
    var g = ctx.createRadialGradient(R, R, 0, R, R, R * 0.7);
    g.addColorStop(0, dark ? 'rgba(110,90,68,.12)' : 'rgba(138,95,53,.04)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 2 * R, 2 * R);

    for (var i = 0; i < stars.length; i++) {
      var s = stars[i];
      var rad = 48 + s.u * (R - 48);
      var fall = Math.max(0.35, 1.15 - rad / 1100);
      var a = (dark ? 0.055 + s.mag * 0.62 : 0.04 + s.mag * 0.4) * fall;
      ctx.strokeStyle = 'rgba(' + cols[s.col] + ',' + a.toFixed(3) + ')';
      ctx.lineWidth = s.w;
      if (dark && s.mag > 0.8) {
        ctx.shadowColor = 'rgba(' + cols[s.col] + ',.35)';
        ctx.shadowBlur = 3;
      }
      ctx.beginPath();
      ctx.arc(R, R, rad, s.a0, s.a0 + s.len);
      ctx.stroke();
      ctx.shadowBlur = 0;
    }

    /* Polaris */
    ctx.strokeStyle = dark ? 'rgba(248,242,232,.9)' : 'rgba(26,24,21,.75)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.arc(R, R, 6, 1.1, 1.1 + 38 * D2R);
    ctx.stroke();
  }

  var resizeTimer = 0;
  function scheduleDraw() {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () { drawPlate(false); }, 120);
  }

  new MutationObserver(function () { drawPlate(true); }).observe(root, {
    attributes: true,
    attributeFilter: ['data-mode']
  });
  window.addEventListener('resize', scheduleDraw);
  var drawer = document.getElementById('_drawer');
  if (drawer) drawer.addEventListener('hy-drawer-transitioned', function () { drawPlate(false); });
  drawPlate(true);
  /* Hydejack may resize the sidebar after its JS boots */
  setTimeout(function () { drawPlate(false); }, 600);

  /* ---------- Page behaviour (re-bound after Hydejack push-state) ---------- */
  var activeList = null;
  var revealObserver = null;

  function updateRail() {
    if (!activeList) return;
    var wrap = activeList.closest('.news-wrap');
    var thumb = wrap && wrap.querySelector('.news-thumb');
    if (!thumb) return;
    var max = activeList.scrollHeight - activeList.clientHeight;
    wrap.classList.toggle('no-scroll', max <= 2);
    var h = Math.max(0.18, activeList.clientHeight / activeList.scrollHeight);
    var p = max > 0 ? activeList.scrollTop / max : 0;
    thumb.style.height = (h * 100) + '%';
    thumb.style.top = (p * (1 - h) * 100) + '%';
  }

  function isHome() {
    var p = location.pathname.replace(/\/+$/, '');
    return p === '' || p === '/index.html';
  }

  function updateSpy() {
    var links = Array.prototype.slice.call(document.querySelectorAll('.sidebar-nav a.sidebar-nav-item'));
    if (!links.length) return;

    if (!isHome()) {
      links.forEach(function (a) {
        var href = (a.getAttribute('href') || '').split('#')[0];
        a.classList.toggle('active', !!href && href !== '/' && location.pathname.indexOf(href) === 0);
      });
      return;
    }

    var items = links.map(function (a) {
      var href = a.getAttribute('href') || '';
      var id = href === '/' ? 'about' : href.split('#')[1];
      return { link: a, target: id ? document.getElementById(id) : null };
    });
    var y = window.scrollY + window.innerHeight * 0.35, idx = 0;
    items.forEach(function (it, i) {
      if (it.target && it.target.getBoundingClientRect().top + window.scrollY <= y) idx = i;
    });
    items.forEach(function (it, i) {
      it.link.classList.toggle('active', !!it.target && i === idx);
    });
  }

  function bindAnchors() {
    document.querySelectorAll('.sidebar-nav a.sidebar-nav-item').forEach(function (a) {
      if (a.dataset.trBound) return;
      a.dataset.trBound = '1';
      a.addEventListener('click', function (ev) {
        if (!isHome()) return;
        var href = a.getAttribute('href') || '';
        var behavior = reduceMotion ? 'auto' : 'smooth';
        if (href === '/') {
          ev.preventDefault();
          if (drawer && drawer.close) drawer.close();
          history.replaceState(null, '', '/');
          window.scrollTo({ top: 0, behavior: behavior });
        } else if (href.indexOf('/#') === 0) {
          var el = document.getElementById(href.slice(2));
          if (el) {
            ev.preventDefault();
            if (drawer && drawer.close) drawer.close();
            history.replaceState(null, '', href);
            el.scrollIntoView({ behavior: behavior, block: 'start' });
          }
        }
      });
    });
  }

  function initPage() {
    syncBody();

    var list = document.querySelector('.news-wrap .news-list');
    if (list && list !== activeList) list.addEventListener('scroll', updateRail, { passive: true });
    activeList = list;
    updateRail();

    if (revealObserver) revealObserver.disconnect();
    revealObserver = null;
    var reveals = document.querySelectorAll('.reveal');
    if (!root.dataset.shot && !reduceMotion && 'IntersectionObserver' in window && reveals.length) {
      root.classList.add('js-reveal');
      revealObserver = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (e.isIntersecting) {
            e.target.classList.add('in');
            revealObserver.unobserve(e.target);
          }
        });
      }, { rootMargin: '0px 0px -6% 0px', threshold: 0.05 });
      reveals.forEach(function (el) {
        if (el.getBoundingClientRect().top < window.innerHeight * 0.92) el.classList.add('in');
        else revealObserver.observe(el);
      });
    } else {
      reveals.forEach(function (el) { el.classList.add('in'); });
    }

    bindAnchors();
    updateSpy();
  }

  window.addEventListener('resize', updateRail);
  window.addEventListener('scroll', updateSpy, { passive: true });

  var ps = document.getElementById('_pushState');
  if (ps) {
    ps.addEventListener('hy-push-state-after', initPage);
    ps.addEventListener('hy-push-state-load', initPage);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initPage);
  else initPage();
})();
