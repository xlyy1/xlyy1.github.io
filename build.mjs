// 构建：读取 content.mjs，生成纯静态 index.html（无框架、无运行时、无外部资源）
// 用法：node build.mjs
import { writeFileSync } from 'node:fs';
import { content } from './content.mjs';

const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const { meta, profile, about, work, stack, experience, contact } = content;

const NAV = [
  ['#work', '项目'],
  ['#stack', '技术栈'],
  ['#experience', '经历'],
  ['#about', '关于'],
  ['#contact', '联系'],
];

const num = (n) => String(n).padStart(2, '0');

/* ---------------------------------------------------------------- 组件 ---- */

const projectPlate = (p, i) => `
      <details class="plate reveal" id="case-${esc(p.id)}">
        <summary class="plate-head">
          <span class="plate-no mono">${num(i + 1)}</span>
          <div class="plate-main">
            <h3 class="plate-title">${esc(p.title)}</h3>
            <p class="plate-claim">${esc(p.summary)}</p>
            <p class="plate-tags mono">${p.tags.map((t) => `<span>${esc(t)}</span>`).join('')}</p>
          </div>
          <ul class="plate-figs">
${p.metrics.map(([v, l]) => `            <li><b>${esc(v)}</b><span>${esc(l)}</span></li>`).join('\n')}
          </ul>
          <span class="plate-more mono" data-open="展开" data-close="收起"><span>展开</span></span>
        </summary>

        <div class="plate-body">
          <div class="col">
            <h4 class="label mono">背景</h4>
            <p>${esc(p.context)}</p>
            <h4 class="label mono">我的角色</h4>
            <p>${esc(p.roleText)}</p>
            <h4 class="label mono">结果</h4>
            <dl class="results">
${p.results.map((r) => `              <div><dt>${esc(r.value)}</dt><dd><b>${esc(r.label)}</b><span>${esc(r.note)}</span></dd></div>`).join('\n')}
            </dl>
          </div>

          <div class="col">
            <h4 class="label mono">关键设计</h4>
            <ol class="decisions">
${p.decisions.map((d, k) => `              <li><h5><span class="mono">${num(k + 1)}</span>${esc(d.title)}</h5><p>${esc(d.text)}</p></li>`).join('\n')}
            </ol>
            <h4 class="label mono">技术栈</h4>
            <p class="plate-stack mono">${p.stack.map((s) => `<span>${esc(s)}</span>`).join('')}</p>
            ${
              p.links?.length
                ? `<h4 class="label mono">链接</h4>
            <p class="plate-links">${p.links
              .map((l) => `<a href="${esc(l.href)}" target="_blank" rel="noreferrer">${esc(l.label)} ↗</a>`)
              .join('')}</p>`
                : ''
            }
            <p class="plate-period mono">${esc(p.period)} · ${esc(p.role)}</p>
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

writeFileSync(
  new URL('./assets/favicon.svg', import.meta.url),
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <rect width="64" height="64" fill="#0b0b0c"/>
  <text x="32" y="43" font-family="Inter, Segoe UI, sans-serif" font-size="26" font-weight="700"
        fill="#ff5a2a" text-anchor="middle">${initials}</text>
</svg>
`,
  'utf8',
);

