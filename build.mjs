// 构建：读取 content.mjs，生成纯静态 index.html（无需框架、无需运行时）
// 用法：node build.mjs
import { writeFileSync } from 'node:fs';
import { content } from './content.mjs';

const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const { meta, profile, about, work, stack, experience, contact } = content;

const nav = [
  ['#work', '项目'],
  ['#stack', '技术栈'],
  ['#about', '关于'],
  ['#experience', '经历'],
];

/* ---------------------------------------------------------------- 组件 ---- */

const badge = (text) => `<span class="badge">${esc(text)}</span>`;

const sectionHead = (no, title, lede) => `
      <header class="section-head reveal">
        <span class="section-no">${esc(no)}</span>
        <h2>${esc(title)}</h2>
        ${lede ? `<p class="section-lede">${esc(lede)}</p>` : ''}
      </header>`;

const metrics = (list, cls = 'case-metrics') => `
            <ul class="${cls}">
${list
  .map(
    ([value, label]) => `              <li><b>${esc(value)}</b><i>${esc(label)}</i></li>`,
  )
  .join('\n')}
            </ul>`;

const caseItem = (p) => `
        <details class="case reveal" id="case-${esc(p.id)}">
          <summary class="case-head">
            <span class="case-no">${esc(p.no)}</span>
            <span class="case-main">
              <span class="case-title">${esc(p.title)}${p.draft ? ' ' + badge('示例内容') : ''}</span>
              <span class="case-summary">${esc(p.summary)}</span>
              <span class="case-tags">${p.tags.map((t) => `<span>${esc(t)}</span>`).join('')}</span>
            </span>
            <span class="case-side">
              ${metrics(p.metrics)}
              <span class="case-toggle" aria-hidden="true"></span>
            </span>
          </summary>

          <div class="case-body">
            <div class="case-col">
              <div class="block">
                <h3>背景与问题</h3>
                <p>${esc(p.context)}</p>
              </div>
              <div class="block">
                <h3>我的角色</h3>
                <p>${esc(p.roleText)}</p>
              </div>
              <div class="block">
                <h3>结果</h3>
                <dl class="results">
${p.results
  .map(
    (r) => `                  <div><dt>${esc(r.value)}</dt><dd>${esc(r.label)}<span>${esc(r.note)}</span></dd></div>`,
  )
  .join('\n')}
                </dl>
              </div>
            </div>

            <div class="case-col">
              <div class="block">
                <h3>关键设计</h3>
                <ol class="decisions">
${p.decisions
  .map(
    (d) => `                  <li><h4>${esc(d.title)}</h4><p>${esc(d.text)}</p></li>`,
  )
  .join('\n')}
                </ol>
              </div>
              <div class="block">
                <h3>技术栈</h3>
                <p class="mono stacked">${p.stack.map((s) => `<span>${esc(s)}</span>`).join('')}</p>
              </div>
              ${
                p.links?.length
                  ? `<div class="block">
                <h3>链接</h3>
                <p class="case-links">${p.links
                  .map((l) => `<a href="${esc(l.href)}" target="_blank" rel="noreferrer">${esc(l.label)} <span aria-hidden="true">↗</span></a>`)
                  .join('')}</p>
              </div>`
                  : ''
              }
              <p class="case-period mono">${esc(p.period)} · ${esc(p.role)}</p>
            </div>
          </div>
        </details>`;

/* ---------------------------------------------------------------- 页面 ---- */

const initials = profile.nameEn
  .split(/\s+/)
  .map((w) => w[0])
  .join('')
  .slice(0, 2)
  .toUpperCase();

const favicon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <rect width="64" height="64" rx="8" fill="#0a0b0a"/>
  <text x="32" y="42" font-family="ui-monospace,Consolas,monospace" font-size="24" letter-spacing="1"
        fill="#c9f24f" text-anchor="middle">${initials}</text>
