/* 星轨 · Trails — Editorial Gallery colour mode, seamless cross-seam star-trail extension, news rail & Hydejack sync */
(function () {
  var root = document.documentElement;
  var lightMq = window.matchMedia('(prefers-color-scheme: light)');
  var desktopMq = window.matchMedia('(min-width: 64em)');

  /* ---------- 1. Colour mode: Auto / Day / Night ---------- */
  function syncBodyMode() {
    if (!document.body) return;
    var mode = root.dataset.mode || 'dark';
    root.dataset.variant = 'b';
    document.body.classList.toggle('dark-mode', mode === 'dark');
    document.body.classList.toggle('light-mode', mode === 'light');
    var tc = document.querySelector('meta[name="theme-color"]');
    if (tc) tc.setAttribute('content', mode === 'dark' ? '#0D0D10' : '#F4F0E8');
  }

  function applyPref(pref) {
    if (pref !== 'auto' && pref !== 'light' && pref !== 'dark') pref = 'auto';
    var mode = pref === 'auto' ? (lightMq.matches ? 'light' : 'dark') : pref;
    root.dataset.pref = pref;
    root.dataset.mode = mode;
    root.dataset.variant = 'b';
    syncBodyMode();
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

  /* ---------- 2. Astrophotography Star Trails (Sidebar Plate + Seamless Homepage Extension) ---------- */
  var pageCv = document.getElementById('sky');
  var pageCtx = pageCv && pageCv.getContext ? pageCv.getContext('2d') : null;

  var drawerEl = document.getElementById('_drawer');
  var sideBg = document.querySelector('#_sidebar .sidebar-bg');
  var stickyEl = document.querySelector('#_sidebar .sidebar-sticky');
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
    for (var i = 0; i < 1650; i++) {
      var mag = Math.pow(r(), 3.35), t = r();
      list.push({
        r: 9 + Math.pow(r(), 0.76) * 2350,
        a0: r() * 6.2832,
        len: (37 + r() * 3.5) * D2R,
        mag: mag,
        col: t < 0.5 ? 0 : t < 0.82 ? 1 : t < 0.95 ? 2 : 3,
        w: 0.45 + mag * 1.25,
        head: mag > 0.63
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

  function renderField(ctx, dpr, W, H, px, py, rot, dark, alphaScale, fallRadius, drawPole) {
    /* Warm silver-halide darkroom & linen sepia engraving palette */
    var cols = dark
      ? ['232,226,216', '248,244,236', '230,204,170', '214,178,136']
      : ['38,34,29', '58,52,44', '128,92,56', '82,72,60'];

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.lineCap = 'round';

    for (var i = 0; i < stars.length; i++) {
      var s = stars[i];
      if (px - s.r > W || px + s.r < 0 || py - s.r > H || py + s.r < 0) continue;
      var fall = Math.max(0.16, Math.min(1, 1.32 - s.r / fallRadius));
      var a = (dark ? 0.052 + s.mag * 0.82 : 0.042 + s.mag * 0.48) * fall * alphaScale;
      if (a < 0.004) continue;
      var c = cols[s.col];
      var a0 = s.a0 + rot, a1 = a0 + s.len;

      ctx.strokeStyle = 'rgba(' + c + ',' + a.toFixed(3) + ')';
      ctx.lineWidth = s.w;
      if (s.r > 42) ctx.setLineDash([s.r * 1.6 * D2R, Math.max(0.7, s.r * 0.12 * D2R)]);
      else ctx.setLineDash([]);

      if (dark && alphaScale > 0.5 && s.mag > 0.87) {
        ctx.shadowColor = 'rgba(' + c + ',.5)';
        ctx.shadowBlur = 5;
      }
      ctx.beginPath();
      ctx.arc(px, py, s.r, a0, a1);
      ctx.stroke();
      ctx.shadowBlur = 0;

      if (s.head) {
        ctx.setLineDash([]);
        ctx.fillStyle = 'rgba(' + c + ',' + Math.min(1, a * 1.22).toFixed(3) + ')';
        ctx.beginPath();
        ctx.arc(px + Math.cos(a1) * s.r, py + Math.sin(a1) * s.r, s.w * 0.82, 0, 6.283);
        ctx.fill();
      }
    }
    ctx.setLineDash([]);

    if (drawPole) {
      ctx.save();
      if (dark) {
        ctx.shadowColor = 'rgba(245,232,210,.85)';
        ctx.shadowBlur = 7;
      }
      ctx.strokeStyle = dark ? 'rgba(248,242,232,.92)' : 'rgba(27,25,22,.78)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(px, py, 6.2, rot + 1.1, rot + 1.1 + 38 * D2R);
      ctx.stroke();
      ctx.restore();
    }
  }

  var sideState = { w: 0, h: 0, dpr: 1 };
  var pageState = { w: 0, h: 0, dpr: 1 };

  function currentPeekWidth() {
    var rem = parseFloat(getComputedStyle(root).fontSize) || 16;
    return Math.min(32 * rem, Math.max(20.5 * rem, window.innerWidth * 0.225));
  }

  function drawAll(rot) {
    var dark = root.dataset.mode === 'dark';
    var mobile = !desktopMq.matches;
    var vw = window.innerWidth;
    var vh = window.innerHeight;

    var spx = 0, spy = 0, brLeft = 0, brTop = 0;

    /* A. Sidebar / Cover Drawer Astrophotography Plate */
    if (sideCv && sideCtx && sideBg) {
      var sw = Math.max(vw, sideBg.clientWidth || vw);
      var sh = Math.max(vh, sideBg.clientHeight || vh);
      var br = sideBg.getBoundingClientRect();
      brLeft = br.left;
      brTop = br.top;

      if (resizeCanvas(sideCv, sideState, sw, sh)) {
        spx = Math.round(sw * 0.5 + 56);
        spy = Math.max(115, Math.min(230, Math.round(sh * 0.175)));

        renderField(sideCtx, sideState.dpr, sw, sh, spx, spy, rot, dark, 0.96, 980, true);

        /* Soft radial sanctuary localized behind portrait, name & nav
           so outer arcs near the right seam remain continuous with the homepage */
        var fadeStart = Math.round(sh * 0.44);
        var qx = Math.round(sw * 0.5 - 30);
        if (stickyEl && br.height > 100) {
          var sr = stickyEl.getBoundingClientRect();
          if (sr.height > 40) {
            var relTop = sr.top - br.top;
            if (relTop > 120 && relTop < sh - 80) fadeStart = Math.round(relTop - 30);
            qx = Math.round((sr.left - br.left) + Math.min(130, sr.width * 0.45));
          }
        }
        var qy = Math.min(sh - 110, fadeStart + 185);
        sideCtx.save();
        sideCtx.globalCompositeOperation = 'destination-out';
        var qg = sideCtx.createRadialGradient(qx, qy, 30, qx, qy, 265);
        qg.addColorStop(0, 'rgba(0,0,0,.92)');
        qg.addColorStop(0.58, 'rgba(0,0,0,.74)');
        qg.addColorStop(0.85, 'rgba(0,0,0,.28)');
        qg.addColorStop(1, 'rgba(0,0,0,0)');
        sideCtx.fillStyle = qg;
        sideCtx.fillRect(qx - 280, qy - 280, 560, 560);
        sideCtx.restore();

        /* Warm darkroom / linen ambient glow behind sidebar trails */
        sideCtx.save();
        sideCtx.globalCompositeOperation = 'destination-over';
        if (dark) {
          var sg = sideCtx.createRadialGradient(spx, spy, 0, spx, spy, 980);
          sg.addColorStop(0, 'rgba(116,92,66,.18)');
          sg.addColorStop(0.48, 'rgba(56,44,34,.06)');
          sg.addColorStop(1, 'rgba(48,38,30,0)');
          sideCtx.fillStyle = sg;
          sideCtx.fillRect(0, 0, sw, sh);
        } else {
          var lg = sideCtx.createRadialGradient(spx, spy, 0, spx, spy, 880);
          lg.addColorStop(0, 'rgba(139,97,56,.055)');
          lg.addColorStop(1, 'rgba(0,0,0,0)');
          sideCtx.fillStyle = lg;
          sideCtx.fillRect(0, 0, sw, sh);
        }
        sideCtx.restore();
      }
    }

    /* B. Seamless Homepage Extension Canvas (#sky):
       Continues the exact colinear star-trail arcs across the 1px sidebar seam onto the homepage */
    if (pageCv && pageCtx) {
      var pw = vw;
      var ph = mobile ? 330 : vh;
      if (resizeCanvas(pageCv, pageState, pw, ph)) {
        if (mobile) {
          var mpx = Math.round(pw * 0.8), mpy = 92;
          renderField(pageCtx, pageState.dpr, pw, ph, mpx, mpy, rot, dark, 0.88, 900, true);
          pageCtx.save();
          pageCtx.globalCompositeOperation = 'destination-out';
          var mv = pageCtx.createLinearGradient(0, 110, 0, ph);
          mv.addColorStop(0, 'rgba(0,0,0,0)');
          mv.addColorStop(0.62, 'rgba(0,0,0,.82)');
          mv.addColorStop(1, 'rgba(0,0,0,1)');
          pageCtx.fillStyle = mv;
          pageCtx.fillRect(0, 110, pw, ph - 110);
          pageCtx.restore();
        } else {
          var peek = currentPeekWidth();
          var pvx = (sideBg && brLeft !== 0) ? (brLeft + spx) : (peek * 0.5 + 56);
          var pvy = (sideBg && spy > 0) ? (brTop + spy) : Math.round(vh * 0.175);

          renderField(pageCtx, pageState.dpr, pw, ph, pvx, pvy, rot, dark, dark ? 0.68 : 0.62, 1850, false);

          var colEl = document.querySelector('.tr-home-page') || document.querySelector('#_main article.page');
          var cLeft = peek + 140, cRight = pw - 140;
          if (colEl) {
            var cr = colEl.getBoundingClientRect();
            if (cr.width > 200) {
              cLeft = cr.left;
              cRight = cr.right;
            }
          }

          pageCtx.save();
          pageCtx.globalCompositeOperation = 'destination-out';

          var seamGrad = pageCtx.createLinearGradient(peek, 0, cLeft + 80, 0);
          seamGrad.addColorStop(0, 'rgba(0,0,0,0.22)');
          seamGrad.addColorStop(0.55, 'rgba(0,0,0,0.52)');
          seamGrad.addColorStop(1, 'rgba(0,0,0,0.82)');
          pageCtx.fillStyle = seamGrad;
          pageCtx.fillRect(peek, 0, Math.max(0, (cLeft + 80) - peek), ph);

          var colGrad = pageCtx.createLinearGradient(cLeft + 80, 0, pw, 0);
          var rightStop = Math.min(0.92, Math.max(0.55, (cRight - (cLeft + 80)) / Math.max(1, pw - (cLeft + 80))));
          colGrad.addColorStop(0, 'rgba(0,0,0,0.84)');
          colGrad.addColorStop(rightStop * 0.85, 'rgba(0,0,0,0.86)');
          colGrad.addColorStop(rightStop, 'rgba(0,0,0,0.72)');
          colGrad.addColorStop(1, 'rgba(0,0,0,0.56)');
          pageCtx.fillStyle = colGrad;
          pageCtx.fillRect(cLeft + 80, 0, Math.max(0, pw - (cLeft + 80)), ph);
          pageCtx.restore();

          pageCtx.save();
          pageCtx.globalCompositeOperation = 'destination-over';
          if (dark) {
            var spill = pageCtx.createRadialGradient(pvx, pvy, 60, pvx, pvy, 1180);
            spill.addColorStop(0, 'rgba(116,92,66,.12)');
            spill.addColorStop(0.5, 'rgba(62,48,36,.04)');
            spill.addColorStop(1, 'rgba(0,0,0,0)');
            pageCtx.fillStyle = spill;
            pageCtx.fillRect(0, 0, pw, ph);
          } else {
            var daySpill = pageCtx.createRadialGradient(pvx, pvy, 60, pvx, pvy, 1050);
            daySpill.addColorStop(0, 'rgba(139,97,56,.04)');
            daySpill.addColorStop(1, 'rgba(0,0,0,0)');
            pageCtx.fillStyle = daySpill;
            pageCtx.fillRect(0, 0, pw, ph);
          }
          pageCtx.restore();
        }
      }
    }
  }

  function rotNow() {
    if (still) return 0;
    var timeRot = (performance.now() / 1000) * (6.2832 / 1800);
    var scrollRot = (window.scrollY || 0) * 0.00018;
    return timeRot + scrollRot;
  }

  var last = 0;
  function loop(now) {
    if (!still && !document.hidden && now - last > 90) {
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
  window.addEventListener('scroll', function () {
    if (!still) requestAnimationFrame(function () { drawAll(rotNow()); });
  }, { passive: true });
  if (drawerEl) {
    drawerEl.addEventListener('hy-drawer-move', function () {
      requestAnimationFrame(function () { drawAll(rotNow()); });
    });
    drawerEl.addEventListener('hy-drawer-transitioned', function () {
      drawAll(rotNow());
    });
  }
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
    syncBodyMode();

    var list = document.querySelector('.news-wrap .news-list');
    if (list && list !== activeList) {
      activeList = list;
      activeList.addEventListener('scroll', updateRail, { passive: true });
    } else if (!list) {
      activeList = null;
    }
    updateRail();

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
