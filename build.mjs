// 构建：读取 content.mjs，生成纯静态 index.html（无需框架、无需运行时）
// 用法：node build.mjs
import { writeFileSync } from 'node:fs';
import { content } from './content.mjs';

const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const { meta, profile, about, work, stack, experience, contact } = content;

const NUM = ['01', '02', '03', '04', '05', '06'];

const nav = [
  ['#work', '项目'],
  ['#stack', '技术栈'],
  ['#about', '关于'],
  ['#experience', '经历'],
  ['#contact', '联系'],
];

/* ---------------------------------------------------------------- 组件 ---- */

const sectionHead = (no, title, lede) => `
      <header class="sec-head reveal">
        <span class="sec-no">${esc(NUM[no - 1])}</span>
        <h2>${esc(title)}</h2>
        ${lede ? `<p class="sec-note">${esc(lede)}</p>` : ''}
      </header>`;

const caseItem = (p) => `
        <details class="case reveal" id="case-${esc(p.id)}">
          <summary class="case-row">
            <span class="case-no">${esc(p.no)}</span>
            <span class="case-head">
              <span class="case-title">${esc(p.title)}</span>
              <span class="case-sub">${esc(p.summary)}</span>
              <span class="case-tags">${p.tags.map((t) => `<span>${esc(t)}</span>`).join('')}</span>
            </span>
            <span class="case-figs">
${p.metrics.map(([v, l]) => `              <span><b>${esc(v)}</b><i>${esc(l)}</i></span>`).join('\n')}
            </span>
            <span class="case-more" data-open="展开细节" data-close="收起"><span>展开细节</span></span>
          </summary>

          <div class="case-body">
            <div class="case-col">
              <h3>背景</h3>
              <p>${esc(p.context)}</p>
              <h3>角色</h3>
              <p>${esc(p.roleText)}</p>
              <h3>结果</h3>
              <dl class="results">
${p.results.map((r) => `                <div><dt>${esc(r.value)}</dt><dd><b>${esc(r.label)}</b><span>${esc(r.note)}</span></dd></div>`).join('\n')}
              </dl>
            </div>

            <div class="case-col">
              <h3>关键设计</h3>
              <ol class="decisions">
${p.decisions.map((d, i) => `                <li><h4><span>${esc(NUM[i])}</span>${esc(d.title)}</h4><p>${esc(d.text)}</p></li>`).join('\n')}
              </ol>
              <h3>技术栈</h3>
              <p class="stack-line">${p.stack.map((s) => `<span>${esc(s)}</span>`).join('')}</p>
              ${
                p.links?.length
                  ? `<h3>链接</h3>
              <p class="case-links">${p.links
                .map((l) => `<a href="${esc(l.href)}" target="_blank" rel="noreferrer">${esc(l.label)}</a>`)
                .join('')}</p>`
                  : ''
              }
              <p class="case-period">${esc(p.period)} · ${esc(p.role)}</p>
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
  <rect width="64" height="64" fill="#09090b"/>
  <text x="32" y="44" font-family="Inter, Segoe UI, sans-serif" font-size="28" font-weight="600"
        fill="#fafafa" text-anchor="middle">${initials}</text>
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
  <meta name="theme-color" content="#fafafa" />
  <link rel="icon" href="./assets/favicon.svg" type="image/svg+xml" />
  <meta property="og:type" content="website" />
  <meta property="og:title" content="${esc(meta.title)}" />
  <meta property="og:description" content="${esc(meta.description)}" />
  <meta property="og:url" content="${esc(meta.url)}" />
  <link rel="stylesheet" href="./assets/styles.css" />
  <script>
    document.documentElement.classList.add('js');
    try {
      var t = localStorage.getItem('theme');
      if (!t) t = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
      document.documentElement.dataset.theme = t;
    } catch (e) {
      document.documentElement.dataset.theme = 'light';
    }
  </script>
</head>
<body>
  <a class="skip" href="#main">跳到正文</a>

  <header class="topbar" id="topbar">
    <div class="wrap topbar-inner">
      <a class="wordmark" href="#top">
        <span class="wordmark-cn">${esc(profile.name)}</span>
        <span class="wordmark-en">${esc(profile.nameEn)}</span>
      </a>

      <nav class="nav" id="site-nav" aria-label="栏目">
${nav.map(([href, label]) => `        <a href="${href}">${esc(label)}</a>`).join('\n')}
      </nav>

      <div class="topbar-actions">
        <button class="text-btn nav-toggle" id="nav-toggle" type="button" aria-controls="site-nav" aria-expanded="false">目录</button>
        <button class="text-btn" id="theme-toggle" type="button" aria-pressed="false" aria-label="切换深色 / 浅色">夜</button>
      </div>
    </div>
  </header>

  <main id="main">
    <!-- ======================================================= 首屏 -->
    <section class="hero" id="top">
      <div class="wrap hero-grid">
        <div class="hero-main">
          <p class="kicker reveal">作品集 · ${esc(meta.issue)}</p>
          <h1 class="masthead reveal">${esc(profile.name)}</h1>
          <p class="role reveal">${esc(profile.role.replace(/ · /g, ' / '))}</p>
          <p class="lead reveal">${esc(profile.tagline)}</p>
          <p class="byline reveal">${esc(profile.status)} · ${esc(profile.location)}</p>
          <p class="hero-links reveal">
            <a class="link" href="#work">看项目</a>
            <span class="sep">／</span>
            <a class="link" href="mailto:${esc(profile.email)}">写封邮件</a>
          </p>
        </div>

        <aside class="dossier reveal" aria-label="档案">
          <h2 class="dossier-title">档案</h2>
          <dl>
${profile.facts.map(([k, v]) => `            <div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('\n')}
          </dl>
          <p class="dossier-foot">
            <a href="mailto:${esc(profile.email)}">${esc(profile.email)}</a>
            <button class="text-btn" type="button" data-copy="${esc(profile.email)}" aria-label="复制邮箱">复制</button>
          </p>
        </aside>
      </div>

      <div class="wrap">
        <ul class="figures reveal">
