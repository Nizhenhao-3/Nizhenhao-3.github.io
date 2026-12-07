/* 星轨 · Trails — colour mode, star trails, news rail, scroll-spy & Hydejack push-state sync */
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

  /* ---------- 2. Star trails: long exposure around the celestial pole ---------- */
  var cv = document.getElementById('sky');
  var ctx = cv && cv.getContext ? cv.getContext('2d') : null;
  var W = 0, H = 0, dpr = 1;
  var P = { x: 128, y: 150 };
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
        r: 8 + Math.pow(r(), 0.72) * 1800,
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

  var mobile = false;
  function size() {
    if (!cv || !ctx) return false;
    mobile = !desktopMq.matches;
    var w = window.innerWidth;
    var h = mobile ? 340 : window.innerHeight;
    P = mobile ? { x: Math.round(w * 0.78), y: 96 } : { x: 128, y: 150 };
    if (W !== w || H !== h) {
      W = w;
      H = h;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      cv.width = W * dpr;
      cv.height = H * dpr;
      cv.style.width = W + 'px';
      cv.style.height = H + 'px';
    }
    return W > 0 && H > 0;
  }

  function draw(rot) {
    if (!size()) return;
    var dark = root.dataset.mode === 'dark';
    var cols = dark
      ? ['205,220,255', '250,251,255', '255,224,184', '255,198,144']
      : ['20,24,33', '20,24,33', '46,75,125', '60,52,44'];

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.lineCap = 'round';

    for (var i = 0; i < stars.length; i++) {
      var s = stars[i];
      var fall = Math.max(0.14, Math.min(1, 1.3 - s.r / 840));
      var a = (dark ? 0.055 + s.mag * 0.85 : 0.045 + s.mag * 0.55) * fall;
      var c = cols[s.col];
      var a0 = s.a0 + rot, a1 = a0 + s.len;

      ctx.strokeStyle = 'rgba(' + c + ',' + a.toFixed(3) + ')';
      ctx.lineWidth = s.w;
      if (s.r > 40) ctx.setLineDash([s.r * 1.6 * D2R, Math.max(0.7, s.r * 0.12 * D2R)]);
      else ctx.setLineDash([]);

      if (dark && s.mag > 0.86) {
        ctx.shadowColor = 'rgba(' + c + ',.55)';
        ctx.shadowBlur = 6;
      }
      ctx.beginPath();
      ctx.arc(P.x, P.y, s.r, a0, a1);
      ctx.stroke();
      ctx.shadowBlur = 0;

      if (s.head) {
        ctx.setLineDash([]);
        ctx.fillStyle = 'rgba(' + c + ',' + Math.min(1, a * 1.25).toFixed(3) + ')';
        ctx.beginPath();
        ctx.arc(P.x + Math.cos(a1) * s.r, P.y + Math.sin(a1) * s.r, s.w * 0.85, 0, 6.283);
        ctx.fill();
      }
    }
    ctx.setLineDash([]);

    /* Pole star: a short, bright, tight arc */
    ctx.save();
    if (dark) {
      ctx.shadowColor = 'rgba(220,232,255,.9)';
      ctx.shadowBlur = 8;
    }
    ctx.strokeStyle = dark ? 'rgba(244,248,255,.95)' : 'rgba(20,24,33,.85)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(P.x, P.y, 6.5, rot + 1.1, rot + 1.1 + 40 * D2R);
    ctx.stroke();
    ctx.restore();

    /* Quiet zones: behind sidebar text and across the reading column */
    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    if (mobile) {
      var mv = ctx.createLinearGradient(0, 125, 0, H);
      mv.addColorStop(0, 'rgba(0,0,0,0)');
      mv.addColorStop(0.65, 'rgba(0,0,0,.78)');
      mv.addColorStop(1, 'rgba(0,0,0,1)');
      ctx.fillStyle = mv;
      ctx.fillRect(0, 125, W, H - 125);
    } else {
      var top = H - 470;
      var v = ctx.createLinearGradient(0, top - 80, 0, top + 30);
      v.addColorStop(0, 'rgba(0,0,0,0)');
      v.addColorStop(1, 'rgba(0,0,0,.62)');
      ctx.fillStyle = v;
      ctx.fillRect(0, top - 80, 352, H - (top - 80));

      var m = ctx.createLinearGradient(340, 0, 430, 0);
      m.addColorStop(0, 'rgba(0,0,0,0)');
      m.addColorStop(1, 'rgba(0,0,0,.86)');
      ctx.fillStyle = m;
      ctx.fillRect(340, 0, W - 340, H);
    }
    ctx.restore();

    /* Ambient sky glow behind trails */
    ctx.save();
    ctx.globalCompositeOperation = 'destination-over';
    if (dark) {
      var sg = ctx.createRadialGradient(P.x, P.y, 0, P.x, P.y, mobile ? 520 : 1250);
      sg.addColorStop(0, 'rgba(38,60,108,.2)');
      sg.addColorStop(0.45, 'rgba(24,38,72,.07)');
      sg.addColorStop(1, 'rgba(24,38,72,0)');
      ctx.fillStyle = sg;
      ctx.fillRect(0, 0, W, H);

      if (!mobile) {
        var hg = ctx.createRadialGradient(40, H + 160, 0, 40, H + 160, 680);
        hg.addColorStop(0, 'rgba(156,114,72,.1)');
        hg.addColorStop(1, 'rgba(156,114,72,0)');
        ctx.fillStyle = hg;
        ctx.fillRect(0, 0, W, H);
      }
    } else {
      var lg = ctx.createRadialGradient(P.x, P.y, 0, P.x, P.y, mobile ? 460 : 1100);
      lg.addColorStop(0, 'rgba(46,75,125,.045)');
      lg.addColorStop(1, 'rgba(46,75,125,0)');
      ctx.fillStyle = lg;
      ctx.fillRect(0, 0, W, H);
    }
    ctx.restore();
  }

  function rotNow() {
    return still ? 0 : (performance.now() / 1000) * (6.2832 / 1800);
  }

  if (ctx) {
    var last = 0;
    function loop(now) {
      if (!still && !document.hidden && now - last > 100) {
        draw(rotNow());
        last = now;
      }
      requestAnimationFrame(loop);
    }
    new MutationObserver(function () { draw(rotNow()); }).observe(root, {
      attributes: true,
      attributeFilter: ['data-mode']
    });
    window.addEventListener('resize', function () { draw(rotNow()); });
    draw(rotNow());
    if (!still) requestAnimationFrame(loop);
  }
  requestAnimationFrame(function () { root.classList.add('ready'); });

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
          ev.stopPropagation();
          if (drawer && typeof drawer.close === 'function' && !desktopMq.matches) drawer.close();
          if (location.hash) history.replaceState(null, '', '/');
          window.scrollTo({ top: 0, behavior: still ? 'auto' : 'smooth' });
        } else if (href.indexOf('/#') === 0) {
          var id = href.slice(2);
          var el = document.getElementById(id);
          if (el) {
            ev.preventDefault();
            ev.stopPropagation();
            if (drawer && typeof drawer.close === 'function' && !desktopMq.matches) drawer.close();
            history.replaceState(null, '', '/#' + id);
            el.scrollIntoView({ behavior: still ? 'auto' : 'smooth', block: 'start' });
          }
        }
      }, true);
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

    /* Scroll reveal */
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
      }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
      reveals.forEach(function (el) { revealObserver.observe(el); });
    } else {
      reveals.forEach(function (el) { el.classList.add('in'); });
    }

    bindSidebarSmoothAnchors();
    updateSpy();
  }

  window.addEventListener('resize', updateRail);
  window.addEventListener('scroll', updateSpy, { passive: true });

  var ps = document.getElementById('_pushState');
  if (ps) {
    ps.addEventListener('hy-push-state-after', initPage);
    ps.addEventListener('hy-push-state-load', initPage);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initPage);
  } else {
    initPage();
  }
})();
