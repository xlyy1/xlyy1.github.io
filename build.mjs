// 构建：读取 content.mjs，生成纯静态 index.html（无框架、无运行时、无外部资源）
// 用法：node build.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { content } from './content.mjs';

const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const { meta, profile, about, work, stack, experience, contact } = content;

/* GitHub 数据由 scripts/github.mjs 抓取；没有这个文件时整块跳过。 */
const gh = (() => {
  try {
    return JSON.parse(readFileSync(new URL('./data/github.json', import.meta.url), 'utf8'));
  } catch {
    return null;
  }
})();

const NO = {
  work: '01',
  gh: gh ? '02' : null,
  stack: gh ? '03' : '02',
  exp: gh ? '04' : '03',
  about: gh ? '05' : '04',
  contact: gh ? '06' : '05',
};


const NAV = [
  ['#work', '项目'],
  ...(gh ? [['#github', '开源']] : []),
  ['#stack', '技术栈'],
  ['#experience', '经历'],
  ['#about', '关于'],
  ['#contact', '联系'],
];

const num = (n) => String(n).padStart(2, '0');

/* ---------------------------------------------------------------- GitHub ---- */

// 贡献日历：按周分列排布（GitHub 的格子顺序是「周优先」），首周不足七天时补空格。
const heatmap = (cal, range) => {
  if (!cal?.days?.length) return '';
  const days = cal.days;
  const pad = new Date(`${days[0].date}T00:00:00Z`).getUTCDay();
  const weeks = Math.ceil((pad + days.length) / 7);
  const cells = [];

  for (let i = 0; i < pad; i++) cells.push('<i class="heat-cell is-empty"></i>');
  for (const d of days) {
    const label = `${d.date} · ${d.count ? `${d.count} 次贡献` : '无贡献'}`;
    cells.push(`<i class="heat-cell" data-l="${d.level}" title="${label}"></i>`);
  }
  while (cells.length % 7) cells.push('<i class="heat-cell is-empty"></i>');

  const months = [];
  let lastMonth = '';
  let lastCol = -2;
  days.forEach((d, i) => {
    const m = d.date.slice(0, 7);
    if (m === lastMonth) return;
    lastMonth = m;
    const col = Math.floor((pad + i) / 7) + 1;
    if (col <= lastCol + 1) return; // 月份落在同一列时不重复标
    lastCol = col;
    months.push(`<span style="grid-column-start:${col}">${Number(d.date.slice(5, 7))} 月</span>`);
  });

  return `<div class="heat" role="img" aria-label="过去一年 GitHub 贡献日历：${cal.from} 至 ${cal.to}，共 ${cal.total} 次贡献">
        <div class="heat-grid-wrap">
          <div class="heat-inner">
            <div class="heat-months mono" style="grid-template-columns:repeat(${weeks},var(--cell))">${months.join('')}</div>
            <div class="heat-grid" style="grid-template-columns:repeat(${weeks},var(--cell))">${cells.join('')}</div>
          </div>
        </div>
        <div class="heat-meta">
          <p class="heat-legend mono">少 ${[0, 1, 2, 3, 4].map((l) => `<i class="heat-cell" data-l="${l}"></i>`).join('')} 多</p>
          ${range ? `<p class="heat-range mono">${range}</p>` : ''}
        </div>
      </div>`;
};

const ghSection = () => {
  if (!gh) return '';
  const c = gh.contributions || {};
  const range = c.from && c.to ? `${c.from.slice(0, 4)}.${c.from.slice(5, 7)} – ${c.to.slice(0, 4)}.${c.to.slice(5, 7)}` : '';
  const stamp = gh.fetchedAt ? gh.fetchedAt.slice(0, 10) : '';

  return `    <!-- ======================================================= 开源 -->
    <section class="sec" id="github">
      <div class="wrap">
        <header class="sec-head reveal">
          <p class="sec-label mono">${NO.gh} / GITHUB</p>
          <h2>代码、提交、上游 review，都摊在这。</h2>
          <p class="sec-note">页面构建时读取公开数据，不在浏览器里请求 GitHub；数字抓取于 ${stamp}。</p>
        </header>

        <div class="gh-figures reveal">
          <div><b>${esc(c.total ?? 0)}</b><span>过去一年贡献</span></div>
          <div><b>${esc(c.activeDays ?? 0)}</b><span>活跃天数</span></div>
          <div><b>${esc(c.longestStreak ?? 0)}</b><span>最长连续天数</span></div>
          <div><b>${esc(gh.profile?.publicRepos ?? 0)}</b><span>公开仓库</span></div>
        </div>

        <div class="reveal">
          ${heatmap(c, range)}
        </div>

        <div class="gh-cols">
          <div class="gh-repos reveal">
            <h3 class="label mono">自己写的</h3>
            <ul>
${(gh.repos || [])
  .map(
    (r) => `              <li>
                <a href="${esc(r.url)}" target="_blank" rel="noreferrer">
                  <span class="repo-name">${esc(r.name)}</span>
                  <span class="repo-desc">${esc(r.desc || '—')}</span>
                  <span class="repo-meta mono">${esc(r.lang || '—')}${r.stars ? ` · ★ ${esc(r.stars)}` : ''} · ${esc(r.pushed)}</span>
                </a>
              </li>`,
  )
  .join('\n')}
            </ul>
          </div>

          <div class="gh-activity reveal">
            <h3 class="label mono">最近在做什么</h3>
            <ol>
${(gh.activity || [])
  .map(
    (a) => `              <li><span class="mono">${esc(a.date.slice(5))}</span><span>${esc(a.text)}</span><span class="mono">${esc(a.repo.split('/')[1] || a.repo)}</span></li>`,
  )
  .join('\n')}
            </ol>
            <p class="gh-more mono"><a href="https://github.com/${esc(gh.login)}" target="_blank" rel="noreferrer">github.com/${esc(gh.login)} ↗</a></p>
          </div>
        </div>
      </div>
    </section>

`;
};

