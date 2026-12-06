/* fx.js — GSAP 动效层：粒子底、标题拆分、磁吸卡片、场景入场 */
(function () {
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var hasGsap = !!(window.gsap && window.ScrollTrigger);
  if (hasGsap) gsap.registerPlugin(ScrollTrigger);

  /* ---------- 1. 背景粒子 / 网格 ---------- */
  var canvas = document.querySelector('.b-fx');
  if (canvas) {
    var ctx = canvas.getContext('2d');
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var W = 0, H = 0;
    var dots = [];
    var pointer = { x: -999, y: -999 };
    var raf = 0;

    function resize() {
      W = canvas.clientWidth;
      H = canvas.clientHeight;
      canvas.width = Math.floor(W * dpr);
      canvas.height = Math.floor(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      dots = [];
      var gap = 46;
      for (var x = 0; x < W + gap; x += gap) {
        for (var y = 0; y < H + gap; y += gap) {
          dots.push({ x: x, y: y, ox: (Math.random() - 0.5) * 0.6, oy: (Math.random() - 0.5) * 0.6 });
        }
      }
    }

    function draw() {
      raf = 0;
      ctx.clearRect(0, 0, W, H);
      var accent = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#ff5a2a';
      for (var i = 0; i < dots.length; i++) {
        var d = dots[i];
        d.x += d.ox;
        d.y += d.oy;
        if (d.x < 0 || d.x > W) d.ox *= -1;
        if (d.y < 0 || d.y > H) d.oy *= -1;
        var dx = d.x - pointer.x;
        var dy = d.y - pointer.y;
        var dist = Math.sqrt(dx * dx + dy * dy);
        var near = dist < 150 ? 1 - dist / 150 : 0;
        var size = 0.7 + near * 1.9;
        ctx.globalAlpha = 0.1 + near * 0.55;
        ctx.fillStyle = accent;
        ctx.beginPath();
        ctx.arc(d.x, d.y, size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    function loop() {
      if (!raf) raf = requestAnimationFrame(draw);
    }

    resize();
    window.addEventListener('resize', function () { resize(); loop(); });
    window.addEventListener('pointermove', function (e) {
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      loop();
    }, { passive: true });

    if (!reduce) {
      // 只在主页显示粒子：场景打开时隐藏
      var host = document.getElementById('scene-host');
      var sync = function () {
        canvas.classList.toggle('is-hidden', !!(host && host.classList.contains('is-open')));
      };
      if (host) new MutationObserver(sync).observe(host, { attributes: true, attributeFilter: ['class'] });
      sync();
    }
  }

  if (!hasGsap) return;

  /* ---------- 2. 标题逐字拆分入场 ---------- */
  var splitTargets = document.querySelectorAll('.b-lede h1');

  function splitNode(node, out) {
    if (node.nodeType === 3) {
      var text = node.nodeValue;
      for (var i = 0; i < text.length; i++) {
        var ch = text[i];
        if (ch === ' ' || ch === '\n') {
          out.push(document.createTextNode(ch === '\n' ? ' ' : ch));
          continue;
        }
        var span = document.createElement('span');
        span.className = 'fx-ch';
        span.textContent = ch;
        out.push(span);
      }
      return;
    }
    if (node.nodeType !== 1) return;
    var clone = node.cloneNode(false);
    var holder = [];
    Array.prototype.slice.call(node.childNodes).forEach(function (k) { splitNode(k, holder); });
    holder.forEach(function (n) { clone.appendChild(n); });
    out.push(clone);
  }

  splitTargets.forEach(function (h1) {
    var frag = document.createDocumentFragment();
    var out = [];
    Array.prototype.slice.call(h1.childNodes).forEach(function (n) { splitNode(n, out); });
    out.forEach(function (n) { frag.appendChild(n); });
    h1.innerHTML = '';
    h1.appendChild(frag);
  });

  if (!reduce) {
    var heroTl = gsap.timeline({ defaults: { ease: 'expo.out' } });
    heroTl.from('.b-lede .fx-ch', {
      yPercent: 118,
      rotate: 4,
      opacity: 0,
      duration: 0.9,
      stagger: 0.022,
    });
    heroTl.from('.b-kicker, .b-facts li, .b-top', { y: 14, opacity: 0, duration: 0.6, stagger: 0.05 }, 0.1);
    heroTl.from('.b-tile', { y: 28, opacity: 0, scale: 0.985, duration: 0.7, stagger: 0.06 }, 0.25);
    heroTl.from('.b-ticker', { opacity: 0, duration: 0.6 }, 0.7);
  }

  /* ---------- 3. 磁吸 + 倾斜 ---------- */
  if (!reduce && window.matchMedia('(pointer: fine)').matches) {
    document.querySelectorAll('.b-tile').forEach(function (tile) {
      var qx = gsap.quickTo(tile, 'x', { duration: 0.5, ease: 'power3.out' });
      var qy = gsap.quickTo(tile, 'y', { duration: 0.5, ease: 'power3.out' });
      var rx = gsap.quickTo(tile, 'rotationX', { duration: 0.5, ease: 'power3.out' });
      var ry = gsap.quickTo(tile, 'rotationY', { duration: 0.5, ease: 'power3.out' });
      tile.style.transformStyle = 'preserve-3d';

      tile.addEventListener('pointermove', function (e) {
        if (e.pointerType === 'touch') return;
        var r = tile.getBoundingClientRect();
        var px = (e.clientX - r.left) / r.width - 0.5;
        var py = (e.clientY - r.top) / r.height - 0.5;
        qx(px * 10);
        qy(py * 8);
        ry(px * 7);
        rx(-py * 6);
      }, { passive: true });

      tile.addEventListener('pointerleave', function () {
        qx(0); qy(0); rx(0); ry(0);
      });
    });
  }

  /* ---------- 4. 场景入场 ---------- */
  var host = document.getElementById('scene-host');
  if (host) {
    var lastKey = '';
    new MutationObserver(function () {
      if (!host.classList.contains('is-open')) return;
      var open = host.querySelector('.b-scene:not([hidden])');
      if (!open || open.id === lastKey) return;
      lastKey = open.id;
      if (reduce) return;
      gsap.fromTo(
        open.querySelectorAll('.b-scene-bar, .b-fig, .b-scene-text > *'),
        { y: 18, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.55, stagger: 0.045, ease: 'power3.out', clearProps: 'transform' }
      );
      gsap.fromTo(open.querySelectorAll('.dg-node'), { opacity: 0, scale: 0.96 }, {
        opacity: 1,
        scale: 1,
        duration: 0.5,
        stagger: 0.03,
        delay: 0.12,
        transformOrigin: '50% 50%',
        ease: 'power2.out',
      });
    }).observe(host, { attributes: true, attributeFilter: ['class'] });

    host.addEventListener('click', function (e) {
      if (e.target.closest('[data-close]')) lastKey = '';
    });
  }

  /* ---------- 5. 场景内滚动揭示 ---------- */
  var scenes = document.querySelectorAll('.b-scene');
  scenes.forEach(function (scene) {
    var items = scene.querySelectorAll('.b-results li, .b-decisions li, .b-kv div');
    if (!items.length) return;
    gsap.set(items, { opacity: 0, y: 16 });
    ScrollTrigger.create({
      trigger: scene,
      start: 'top 80%',
      onEnter: function () {
        gsap.to(items, { opacity: 1, y: 0, duration: 0.5, stagger: 0.04, ease: 'power2.out' });
      },
      once: true,
    });
  });
})();