${profile.stats.map(([v, l]) => `          <li><b>${esc(v)}</b><span>${esc(l)}</span></li>`).join('\n')}
        </ul>
      </div>
    </section>

    <!-- ======================================================= 项目 -->
    <section class="sec" id="work">
      <div class="wrap">
${sectionHead(1, '精选项目', '每个项目只回答三件事：当时的问题、我做的取舍、最后拿到的数字。')}

        <div class="cases">
${work.map(caseItem).join('\n')}
        </div>

        <p class="sec-foot"><a class="link" href="${esc(profile.github)}" target="_blank" rel="noreferrer">GitHub 上还有几个更小的实验</a></p>
      </div>
    </section>

    <!-- ======================================================= 技术栈 -->
    <section class="sec" id="stack">
      <div class="wrap">
${sectionHead(2, '技术栈', '按「用它能交付什么」分组，而不是罗列见过的名词。')}

        <div class="stack-list reveal">
${stack
  .map(
    (g) => `          <div class="stack-row">
            <h3>${esc(g.group)}</h3>
            <p>${g.items.map((i) => `<span>${esc(i)}</span>`).join('')}</p>
          </div>`,
  )
  .join('\n')}
        </div>
      </div>
    </section>

    <!-- ======================================================= 关于 -->
    <section class="sec" id="about">
      <div class="wrap">
${sectionHead(3, '关于', '')}

        <div class="about-grid">
          <div class="about-lead reveal">
            <p class="lead">${esc(about.lead)}</p>
${about.paragraphs.map((p) => `            <p>${esc(p)}</p>`).join('\n')}
          </div>

          <ol class="principles reveal">
${about.principles.map((p, i) => `            <li>
              <h3><span>${esc(NUM[i])}</span>${esc(p.title)}</h3>
              <p>${esc(p.text)}</p>
            </li>`).join('\n')}
          </ol>
        </div>
      </div>
    </section>

    <!-- ======================================================= 经历 -->
    <section class="sec" id="experience">
      <div class="wrap">
${sectionHead(4, '经历', '')}

        <ul class="chrono">
${experience
  .map(
    (e) => `          <li class="reveal">
            <span class="chrono-date">${esc(e.period)}</span>
            <div class="chrono-main">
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
    <section class="sec contact" id="contact">
      <div class="wrap">
        <header class="sec-head reveal">
          <span class="sec-no">${esc(NUM[4])}</span>
          <h2>联系</h2>
          <p class="sec-note">${esc(contact.note)}</p>
        </header>

        <div class="contact-body reveal">
          <p class="contact-mail"><a href="mailto:${esc(contact.email)}">${esc(contact.email)}</a></p>
          <p class="contact-actions">
            <button class="btn" type="button" data-copy="${esc(contact.email)}">复制邮箱</button>
            ${
              profile.resume
                ? `<a class="btn" href="${esc(profile.resume)}" download="${esc(profile.name)}-简历.pdf">下载简历 PDF</a>`
                : ''
            }
          </p>
          <p class="contact-links">
${contact.links
  .filter((l) => profile.resume || l.label.indexOf('简历') === -1)
  .map((l) => {
    const ext = /^https?:/.test(l.href) ? ' target="_blank" rel="noreferrer"' : '';
    return `            <a href="${esc(l.href)}"${ext}>${esc(l.label)}</a>`;
  })
  .join('\n')}
          </p>
        </div>
      </div>
    </section>
  </main>

  <footer class="footer">
    <div class="wrap footer-inner">
      <span>© <span id="year">2026</span> ${esc(profile.name)}</span>
      <span class="footer-note">手写 HTML / CSS · 无框架 · 无追踪</span>
      <a class="link" href="#top">回到顶部</a>
    </div>
  </footer>

  <div class="toast" id="toast" role="status" aria-live="polite"></div>

  <script src="./assets/main.js" defer></script>
</body>
</html>
`;

writeFileSync(new URL('./index.html', import.meta.url), html, 'utf8');
console.log(`✓ index.html 已生成（${work.length} 个项目，${stack.length} 组技术栈）`);
