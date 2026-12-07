/* 星轨 · Trails — colour mode, drawer-integrated star trails, news rail, scroll-spy & Hydejack push-state sync */
(function () {
  var root = document.documentElement;
  var lightMq = window.matchMedia('(prefers-color-scheme: light)');
  var desktopMq = window.matchMedia('(min-width: 64em)');

  /* ---------- 1. Colour mode: Auto / Day / Night ---------- */
  function syncBodyMode(mode) {
    if (!document.body) return;
    document.body.classList.toggle('dark-mode', mode === 'dark');
    document.body.classList.toggle('light-mode', mode === 'light');
    var tc = document.querySelector('meta[name="theme-color"]');
    if (tc) tc.setAttribute('content', mode === 'dark' ? '#06080D' : '#F2F1EE');
  }

  function applyPref(pref) {
    if (pref !== 'auto' && pref !== 'light' && pref !== 'dark') pref = 'auto';
    var mode = pref === 'auto' ? (lightMq.matches ? 'light' : 'dark') : pref;
    root.dataset.pref = pref;
    root.dataset.mode = mode;
    syncBodyMode(mode);
    document.querySelectorAll('.modes button').forEach(function (b) {
      var active = b.dataset.pref === pref;
      b.classList.toggle('on', active);
      b.setAttribute('aria-checked', active ? 'true' : 'false');
    });
  }

  document.querySelectorAll('.modes button').forEach(function (b) {
    b.setAttribute('role', 'radio');
    b.addEventListener('click', function () {
      var pref = b.dataset.pref;
      try { localStorage.setItem('tr-mode', pref); } catch (e) {}
      applyPref(pref);
    });
  });

  if (lightMq.addEventListener) {
    lightMq.addEventListener('change', function () {
      if (root.dataset.pref === 'auto') applyPref('auto');
    });
  }
  applyPref(root.dataset.pref || 'auto');

  /* ---------- 2. Star trails: mounted inside Hydejack drawer + subtle page sky ---------- */
  var pageCv = document.getElementById('sky');
  var pageCtx = pageCv && pageCv.getContext ? pageCv.getContext('2d') : null;

  var sideBg = document.querySelector('#_sidebar .sidebar-bg');
  var avatarEl = document.querySelector('#_sidebar .avatar');
  var sideCv = null, sideCtx = null;
  if (sideBg) {
    sideCv = document.createElement('canvas');
    sideCv.id = 'sidebar-sky';
    sideCv.className = 'sidebar-sky';
    sideCv.setAttribute('aria-hidden', 'true');
    sideBg.appendChild(sideCv);
    sideCtx = sideCv.getContext ? sideCv.getContext('2d') : null;
  }

  var still = !!root.dataset.shot || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var D2R = Math.PI / 180;

  function rng(seed) {
    return function () {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
  }

  var stars = (function () {
    var r = rng(37), list = [];
    for (var i = 0; i < 1500; i++) {
      var mag = Math.pow(r(), 3.4), t = r();
      list.push({
        r: 14 + Math.pow(r(), 0.74) * 1800,
        a0: r() * 6.2832,
        len: (39 + r() * 2) * D2R,
        mag: mag,
        col: t < 0.5 ? 0 : t < 0.82 ? 1 : t < 0.95 ? 2 : 3,
        w: 0.5 + mag * 1.3,
        head: mag > 0.62
      });
    }
    return list;
  })();

  function resizeCanvas(cv, state, w, h) {
    if (!cv) return false;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (state.w !== w || state.h !== h || state.dpr !== dpr) {
      state.w = w;
      state.h = h;
      state.dpr = dpr;
      cv.width = Math.max(1, Math.round(w * dpr));
      cv.height = Math.max(1, Math.round(h * dpr));
      cv.style.width = w + 'px';
      cv.style.height = h + 'px';
    }
    return w > 0 && h > 0;
  }

  function renderField(ctx, dpr, W, H, px, py, rot, dark, alphaScale, drawPole) {
    var cols = dark
      ? ['205,220,255', '250,251,255', '255,224,184', '255,198,144']
      : ['20,24,33', '20,24,33', '46,75,125', '60,52,44'];

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.lineCap = 'round';

    for (var i = 0; i < stars.length; i++) {
      var s = stars[i];
      if (px - s.r > W || px + s.r < 0 || py - s.r > H || py + s.r < 0) continue;
      var fall = Math.max(0.14, Math.min(1, 1.3 - s.r / 840));
      var a = (dark ? 0.055 + s.mag * 0.85 : 0.045 + s.mag * 0.52) * fall * alphaScale;
      if (a < 0.004) continue;
      var c = cols[s.col];
      var a0 = s.a0 + rot, a1 = a0 + s.len;

      ctx.strokeStyle = 'rgba(' + c + ',' + a.toFixed(3) + ')';
      ctx.lineWidth = s.w;
      if (s.r > 40) ctx.setLineDash([s.r * 1.6 * D2R, Math.max(0.7, s.r * 0.12 * D2R)]);
      else ctx.setLineDash([]);

      if (dark && alphaScale > 0.5 && s.mag > 0.86) {
        ctx.shadowColor = 'rgba(' + c + ',.55)';
        ctx.shadowBlur = 6;
      }
      ctx.beginPath();
      ctx.arc(px, py, s.r, a0, a1);
      ctx.stroke();
      ctx.shadowBlur = 0;

      if (s.head) {
        ctx.setLineDash([]);
        ctx.fillStyle = 'rgba(' + c + ',' + Math.min(1, a * 1.25).toFixed(3) + ')';
        ctx.beginPath();
        ctx.arc(px + Math.cos(a1) * s.r, py + Math.sin(a1) * s.r, s.w * 0.85, 0, 6.283);
        ctx.fill();
      }
    }
    ctx.setLineDash([]);

    if (drawPole) {
      ctx.save();
      if (dark) {
        ctx.shadowColor = 'rgba(220,232,255,.9)';
        ctx.shadowBlur = 8;
      }
      ctx.strokeStyle = dark ? 'rgba(244,248,255,.95)' : 'rgba(20,24,33,.85)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(px, py, 6.5, rot + 1.1, rot + 1.1 + 40 * D2R);
      ctx.stroke();
      ctx.restore();
    }
  }

  var sideState = { w: 0, h: 0, dpr: 1 };
  var pageState = { w: 0, h: 0, dpr: 1 };

  function currentPeekWidth() {
    var rem = parseFloat(getComputedStyle(root).fontSize) || 16;
    return Math.min(33 * rem, Math.max(20.5 * rem, window.innerWidth * 0.225));
  }

  function getAvatarPoleY(sh) {
    if (avatarEl && sideBg) {
      var ar = avatarEl.getBoundingClientRect();
      var br = sideBg.getBoundingClientRect();
      if (ar.height > 20 && br.height > 100) {
        var cy = (ar.top - br.top) + ar.height * 0.5;
        if (cy > 60 && cy < sh - 60) return Math.round(cy);
      }
    }
    return Math.round(sh * 0.34);
  }

  function drawAll(rot) {
    var dark = root.dataset.mode === 'dark';
    var mobile = !desktopMq.matches;
    var vw = window.innerWidth;
    var vh = window.innerHeight;

    /* A. Sidebar / Cover Drawer Canvas: concentric star trails centered around the avatar! */
    var spy = Math.round(vh * 0.34);
    if (sideCv && sideCtx && sideBg) {
      var sw = Math.max(vw, sideBg.clientWidth || vw);
      var sh = Math.max(vh, sideBg.clientHeight || vh);
      if (resizeCanvas(sideCv, sideState, sw, sh)) {
        var spx = Math.round(sw * 0.5);
        spy = getAvatarPoleY(sh);
        renderField(sideCtx, sideState.dpr, sw, sh, spx, spy, rot, dark, 0.95, false);

        /* Soft radial readability halo behind the sidebar text below the avatar */
        sideCtx.save();
        sideCtx.globalCompositeOperation = 'destination-out';
        var tg = sideCtx.createRadialGradient(spx, spy + 145, 10, spx, spy + 145, 220);
        tg.addColorStop(0, 'rgba(0,0,0,.68)');
        tg.addColorStop(0.65, 'rgba(0,0,0,.35)');
        tg.addColorStop(1, 'rgba(0,0,0,0)');
        sideCtx.fillStyle = tg;
        sideCtx.fillRect(spx - 240, spy + 20, 480, 320);
        sideCtx.restore();

        /* Ambient celestial glow inside sidebar / cover drawer */
        sideCtx.save();
        sideCtx.globalCompositeOperation = 'destination-over';
        if (dark) {
          var sg = sideCtx.createRadialGradient(spx, spy, 0, spx, spy, 980);
          sg.addColorStop(0, 'rgba(42,66,118,.24)');
          sg.addColorStop(0.45, 'rgba(24,38,72,.08)');
          sg.addColorStop(1, 'rgba(24,38,72,0)');
          sideCtx.fillStyle = sg;
          sideCtx.fillRect(0, 0, sw, sh);

          var hg = sideCtx.createRadialGradient(spx, sh + 140, 0, spx, sh + 140, 680);
          hg.addColorStop(0, 'rgba(156,114,72,.09)');
          hg.addColorStop(1, 'rgba(156,114,72,0)');
          sideCtx.fillStyle = hg;
          sideCtx.fillRect(0, 0, sw, sh);
        } else {
          var lg = sideCtx.createRadialGradient(spx, spy, 0, spx, spy, 880);
          lg.addColorStop(0, 'rgba(46,75,125,.055)');
          lg.addColorStop(1, 'rgba(46,75,125,0)');
          sideCtx.fillStyle = lg;
          sideCtx.fillRect(0, 0, sw, sh);
        }
        sideCtx.restore();
      }
    }

    /* B. Main Reading Column Ambient Sky Canvas */
    if (pageCv && pageCtx) {
      var pw = vw;
      var ph = mobile ? 340 : vh;
      if (resizeCanvas(pageCv, pageState, pw, ph)) {
        if (mobile) {
          var mpx = Math.round(pw * 0.78), mpy = 96;
          renderField(pageCtx, pageState.dpr, pw, ph, mpx, mpy, rot, dark, 0.9, true);
          pageCtx.save();
          pageCtx.globalCompositeOperation = 'destination-out';
          var mv = pageCtx.createLinearGradient(0, 125, 0, ph);
          mv.addColorStop(0, 'rgba(0,0,0,0)');
          mv.addColorStop(0.65, 'rgba(0,0,0,.78)');
          mv.addColorStop(1, 'rgba(0,0,0,1)');
          pageCtx.fillStyle = mv;
          pageCtx.fillRect(0, 125, pw, ph - 125);
          pageCtx.restore();
        } else {
          /* Subtle outer arcs continuing seamlessly from the sidebar's avatar pole across the page */
          var peek = currentPeekWidth();
          var dpx = Math.round(peek * 0.5);
          renderField(pageCtx, pageState.dpr, pw, ph, dpx, spy, rot, dark, 0.13, false);
        }
      }
    }
  }

  function rotNow() {
    return still ? 0 : (performance.now() / 1000) * (6.2832 / 1800);
  }

  var last = 0;
  function loop(now) {
    if (!still && !document.hidden && now - last > 100) {
      drawAll(rotNow());
      last = now;
    }
    requestAnimationFrame(loop);
  }
  new MutationObserver(function () { drawAll(rotNow()); }).observe(root, {
    attributes: true,
    attributeFilter: ['data-mode']
  });
  window.addEventListener('resize', function () { drawAll(rotNow()); });
  drawAll(rotNow());
  if (!still) requestAnimationFrame(loop);
  requestAnimationFrame(function () {
    root.classList.add('ready');
    drawAll(rotNow());
  });

  /* ---------- 3. Page interactions (re-bound across Hydejack push-state) ---------- */
  var activeList = null;
  var revealObserver = null;

  function updateRail() {
    if (!activeList) return;
    var wrap = activeList.closest('.news-wrap');
    var thumb = wrap && wrap.querySelector('.news-thumb');
    if (!wrap || !thumb) return;
    var max = activeList.scrollHeight - activeList.clientHeight;
    wrap.classList.toggle('no-scroll', max <= 2);
    var h = Math.max(0.18, activeList.clientHeight / activeList.scrollHeight);
    var p = max > 0 ? activeList.scrollTop / max : 0;
    thumb.style.height = (h * 100) + '%';
    thumb.style.top = (p * (1 - h) * 100) + '%';
  }

  function isHomePage() {
    var p = location.pathname.replace(/\/+$/, '');
    return p === '' || p === '/index.html';
  }

  function updateSpy() {
    var navLinks = Array.prototype.slice.call(document.querySelectorAll('.sidebar-nav a.sidebar-nav-item'));
    if (!navLinks.length) return;

    if (!isHomePage()) {
      var cur = location.pathname;
      navLinks.forEach(function (a) {
        var href = a.getAttribute('href') || '';
        var clean = href.split('#')[0];
        var match = clean && clean !== '/' && cur.indexOf(clean) === 0;
        a.classList.toggle('active', !!match);
      });
      return;
    }

    var homeItems = [];
    navLinks.forEach(function (a) {
      var href = a.getAttribute('href') || '';
      if (href === '/' || href === '/#about' || href === '#about') {
        homeItems.push({ link: a, target: document.getElementById('about') });
      } else if (href.indexOf('#') > -1) {
        var id = href.split('#')[1];
        homeItems.push({ link: a, target: id ? document.getElementById(id) : null });
      } else {
        a.classList.remove('active');
      }
    });

    if (!homeItems.length) return;
    var y = window.scrollY + window.innerHeight * 0.35;
    var idx = 0;
    homeItems.forEach(function (item, i) {
      if (item.target) {
        var top = item.target.getBoundingClientRect().top + window.scrollY;
        if (top <= y) idx = i;
      }
    });
    homeItems.forEach(function (item, i) {
      item.link.classList.toggle('active', i === idx);
    });
  }

  function bindSidebarSmoothAnchors() {
    var drawer = document.getElementById('_drawer');
    document.querySelectorAll('.sidebar-nav a.sidebar-nav-item').forEach(function (a) {
      if (a.dataset.trBound) return;
      a.dataset.trBound = '1';
      a.addEventListener('click', function (ev) {
        if (!isHomePage()) return;
        var href = a.getAttribute('href') || '';
        if (href === '/') {
          ev.preventDefault();
          if (drawer && typeof drawer.close === 'function') drawer.close();
          if (location.hash) history.replaceState(null, '', '/');
          window.scrollTo({ top: 0, behavior: still ? 'auto' : 'smooth' });
        } else if (href.indexOf('/#') === 0) {
          var id = href.slice(2);
          var el = document.getElementById(id);
          if (el) {
            ev.preventDefault();
            if (drawer && typeof drawer.close === 'function') drawer.close();
            history.replaceState(null, '', '/#' + id);
            el.scrollIntoView({ behavior: still ? 'auto' : 'smooth', block: 'start' });
          }
        }
      });
    });
  }

  function initPage() {
    syncBodyMode(root.dataset.mode || 'dark');

    /* News scrollable timeline rail */
    var list = document.querySelector('.news-wrap .news-list');
    if (list && list !== activeList) {
      activeList = list;
      activeList.addEventListener('scroll', updateRail, { passive: true });
    } else if (!list) {
      activeList = null;
    }
    updateRail();

    /* Scroll reveal: immediately reveal above-the-fold items so push-state transitions never flash blank */
    if (revealObserver) {
      revealObserver.disconnect();
      revealObserver = null;
    }
    var reveals = document.querySelectorAll('.reveal');
    if (!root.dataset.shot && 'IntersectionObserver' in window && reveals.length) {
      root.classList.add('js-reveal');
      revealObserver = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add('in');
            revealObserver.unobserve(entry.target);
          }
        });
      }, { rootMargin: '0px 0px -6% 0px', threshold: 0.05 });
      reveals.forEach(function (el) {
        var rect = el.getBoundingClientRect();
        if (rect.top < window.innerHeight * 0.92) {
          el.classList.add('in');
        } else {
          revealObserver.observe(el);
        }
      });
    } else {
      reveals.forEach(function (el) { el.classList.add('in'); });
    }

    bindSidebarSmoothAnchors();
    updateSpy();
    drawAll(rotNow());
  }

  window.addEventListener('resize', updateRail);
  window.addEventListener('scroll', updateSpy, { passive: true });

  var ps = document.getElementById('_pushState');
  if (ps) {
    ps.addEventListener('hy-push-state-ready', function () {
      requestAnimationFrame(initPage);
    });
    ps.addEventListener('hy-push-state-after', initPage);
    ps.addEventListener('hy-push-state-load', initPage);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initPage);
  } else {
    initPage();
  }
})();
