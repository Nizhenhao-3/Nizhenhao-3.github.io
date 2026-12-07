/* Zhenhao Ni — colour mode, one continuous star-trail sky, news rail, scroll-spy.
   The sky is a single field shared by the page and the sidebar. It turns as
   you scroll (with a little inertia) and drifts very slowly when idle. */
(function () {
  var root = document.documentElement;
  var lightMq = window.matchMedia('(prefers-color-scheme: light)');
  var desktopMq = window.matchMedia('(min-width: 64em)');
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var still = reduceMotion || !!root.dataset.shot;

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

  /* ---------- The sky ---------- */
  var TAU = Math.PI * 2;
  var D2R = Math.PI / 180;
  var EXPOSURE = 34 * D2R;          /* every star sweeps the same angle: one long exposure */
  var SCROLL_TURN = 0.00024;        /* radians of sky rotation per pixel scrolled */
  var IDLE_TURN = TAU / 2400;       /* radians per second when nobody is scrolling */

  /* warm white · pale blue-white · faint amber */
  var COLS = {
    dark: ['238,232,222', '212,222,240', '230,198,158'],
    light: ['42,38,33', '50,58,72', '120,86,50']
  };

  var stars = (function () {
    var seed = 43;
    function r() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }
    var list = [];
    for (var i = 0; i < 1150; i++) {
      var mag = Math.pow(r(), 4), t = r();
      /* ~40% of stars sit close to the pole so the centre reads as tight rings */
      var inner = r() < 0.4;
      list.push({
        u: inner ? 0.015 + Math.pow(r(), 1.25) * 0.34 : Math.pow(r(), 0.62),
        a0: r() * TAU,
        len: EXPOSURE * (0.96 + r() * 0.08),
        mag: mag,
        col: t < 0.7 ? 0 : t < 0.9 ? 1 : 2,
        w: 0.4 + mag * 0.95
      });
    }
    /* faint first, bright on top */
    list.sort(function (a, b) { return a.mag - b.mag; });
    return list;
  })();

  var skyCv = document.getElementById('sky');
  var skyCtx = skyCv && skyCv.getContext ? skyCv.getContext('2d') : null;
  var sideBg = document.querySelector('#_sidebar .sidebar-bg');
  var drawer = document.getElementById('_drawer');
  var plateCv = null, plateCtx = null;

  if (sideBg) {
    plateCv = document.createElement('canvas');
    plateCv.className = 'trail-plate';
    plateCv.setAttribute('aria-hidden', 'true');
    var veil = document.createElement('div');
    veil.className = 'trail-veil';
    sideBg.appendChild(plateCv);
    sideBg.appendChild(veil);
    plateCtx = plateCv.getContext('2d');
  }

  var view = { w: 0, h: 0, dpr: 1 };
  var plate = { w: 0, h: 0, dpr: 1 };
  var P = { x: 0, y: 0, R: 1000 };
  var prepped = { key: '' };
  var drawerMoving = false;
  var dirty = true;

  function fit(cv, st, w, h) {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = Math.max(1, Math.round(w));
    h = Math.max(1, Math.round(h));
    if (st.w !== w || st.h !== h || st.dpr !== dpr) {
      st.w = w; st.h = h; st.dpr = dpr;
      cv.width = Math.round(w * dpr);
      cv.height = Math.round(h * dpr);
      cv.style.width = w + 'px';
      cv.style.height = h + 'px';
    }
  }

  function sideWidth() {
    var rem = parseFloat(getComputedStyle(root).fontSize) || 16;
    return Math.min(26 * rem, Math.max(20 * rem, window.innerWidth * 0.22));
  }

  /* Pole and reading-column geometry, in viewport coordinates */
  function layout() {
    var vw = window.innerWidth, vh = window.innerHeight;
    if (desktopMq.matches) {
      P.x = sideWidth() * 0.64;
      P.y = Math.max(105, Math.min(165, vh * 0.16));
    } else {
      P.x = vw * 0.84;
      P.y = 70;
    }
    P.R = Math.ceil(Math.hypot(Math.max(P.x, vw - P.x), Math.max(P.y, vh - P.y)));
    root.style.setProperty('--pole-x', P.x + 'px');
    root.style.setProperty('--pole-y', P.y + 'px');

    var col = document.querySelector('#_main > article.page');
    if (col) {
      var r = col.getBoundingClientRect();
      if (r.width > 100) {
        root.style.setProperty('--col-l', r.left + 'px');
        root.style.setProperty('--col-r', r.right + 'px');
      }
    }
  }

  /* Per-star radius and colours only change with size or mode */
  function prep(dark) {
    var key = (dark ? 'd' : 'l') + P.R;
    if (prepped.key === key) return;
    prepped.key = key;
    var cols = dark ? COLS.dark : COLS.light;
    for (var i = 0; i < stars.length; i++) {
      var s = stars[i];
      var c = cols[s.col];
      var a = (dark ? 0.05 + s.mag * 0.6 : 0.035 + s.mag * 0.38) * Math.max(0.42, 1.1 - (40 + s.u * P.R) / 1700);
      s.rad = 40 + s.u * (P.R - 40);
      s.head = 'rgba(' + c + ',' + a.toFixed(3) + ')';
      s.tail = 'rgba(' + c + ',' + (a * 0.38).toFixed(3) + ')';
      s.halo = s.mag > 0.78 ? 'rgba(' + c + ',' + (a * (dark ? 0.14 : 0.08)).toFixed(3) + ')' : null;
    }
  }

  function paint(ctx, st, ox, oy, rot, dark) {
    var w = st.w, h = st.h;
    var px = P.x - ox, py = P.y - oy;
    ctx.setTransform(st.dpr, 0, 0, st.dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.lineCap = 'butt';

    for (var i = 0; i < stars.length; i++) {
      var s = stars[i], rad = s.rad;
      if (px + rad < 0 || px - rad > w || py + rad < 0 || py - rad > h) continue;
      var a0 = s.a0 + rot, mid = a0 + s.len * 0.38, a1 = a0 + s.len;

      /* soft bloom on the brightest stars only */
      if (s.halo) {
        ctx.strokeStyle = s.halo;
        ctx.lineWidth = s.w * 3.4;
        ctx.beginPath();
        ctx.arc(px, py, rad, mid, a1);
        ctx.stroke();
      }

      ctx.lineWidth = s.w;
      /* the trail fades in at its start, so each arc reads as motion */
      ctx.strokeStyle = s.tail;
      ctx.beginPath();
      ctx.arc(px, py, rad, a0, mid);
      ctx.stroke();
      ctx.strokeStyle = s.head;
      ctx.beginPath();
      ctx.arc(px, py, rad, mid, a1);
      ctx.stroke();
    }

    /* Polaris: a short, bright arc right at the pole */
    if (px > -20 && px < w + 20 && py > -20 && py < h + 20) {
      ctx.lineCap = 'round';
      ctx.strokeStyle = dark ? 'rgba(248,242,232,.85)' : 'rgba(26,24,21,.7)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.arc(px, py, 5.5, rot + 1.1, rot + 1.1 + EXPOSURE);
      ctx.stroke();
    }
  }

  function isSolid() {
    if (!desktopMq.matches || drawerMoving) return true;
    if (!drawer) return false;
    if (typeof drawer.opened === 'boolean') return drawer.opened;
    return drawer.hasAttribute('opened');
  }

  var rot = still ? 0 : window.scrollY * SCROLL_TURN;
  var lastIdle = 0;

  function render(now) {
    var dark = root.dataset.mode !== 'light';
    var vw = window.innerWidth, vh = window.innerHeight;
    var angle = rot + (still ? 0 : (now / 1000) * IDLE_TURN);
    var solid = isSolid();
    root.classList.toggle('tr-solid', solid);
    prep(dark);

    var covered = false;
    if (plateCtx && solid) {
      var r = sideBg.getBoundingClientRect();
      if (r.width > 0 && r.right > 0 && r.left < vw) {
        fit(plateCv, plate, sideBg.clientWidth, Math.min(sideBg.clientHeight, vh * 2));
        paint(plateCtx, plate, r.left, r.top, angle, dark);
        covered = r.left <= 0 && r.right >= vw;
      }
    }

    if (skyCtx && !covered) {
      fit(skyCv, view, vw, vh);
      paint(skyCtx, view, 0, 0, angle, dark);
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    if (document.hidden) return;

    var target = still ? 0 : window.scrollY * SCROLL_TURN;
    var turning = Math.abs(target - rot) > 0.00004;
    if (turning) rot += (target - rot) * 0.12;
    else rot = target;

    var idleDue = !still && now - lastIdle > 250;
    if (!(turning || drawerMoving || dirty || idleDue)) return;
    if (idleDue) lastIdle = now;
    dirty = false;
    render(now);
  }

  function markDirty() {
    layout();
    dirty = true;
  }

  new MutationObserver(function () { dirty = true; }).observe(root, {
    attributes: true,
    attributeFilter: ['data-mode']
  });
  window.addEventListener('resize', markDirty);
  if (drawer) {
    drawer.addEventListener('hy-drawer-prepare', function () { drawerMoving = true; });
    drawer.addEventListener('hy-drawer-move', function () { drawerMoving = true; });
    drawer.addEventListener('hy-drawer-transitioned', function () { drawerMoving = false; dirty = true; });
  }

  layout();
  requestAnimationFrame(frame);
  /* Hydejack settles the sidebar after its JS boots */
  setTimeout(markDirty, 500);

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
    markDirty();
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
