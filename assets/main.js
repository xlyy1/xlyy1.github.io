// 交互：主题、场景（项目/关于/开源/联系）、结构图、复制邮箱
(function () {
  'use strict';

  var root = document.documentElement;
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---- 主题 -------------------------------------------------------------- */
  var toggle = document.getElementById('theme-toggle');
  var syncTheme = function () {
    var light = root.dataset.theme === 'light';
    if (!toggle) return;
    toggle.setAttribute('aria-pressed', light ? 'true' : 'false');
    toggle.setAttribute('aria-label', light ? '切换到深色主题' : '切换到浅色主题');
    toggle.textContent = light ? '日' : '夜';
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', light ? '#f7f6f3' : '#0b0b0c');
  };
  if (toggle) {
    syncTheme();
    toggle.addEventListener('click', function () {
      var next = root.dataset.theme === 'light' ? 'dark' : 'light';
      root.dataset.theme = next;
      try {
        localStorage.setItem('theme', next);
      } catch (e) {}
      syncTheme();
    });
  }

  /* ---- 场景 -------------------------------------------------------------- */
  var host = document.getElementById('scene-host');
  var scenes = host ? Array.prototype.slice.call(host.querySelectorAll('.b-scene')) : [];
  var lastTrigger = null;
  var current = null;

  var sceneEl = function (key) {
    if (!scenes.length) return null;
    if (key.indexOf('work:') === 0) {
      return document.getElementById('s-work-' + key.slice(5));
    }
    return document.getElementById('s-' + key);
  };

  var open = function (key, trigger) {
    var el = sceneEl(key);
    if (!host || !el) return;
    lastTrigger = trigger || null;
    scenes.forEach(function (s) {
      s.hidden = s !== el;
    });
    host.hidden = false;
    // 强制回流，让入场动画每次都播
    void host.offsetWidth;
    host.classList.add('is-open');
    host.scrollTop = 0;
    document.body.classList.add('is-locked');
    current = key;
    var close = el.querySelector('[data-close]');
    if (close) close.focus({ preventScroll: true });
    try {
      history.replaceState(null, '', '#/' + key.replace('work:', 'work/'));
    } catch (e) {}
  };

  var close = function () {
    if (!host || !current) return;
    host.classList.remove('is-open');
    document.body.classList.remove('is-locked');
    current = null;
    var finish = function () {
      if (!host.classList.contains('is-open')) host.hidden = true;
    };
    if (reduceMotion) finish();
    else setTimeout(finish, 220);
    if (lastTrigger && lastTrigger.focus) lastTrigger.focus({ preventScroll: true });
    try {
      history.replaceState(null, '', location.pathname + location.search);
    } catch (e) {}
  };

  Array.prototype.forEach.call(document.querySelectorAll('[data-open]'), function (btn) {
    btn.addEventListener('click', function () {
      open(btn.dataset.open, btn);
    });
  });

  Array.prototype.forEach.call(document.querySelectorAll('[data-close]'), function (btn) {
    btn.addEventListener('click', function () {
      close();
    });
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && current) {
      e.preventDefault();
      close();
    }
  });

  // 直接访问 #/work/sec-llm 这类链接时，打开对应场景
  var fromHash = function () {
    var m = /^#\/(work\/)?([\w-]+)$/.exec(location.hash || '');
    if (!m) return;
    var key = (m[1] ? 'work:' : '') + m[2];
    if (sceneEl(key)) open(key, null);
  };

  if (host) {
    fromHash();
    window.addEventListener('hashchange', function () {
      if (!current) fromHash();
    });
    // 点品牌回首页
    var brand = document.querySelector('.b-brand');
    if (brand) {
      brand.addEventListener('click', function (e) {
        if (current) {
          e.preventDefault();
          close();
        }
      });
    }
  }

  /* ---- 复制邮箱 ---------------------------------------------------------- */
  var toast = document.getElementById('toast');
  var toastTimer = null;

  var showToast = function (text) {
    if (!toast) return;
    toast.textContent = text;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      toast.classList.remove('show');
    }, 1800);
  };

  var copyText = function (text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text);
    }
    return new Promise(function (resolve, reject) {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand('copy') ? resolve() : reject(new Error('copy failed'));
      } catch (e) {
        reject(e);
      } finally {
        document.body.removeChild(ta);
      }
    });
  };

  Array.prototype.forEach.call(document.querySelectorAll('[data-copy]'), function (btn) {
    btn.addEventListener('click', function (e) {
      e.stopPropagation();
      copyText(btn.dataset.copy)
        .then(function () {
          showToast('已复制：' + btn.dataset.copy);
        })
        .catch(function () {
          showToast('复制失败，请手动选择邮箱');
        });
    });
  });

  /* ---- 结构图：点节点看说明 ---------------------------------------------- */
  Array.prototype.forEach.call(document.querySelectorAll('.dg'), function (box) {
    var dataEl = box.querySelector('.dg-data');
    if (!dataEl) return;

    var nodes;
    try {
      nodes = JSON.parse(dataEl.textContent);
    } catch (e) {
      return;
    }

    var byId = {};
    nodes.forEach(function (n) {
      byId[n.id] = n;
    });

    var svgNodes = Array.prototype.slice.call(box.querySelectorAll('.dg-node'));
    var buttons = Array.prototype.slice.call(box.querySelectorAll('.dg-btn'));
    var edges = Array.prototype.slice.call(box.querySelectorAll('.dg-edge'));
    var tagEl = box.querySelector('.dg-panel-tag');
    var titleEl = box.querySelector('.dg-panel-title');
    var textEl = box.querySelector('.dg-panel-text');

    var activate = function (id) {
      var node = byId[id];
      if (!node) return;

      svgNodes.forEach(function (g) {
        var on = g.dataset.id === id;
        g.classList.toggle('is-active', on);
        g.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      buttons.forEach(function (b) {
        b.setAttribute('aria-pressed', b.dataset.id === id ? 'true' : 'false');
      });
      edges.forEach(function (p) {
        var pair = (p.dataset.edge || '').split('|');
        p.classList.toggle('is-active', pair.indexOf(id) !== -1);
      });

      if (tagEl) tagEl.textContent = node.tag || '';
      if (titleEl) titleEl.textContent = node.label;
      if (textEl) textEl.textContent = node.detail;
    };

    var onKey = function (e) {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      e.preventDefault();
      activate(this.dataset.id);
    };

    svgNodes.forEach(function (g) {
      g.addEventListener('click', function () {
        activate(g.dataset.id);
      });
      g.addEventListener('keydown', onKey);
    });

    buttons.forEach(function (b) {
      b.addEventListener('click', function () {
        activate(b.dataset.id);
      });
    });

    activate(box.dataset.default || nodes[0].id);
  });

  /* ---- 页脚年份 ---------------------------------------------------------- */
  var year = document.getElementById('year');
  if (year) year.textContent = String(new Date().getFullYear());
})();

