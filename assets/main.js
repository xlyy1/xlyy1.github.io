// 交互：主题、导航高亮、滚动渐入、复制邮箱、打印时展开项目
(function () {
  'use strict';

  var root = document.documentElement;
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---- 主题 -------------------------------------------------------------- */
  var toggle = document.getElementById('theme-toggle');
  if (toggle) {
    var syncTheme = function () {
      var light = root.dataset.theme === 'light';
      toggle.setAttribute('aria-pressed', light ? 'true' : 'false');
      toggle.setAttribute('aria-label', light ? '切换到深色主题' : '切换到浅色主题');
      toggle.textContent = light ? '深' : '浅';
      var meta = document.querySelector('meta[name="theme-color"]');
      if (meta) meta.setAttribute('content', light ? '#f7f6f3' : '#0b0b0c');
    };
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

  /* ---- 移动端菜单 -------------------------------------------------------- */
  var navToggle = document.getElementById('nav-toggle');
  var siteNav = document.getElementById('site-nav');
  if (navToggle && siteNav) {
    var setNav = function (open) {
      siteNav.classList.toggle('is-open', open);
      navToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      navToggle.setAttribute('aria-label', open ? '关闭菜单' : '打开菜单');
    };
    navToggle.addEventListener('click', function () {
      setNav(!siteNav.classList.contains('is-open'));
    });
    siteNav.addEventListener('click', function (e) {
      if (e.target.closest('a')) setNav(false);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') setNav(false);
    });
    var wide = window.matchMedia('(min-width: 721px)');
    wide.addEventListener('change', function (e) {
      if (e.matches) setNav(false);
    });
  }

  /* ---- 顶栏分隔线 -------------------------------------------------------- */
  var topbar = document.getElementById('topbar');
  if (topbar) {
    var onScroll = function () {
      topbar.classList.toggle('is-stuck', window.scrollY > 8);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
  }

  /* ---- 滚动渐入 ---------------------------------------------------------- */
  var reveals = Array.prototype.slice.call(document.querySelectorAll('.reveal'));
  if ('IntersectionObserver' in window && !reduceMotion) {
    var io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          var el = entry.target;
          var delay = Math.min(Number(el.dataset.delay || 0), 240);
          setTimeout(function () {
            el.classList.add('in');
          }, delay);
          io.unobserve(el);
        });
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.05 }
    );
    reveals.forEach(function (el, i) {
      // 同一组元素轻微错峰
      if (!el.dataset.delay) el.dataset.delay = String((i % 4) * 60);
      io.observe(el);
    });
  } else {
    reveals.forEach(function (el) {
      el.classList.add('in');
    });
  }

  /* ---- 导航高亮 ---------------------------------------------------------- */
  var links = Array.prototype.slice.call(document.querySelectorAll('.nav a'));
  var targets = links
    .map(function (a) {
      return document.querySelector(a.getAttribute('href'));
    })
    .filter(Boolean);

  if (targets.length && 'IntersectionObserver' in window) {
    var current = function () {
      var mid = window.innerHeight * 0.35;
      var active = targets[0];
      targets.forEach(function (t) {
        if (t.getBoundingClientRect().top <= mid) active = t;
      });
      return active;
    };
    var markActive = function () {
      var act = current();
      links.forEach(function (a) {
        a.classList.toggle('is-active', a.getAttribute('href') === '#' + act.id);
      });
    };
    markActive();
    window.addEventListener('scroll', markActive, { passive: true });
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
    btn.addEventListener('click', function () {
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

  /* ---- 展开文案 ---------------------------------------------------------- */
  Array.prototype.forEach.call(document.querySelectorAll('details.plate'), function (d) {
    var more = d.querySelector('.plate-more');
    var label = more && more.querySelector('span');
    if (!label) return;
    var sync = function () {
      label.textContent = d.open ? more.dataset.close : more.dataset.open;
    };
    sync();
    d.addEventListener('toggle', sync);
  });

  /* ---- 打印时展开所有项目 ------------------------------------------------ */
  var cases = Array.prototype.slice.call(document.querySelectorAll('details.plate'));
  var openedForPrint = [];
  window.addEventListener('beforeprint', function () {
    openedForPrint = cases.filter(function (d) {
      return !d.open;
    });
    openedForPrint.forEach(function (d) {
      d.open = true;
    });
  });
  window.addEventListener('afterprint', function () {
    openedForPrint.forEach(function (d) {
      d.open = false;
    });
    openedForPrint = [];
  });

  /* ---- 页脚年份 ---------------------------------------------------------- */
  var year = document.getElementById('year');
  if (year) year.textContent = String(new Date().getFullYear());
})();