</svg>
`;
writeFileSync(new URL('./assets/favicon.svg', import.meta.url), favicon, 'utf8');

const html = `<!doctype html>
<html lang="${esc(meta.lang)}">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${esc(meta.title)}</title>
  <meta name="description" content="${esc(meta.description)}" />
  <meta name="author" content="${esc(profile.name)}" />
  <meta name="theme-color" content="#0a0b0a" />
  <link rel="icon" href="./assets/favicon.svg" type="image/svg+xml" />
  <meta property="og:type" content="website" />
  <meta property="og:title" content="${esc(meta.title)}" />
  <meta property="og:description" content="${esc(meta.description)}" />
  <meta property="og:url" content="${esc(meta.url)}" />
  <link rel="stylesheet" href="./assets/styles.css" />
  <script>
    // 标记 JS 可用（渐入动画的初始隐藏只对 js 生效，脚本失效也不会白屏）
    document.documentElement.classList.add('js');
    // 主题在首屏渲染前定好，避免闪白
    try {
      var t = localStorage.getItem('theme');
      if (!t) t = matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
      document.documentElement.dataset.theme = t;
    } catch (e) {
      document.documentElement.dataset.theme = 'dark';
    }
  </script>
</head>
<body>
  <a class="skip-link" href="#main">跳到主要内容</a>

  <header class="topbar" id="topbar">
    <div class="wrap topbar-inner">
      <a class="brand" href="#top" aria-label="${esc(profile.name)} 主页">
        <span class="brand-mark">${esc(profile.nameEn.split(' ').map((w) => w[0]).join('').slice(0, 2))}</span>
        <span class="brand-text">
          <b>${esc(profile.name)}</b>
          <em>${esc(profile.role)}</em>
        </span>
      </a>

      <nav class="nav" id="site-nav" aria-label="主导航">
${nav.map(([href, label]) => `        <a href="${href}">${esc(label)}</a>`).join('\n')}
      </nav>

      <div class="topbar-actions">
        <a class="btn btn-ghost btn-sm" href="${esc(profile.github)}" target="_blank" rel="noreferrer">GitHub <span aria-hidden="true">↗</span></a>
        <button class="icon-btn nav-toggle" id="nav-toggle" type="button" aria-label="打开菜单" aria-expanded="false" aria-controls="site-nav">
          <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round">
            <path d="M2 4.5h12M2 8h12M2 11.5h12" />
          </svg>
        </button>
        <button class="icon-btn" id="theme-toggle" type="button" aria-label="切换深色 / 浅色主题" aria-pressed="false">
          <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round">
            <circle cx="12" cy="12" r="4.2" />
            <path d="M12 2.6v2.2M12 19.2v2.2M2.6 12h2.2M19.2 12h2.2M5.4 5.4l1.6 1.6M17 17l1.6 1.6M18.6 5.4L17 7M7 17l-1.6 1.6" />
          </svg>
        </button>
      </div>
    </div>
  </header>

  <main id="main">
    <!-- ======================================================= 首屏 -->
    <section class="hero" id="top">
      <div class="wrap hero-grid">
        <div class="hero-main">
          <p class="eyebrow reveal"><span class="pulse"></span>${esc(profile.status)} · ${esc(profile.location)}</p>

          <h1 class="reveal">
            <span class="h1-name">${esc(profile.name)}</span>
            <span class="h1-sub mono">${esc(profile.nameEn)} — ${esc(profile.role.replace(/ · /g, ' / '))}</span>
          </h1>

          <p class="hero-tagline reveal">${esc(profile.tagline)}</p>

          <div class="hero-actions reveal">
            <a class="btn btn-primary" href="#work">查看精选项目 <span aria-hidden="true">→</span></a>
            ${
              profile.resume
                ? `<a class="btn" href="${esc(profile.resume)}" download="${esc(profile.name)}-简历.pdf">下载简历 <span class="mono sm">PDF</span></a>`
                : `<a class="btn" href="#about">关于我 <span aria-hidden="true">↓</span></a>`
            }
          </div>

          <ul class="hero-stats reveal">
${profile.stats.map(([v, l]) => `            <li><b>${esc(v)}</b><span>${esc(l)}</span></li>`).join('\n')}
          </ul>
        </div>

        <aside class="idcard reveal" aria-label="速览">
          <div class="idcard-top mono">
            <span class="idcard-dots" aria-hidden="true"><i></i><i></i><i></i></span>
            <span>~/profile</span>
          </div>
          <dl class="idcard-body">