/* ---- 光标光斑 + 面板高光 --------------------------------------------------- */
(function () {
  var spot = document.querySelector('.b-spot');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!spot || reduce) return;

  var raf = 0;
  var mx = innerWidth * 0.5;
  var my = innerHeight * 0.3;

  function paint() {
    raf = 0;
    document.body.style.setProperty('--mx', mx + 'px');
    document.body.style.setProperty('--my', my + 'px');
  }

  document.addEventListener('pointermove', function (e) {
    if (e.pointerType === 'touch') return;
    mx = e.clientX;
    my = e.clientY;
    document.body.classList.add('has-pointer');
    if (!raf) raf = requestAnimationFrame(paint);
  }, { passive: true });

  document.querySelectorAll('.b-tile').forEach(function (tile) {
    tile.addEventListener('pointermove', function (e) {
      if (e.pointerType === 'touch') return;
      var r = tile.getBoundingClientRect();
      tile.style.setProperty('--tx', ((e.clientX - r.left) / r.width) * 100 + '%');
      tile.style.setProperty('--ty', ((e.clientY - r.top) / r.height) * 100 + '%');
    }, { passive: true });
  });
})();

/* ---- 面板随指针轻微倾斜 ---------------------------------------------------- */
(function () {
  if (window.gsap) return; // 由 fx.js 的磁吸动效接管
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (!window.matchMedia('(pointer: fine)').matches) return;

  document.querySelectorAll('.b-tile').forEach(function (tile) {
    var raf = 0;
    var rx = 0, ry = 0;

    function apply() {
      raf = 0;
      tile.style.setProperty('--rx', rx.toFixed(2) + 'deg');
      tile.style.setProperty('--ry', ry.toFixed(2) + 'deg');
    }

    tile.addEventListener('pointermove', function (e) {
      var r = tile.getBoundingClientRect();
      var px = (e.clientX - r.left) / r.width - 0.5;
      var py = (e.clientY - r.top) / r.height - 0.5;
      rx = (-py * 2.4).toFixed(2);
      ry = (px * 3.2).toFixed(2);
      if (!raf) raf = requestAnimationFrame(apply);
    }, { passive: true });

    tile.addEventListener('pointerleave', function () {
      rx = 0; ry = 0;
      if (!raf) raf = requestAnimationFrame(apply);
    });
  });
})();