/* ---------------------------------------------------------------- 组件 ---- */

// 结构图：按网格坐标算位置，front-end 只负责点亮节点 / 显示说明。
const diagramBlock = (d) => {
  const PAD = 24, CW = 232, CH = 96, NW = 184, NH = 64;
  const W = PAD * 2 + (d.cols - 1) * CW + NW;
  const H = PAD * 2 + (d.rows - 1) * CH + NH;
  const pos = {};
  for (const n of d.nodes) pos[n.id] = { x: PAD + n.col * CW, y: PAD + n.row * CH, w: NW, h: NH };

  const edges = d.edges
    .map((e) => {
      const [from, to, kind] = Array.isArray(e) ? e : [e.from, e.to, e.kind];
      const a = pos[from];
      const b = pos[to];
      let path;
      if (kind === 'loop') {
        const sx = a.x + 28;
        const tx = b.x + b.w / 2;
        path = `M${sx} ${a.y + a.h} V${H - 6} H${tx} V${b.y + b.h}`;
      } else if (a.x === b.x) {
        const cx = a.x + a.w / 2;
        path =
          b.y > a.y
            ? `M${cx} ${a.y + a.h} V${b.y}`
            : `M${cx} ${a.y} V${b.y + b.h}`;
      } else if (b.x > a.x) {
        const x1 = a.x + a.w, y1 = a.y + a.h / 2, x2 = b.x, y2 = b.y + b.h / 2;
        const bus = x1 + 24;
        path = `M${x1} ${y1} H${bus} V${y2} H${x2}`;
      } else {
        const x1 = a.x, y1 = a.y + a.h / 2, x2 = b.x + b.w, y2 = b.y + b.h / 2;
        const bus = x1 - 24;
        path = `M${x1} ${y1} H${bus} V${y2} H${x2}`;
      }
      return `<path class="dg-edge" data-edge="${from}|${to}" d="${path}" />`;
    })
    .join('');

  const nodes = d.nodes
    .map((n) => {
      const { x, y, w, h } = pos[n.id];
      return `<g class="dg-node" data-id="${n.id}" tabindex="0" role="button" aria-pressed="false">
              <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6" />
              <text class="dg-label" x="${x + w / 2}" y="${y + 28}">${esc(n.label)}</text>
              <text class="dg-sub" x="${x + w / 2}" y="${y + 47}">${esc(n.sub)}</text>
            </g>`;
    })
    .join('');

  const payload = d.nodes.map(({ id, label, tag, detail }) => ({ id, label, tag, detail }));
  const json = JSON.stringify(payload).replace(/</g, '\\u003c');

  return `        <div class="plate-figure">
          <div class="dg" data-default="${d.nodes[0].id}">
            <p class="dg-hint mono">${esc(d.caption || '')}</p>
            <div class="dg-svg-wrap">
              <svg class="dg-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="项目结构示意">${edges}${nodes}</svg>
            </div>
            <ol class="dg-list">
${d.nodes.map((n) => `              <li><button class="dg-btn" type="button" data-id="${n.id}">${esc(n.label)}</button></li>`).join('\n')}
            </ol>
            <div class="dg-panel" aria-live="polite">
              <p class="dg-panel-tag mono"></p>
              <h4 class="dg-panel-title"></h4>
              <p class="dg-panel-text"></p>
            </div>
            <script type="application/json" class="dg-data">${json}</script>
          </div>
        </div>`;
};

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

${p.diagram ? diagramBlock(p.diagram) : ''}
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
  <link rel="preload" href="./assets/fonts/noto-sans-sc.woff2" as="font" type="font/woff2" crossorigin />
  <link rel="preload" href="./assets/fonts/inter.woff2" as="font" type="font/woff2" crossorigin />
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
          <p class="sec-label mono">${NO.work} / WORK</p>
          <h2>四个项目，四种把不确定性关进盒子的办法。</h2>
          <p class="sec-note">每个项目只回答三件事：当时的问题、我做的取舍、最后拿到的数字。</p>
        </header>

        <div class="plates">
${work.map(projectPlate).join('\n')}
        </div>
      </div>
    </section>

${ghSection()}
    <!-- ======================================================= 技术栈 -->
    <section class="sec" id="stack">
      <div class="wrap">
        <header class="sec-head reveal">
          <p class="sec-label mono">${NO.stack} / STACK</p>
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
          <p class="sec-label mono">${NO.exp} / EXPERIENCE</p>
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
          <p class="sec-label mono">${NO.about} / ABOUT</p>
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
        <p class="sec-label mono reveal">${NO.contact} / CONTACT</p>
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