${profile.facts.map(([k, v]) => `            <div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('\n')}
          </dl>
          <div class="idcard-foot mono">
            <span>${esc(profile.email)}</span>
            <button class="copy" type="button" data-copy="${esc(profile.email)}" aria-label="复制邮箱">复制</button>
          </div>
        </aside>
      </div>
    </section>

    <!-- ======================================================= 项目 -->
    <section class="section" id="work">
      <div class="wrap">
${sectionHead('01', '精选项目', '每个项目只回答三个问题：当时的真实问题是什么、我做了哪些取舍、最后拿到的数字是什么。点击展开细节。')}

        <div class="cases">
${work.map(caseItem).join('\n')}
        </div>

        <p class="section-foot mono">
          <a href="${esc(profile.github)}" target="_blank" rel="noreferrer">更多实验性项目在 GitHub <span aria-hidden="true">↗</span></a>
        </p>
      </div>
    </section>

    <!-- ======================================================= 技术栈 -->
    <section class="section" id="stack">
      <div class="wrap">
${sectionHead('02', '技术栈', '按「用它能交付什么」分组，而不是罗列见过的名词。')}

        <div class="tech-list reveal">
${stack
  .map(
    (g) => `          <div class="tech-row">
            <h3>${esc(g.group)}</h3>
            <p>${g.items.map((i) => `<span>${esc(i)}</span>`).join('')}</p>
          </div>`,
  )
  .join('\n')}
        </div>
      </div>
    </section>

    <!-- ======================================================= 关于 -->
    <section class="section" id="about">
      <div class="wrap">
${sectionHead('03', '关于', '')}

        <div class="about-grid">
          <div class="about-lead reveal">
            <p class="lead">${esc(about.lead)}</p>
${about.paragraphs.map((p) => `            <p>${esc(p)}</p>`).join('\n')}
          </div>

          <ul class="principles reveal">
${about.principles
  .map(
    (p, i) => `            <li>
              <span class="mono">0${i + 1}</span>
              <h4>${esc(p.title)}</h4>
              <p>${esc(p.text)}</p>
            </li>`,
  )
  .join('\n')}
          </ul>
        </div>
      </div>
    </section>

    <!-- ======================================================= 经历 -->
    <section class="section" id="experience">
      <div class="wrap">
${sectionHead('04', '经历', '')}

        <ul class="timeline">
${experience
  .map(
    (e) => `          <li class="reveal">
            <span class="timeline-period mono">${esc(e.period)}</span>
            <div class="timeline-main">
              <h3>${esc(e.org)}<span>${esc(e.role)}</span></h3>
              <p>${esc(e.note)}</p>
            </div>
          </li>`,
  )
  .join('\n')}
        </ul>
      </div>
    </section>

    <!-- ======================================================= 联系 -->
    <section class="contact" id="contact">
      <div class="wrap">
        <div class="contact-inner reveal">
          <p class="section-no">05</p>
          <h2>聊聊？</h2>
          <p class="contact-note">${esc(contact.note)}</p>

          <div class="contact-email">
            <a href="mailto:${esc(contact.email)}" class="mono">${esc(contact.email)}</a>
            <button class="btn btn-sm" type="button" data-copy="${esc(contact.email)}">复制邮箱</button>
          </div>

          <ul class="contact-links">
${contact.links
  .filter((l) => profile.resume || l.label.indexOf('简历') === -1)
  .map((l) => {
    const ext = /^https?:/.test(l.href) ? ' target="_blank" rel="noreferrer"' : '';
    return `            <li><a href="${esc(l.href)}"${ext}>${esc(l.label)} <span aria-hidden="true">↗</span></a></li>`;
  })
  .join('\n')}
          </ul>
        </div>
      </div>
    </section>
  </main>

  <footer class="footer">
    <div class="wrap footer-inner mono">
      <span>© <span id="year">2025</span> ${esc(profile.name)}</span>
      <span>手写 HTML / CSS · 无框架 · 无追踪</span>
      <a href="#top">回到顶部 ↑</a>
    </div>
  </footer>

  <div class="toast" id="toast" role="status" aria-live="polite"></div>

  <script src="./assets/main.js" defer></script>
</body>
</html>
`;

writeFileSync(new URL('./index.html', import.meta.url), html, 'utf8');
console.log(`✓ index.html 已生成（${work.length} 个项目，${stack.length} 组技术栈）`);