const html = `<!doctype html>
<html lang="${esc(meta.lang)}">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${esc(meta.title)}</title>
  <meta name="description" content="${esc(meta.description)}" />
  <meta name="author" content="${esc(profile.name)}" />
  <meta name="theme-color" content="#0b0b0c" />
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
      if (!t) t = 'dark';
      document.documentElement.dataset.theme = t;
    } catch (e) {
      document.documentElement.dataset.theme = 'dark';
    }
  </script>
</head>
<body>
  <a class="skip" href="#main">跳到正文</a>

  <header class="topbar" id="topbar">
    <div class="wrap topbar-in">
      <a class="brand" href="#top">
        段利烨<span class="mono">DUAN LIYE</span>
      </a>
      <nav class="nav" id="site-nav" aria-label="栏目">
${NAV.map(([href, label]) => `        <a href="${href}">${esc(label)}</a>`).join('\n')}
      </nav>
      <div class="topbar-tools">
        <button class="tool nav-toggle" id="nav-toggle" type="button" aria-controls="site-nav" aria-expanded="false">菜单</button>
        <button class="tool" id="theme-toggle" type="button" aria-pressed="false" aria-label="切换深浅色">深</button>
      </div>
    </div>
  </header>

  <main id="main">
    <!-- ======================================================= 首屏 -->
    <div class="hero wrap" id="top">
      <div class="hero-lead">
        <p class="eyebrow mono">2027 届 · 信息安全 · 安徽理工大学</p>
        <h1>把不确定的 Agent，<br class="brk" />做成<em>可交付</em>的产品。</h1>
        <p class="who"><b>${esc(profile.name)}</b> —— ${esc(profile.role.replace(/ · /g, ' / '))} · 两段实习 · ${esc(profile.location)}</p>
        <div class="cta">
          <a class="btn btn-solid" href="#work">看项目 <span class="mono">→</span></a>
          <a class="btn" href="${esc(profile.resume || '#contact')}" download="${esc(profile.name)}-简历.pdf">下载简历 PDF</a>
        </div>
      </div>

      <aside class="hero-index" aria-label="精选项目索引">
        <p class="index-head mono">SELECTED WORK / ${num(work.length)}</p>
${work
  .map(
    (p, i) => `        <a href="#case-${esc(p.id)}" class="index-row">
          <span class="mono">${num(i + 1)}</span>
          <span class="index-title">${esc(p.indexTitle || p.title)}</span>
          <span class="mono index-fig">${esc(p.metrics[0][0])}</span>
        </a>`,
  )
  .join('\n')}
      </aside>

      <div class="hero-strip">
${profile.stats.map(([v, l]) => `        <div><b>${esc(v)}</b><span>${esc(l)}</span></div>`).join('\n')}
        <a class="hero-github mono" href="${esc(profile.github)}" target="_blank" rel="noreferrer">github.com/xlyy1 ↗</a>
      </div>
    </div>

    <!-- ======================================================= 项目 -->
    <section class="sec" id="work">
      <div class="wrap">
        <header class="sec-head reveal">
          <p class="sec-label mono">01 / WORK</p>
          <h2>四个项目，四种把不确定性关进盒子的办法。</h2>
          <p class="sec-note">每个项目只回答三件事：当时的问题、我做的取舍、最后拿到的数字。</p>
        </header>

        <div class="plates">
${work.map(projectPlate).join('\n')}
        </div>

        <p class="sec-foot mono"><a href="${esc(profile.github)}" target="_blank" rel="noreferrer">GitHub 上还有几个更小的实验 ↗</a></p>
      </div>
    </section>

    <!-- ======================================================= 技术栈 -->
    <section class="sec" id="stack">
      <div class="wrap">
        <header class="sec-head reveal">
          <p class="sec-label mono">02 / STACK</p>
          <h2>按「能交付什么」分组，不是名词表。</h2>
        </header>

        <div class="stack-grid">
${stack
  .map(
    (g) => `          <div class="stack-item reveal">
            <h3 class="mono">${esc(g.group)}</h3>
            <p>${g.items.map((i) => `<span>${esc(i)}</span>`).join('')}</p>
          </div>`,
  )
  .join('\n')}
        </div>
      </div>
    </section>

    <!-- ======================================================= 经历 -->
    <section class="sec" id="experience">
      <div class="wrap">
        <header class="sec-head reveal">
          <p class="sec-label mono">03 / EXPERIENCE</p>
          <h2>两段实习，都在把手工流程变成能对账的链路。</h2>
        </header>

        <ul class="timeline">
${experience
  .map(
    (e) => `          <li class="reveal">
            <span class="time mono">${esc(e.period)}</span>
            <div>
              <h3>${esc(e.org)}<span>${esc(e.role)}</span></h3>
              <p>${esc(e.note)}</p>
            </div>
          </li>`,
  )
  .join('\n')}
        </ul>
      </div>
    </section>

    <!-- ======================================================= 关于 -->
    <section class="sec" id="about">
      <div class="wrap about">
        <div class="about-lead reveal">
          <p class="sec-label mono">04 / ABOUT</p>
          <p class="statement">${esc(about.lead)}</p>
${about.paragraphs.map((p) => `          <p class="para">${esc(p)}</p>`).join('\n')}
        </div>

        <ol class="principles reveal">
${about.principles.map((p, i) => `          <li>
            <span class="mono">${num(i + 1)}</span>
            <div>
              <h3>${esc(p.title)}</h3>
              <p>${esc(p.text)}</p>
            </div>
          </li>`).join('\n')}
        </ol>
      </div>
    </section>

    <!-- ======================================================= 联系 -->
    <section class="sec contact" id="contact">
      <div class="wrap">
        <p class="sec-label mono reveal">05 / CONTACT</p>
        <div class="contact-in">
          <div class="reveal">
            <h2 class="contact-title">聊聊？</h2>
            <p class="contact-note">${esc(contact.note)}</p>
          </div>
          <div class="contact-side reveal">
            <a class="contact-mail mono" href="mailto:${esc(contact.email)}">${esc(contact.email)}</a>
            <div class="cta">
              <button class="btn" type="button" data-copy="${esc(contact.email)}">复制邮箱</button>
              ${
                profile.resume
                  ? `<a class="btn" href="${esc(profile.resume)}" download="${esc(profile.name)}-简历.pdf">简历 PDF</a>`
                  : ''
              }
            </div>
            <p class="contact-links mono">
${contact.links
  .filter((l) => profile.resume || l.label.indexOf('简历') === -1)
  .map((l) => {
    const ext = /^https?:/.test(l.href) ? ' target="_blank" rel="noreferrer"' : '';
    return `              <a href="${esc(l.href)}"${ext}>${esc(l.label)} ↗</a>`;
  })
  .join('\n')}
            </p>
          </div>
        </div>
      </div>
    </section>
  </main>

  <footer class="footer">
    <div class="wrap footer-in">
      <span>© <span id="year">2026</span> ${esc(profile.name)}</span>
      <span class="mono">手写 HTML / CSS · 无框架 · 无追踪</span>
      <a class="mono" href="#top">回到顶部 ↑</a>
    </div>
  </footer>

  <div class="toast" id="toast" role="status" aria-live="polite"></div>

  <script src="./assets/main.js" defer></script>
</body>
</html>
`;

writeFileSync(new URL('./index.html', import.meta.url), html, 'utf8');
console.log(`✓ index.html 已生成（${work.length} 个项目，${stack.length} 组技术栈）`);
