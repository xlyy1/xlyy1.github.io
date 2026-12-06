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

const num = (n) => String(n).padStart(2, '0');

/* ------------------------------------------------------------- GitHub ---- */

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
    if (col <= lastCol + 1) return;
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

/* -------------------------------------------------------------- 拆解图 ---- */

// 从 diagram 数据画一张「结构示意图」，用作首页海报的底图，也是场景里的交互图。
const geometry = (d) => {
  const PAD = 20, CW = 196, CH = 84, NW = 164, NH = 54;
  const W = PAD * 2 + (d.cols - 1) * CW + NW;
  const H = PAD * 2 + (d.rows - 1) * CH + NH;
  const pos = {};
  for (const n of d.nodes) pos[n.id] = { x: PAD + n.col * CW, y: PAD + n.row * CH, w: NW, h: NH };
  return { W, H, pos };
};

const edgePath = (a, b, kind, H) => {
  if (kind === 'loop') return `M${a.x + 26} ${a.y + a.h} V${H - 4} H${b.x + b.w / 2} V${b.y + b.h}`;
  if (a.x === b.x) {
    const cx = a.x + a.w / 2;
    return b.y > a.y ? `M${cx} ${a.y + a.h} V${b.y}` : `M${cx} ${a.y} V${b.y + b.h}`;
  }
  if (b.x > a.x) {
    const bus = a.x + a.w + 22;
    return `M${a.x + a.w} ${a.y + a.h / 2} H${bus} V${b.y + b.h / 2} H${b.x}`;
  }
  const bus = a.x - 22;
  return `M${a.x} ${a.y + a.h / 2} H${bus} V${b.y + b.h / 2} H${b.x + b.w}`;
};

// 海报底图：只画线框，文字极小，缩小后是纹理、放大后是结构。
const posterSVG = (d) => {
  if (!d) return '';
  const { W, H, pos } = geometry(d);
  const edges = d.edges
    .map((e) => {
      const [from, to, kind] = Array.isArray(e) ? e : [e.from, e.to, e.kind];
      const a = pos[from];
      const b = pos[to];
      if (!a || !b) return '';
      return `<path d="${edgePath(a, b, kind, H)}" />`;
    })
    .join('');
  const nodes = d.nodes
    .map((n) => {
      const { x, y, w, h } = pos[n.id];
      return `<g><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2" /><text x="${x + w / 2}" y="${y + 24}">${esc(n.label)}</text><text class="s" x="${x + w / 2}" y="${y + 40}">${esc(n.sub || '')}</text></g>`;
    })
    .join('');
  return `<svg class="bp" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet" aria-hidden="true"><g class="bp-edges">${edges}</g><g class="bp-nodes">${nodes}</g><path class="bp-corner" d="M4 16V4h12M${W - 16} 4h12v12M${W - 4} ${H - 16}v12h-12M16 ${H - 4}H4v-12" /></svg>`;
};

/* ------------------------------------------------------------ 交互图块 ---- */

const diagramBlock = (d) => {
  if (!d) return '';
  const { W, H, pos } = geometry(d);
  const edges = d.edges
    .map((e) => {
      const [from, to, kind] = Array.isArray(e) ? e : [e.from, e.to, e.kind];
      const a = pos[from];
      const b = pos[to];
      if (!a || !b) return '';
      return `<path class="dg-edge" data-edge="${from}|${to}" d="${edgePath(a, b, kind, H)}" />`;
    })
    .join('');

  const nodes = d.nodes
    .map((n) => {
      const { x, y, w, h } = pos[n.id];
      return `<g class="dg-node" data-id="${esc(n.id)}" tabindex="0" role="button" aria-pressed="false">
                <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" />
                <text class="dg-label" x="${x + w / 2}" y="${y + h / 2 - 2}">${esc(n.label)}</text>
                <text class="dg-sub" x="${x + w / 2}" y="${y + h / 2 + 15}">${esc(n.sub || '')}</text>
              </g>`;
    })
    .join('');

  const payload = d.nodes.map(({ id, label, tag, detail }) => ({ id, label, tag, detail }));
  const json = JSON.stringify(payload).replace(/</g, '\\u003c');

  return `<div class="b-fig">
            <div class="dg" data-default="${esc(d.nodes[0].id)}">
              <p class="dg-hint mono">${esc(d.caption || '点节点看说明')}</p>
              <div class="dg-svg-wrap">
                <svg class="dg-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="项目结构示意">${edges}${nodes}</svg>
              </div>
              <ol class="dg-list">
${d.nodes.map((n) => `                <li><button class="dg-btn" type="button" data-id="${esc(n.id)}">${esc(n.label)}</button></li>`).join('\n')}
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

/* -------------------------------------------------------------- 场景 ---- */

const sceneWork = (p, i) => `
      <article class="b-scene" id="s-work-${esc(p.id)}" data-title="${esc(p.indexTitle || p.title)}" hidden>
        <span class="b-scene-ghost mono" aria-hidden="true">${String(i + 1).padStart(2, '0')}</span>
        <div class="b-scene-bar">
          <p class="mono">${num(i + 1)} / WORK · ${esc(p.period)}</p>
          <button class="b-close" type="button" data-close>关闭 <span class="mono">ESC</span></button>
        </div>
        <div class="b-scene-body">
          <div class="b-scene-fig">
${diagramBlock(p.diagram)}
          </div>
          <div class="b-scene-text">
            <h2>${esc(p.title)}</h2>
            <p class="b-sum">${esc(p.summary)}</p>
            <p class="b-scene-chips mono">${(p.tags || []).map((t) => `<span>${esc(t)}</span>`).join('')}</p>

            <dl class="b-kv">
              <div><dt>背景</dt><dd>${esc(p.context)}</dd></div>
              <div><dt>我的角色</dt><dd>${esc(p.roleText)}</dd></div>
            </dl>

            <ul class="b-results">
${p.results.map((r) => `              <li><b>${esc(r.value)}</b><span>${esc(r.label)}</span><em class="mono">${esc(r.note)}</em></li>`).join('\n')}
            </ul>

            <ol class="b-decisions">
${p.decisions.map((d) => `              <li><h3>${esc(d.title)}</h3><p>${esc(d.text)}</p></li>`).join('\n')}
            </ol>

            <p class="b-tags mono">${p.stack.map((s) => `<span>${esc(s)}</span>`).join('')}</p>
            ${
              p.links.length
                ? `<p class="b-links mono">${p.links.map((l) => `<a href="${esc(l.href)}" target="_blank" rel="noreferrer">${esc(l.label)} ↗</a>`).join('')}</p>`
                : ''
            }
          </div>
        </div>
      </article>`;

const sceneAbout = () => `
      <article class="b-scene" id="s-about" data-title="关于我" hidden>
        <div class="b-scene-bar">
          <p class="mono">ABOUT · 关于我</p>
          <button class="b-close" type="button" data-close>关闭 <span class="mono">ESC</span></button>
        </div>
        <div class="b-scene-body b-scene-body-flat">
          <div class="b-scene-text b-wide">
            <p class="b-statement">${esc(about.lead)}</p>
            ${about.paragraphs.map((p) => `<p class="b-para">${esc(p)}</p>`).join('\n')}
            <ol class="b-decisions">
${about.principles.map((p) => `              <li><h3>${esc(p.title)}</h3><p>${esc(p.text)}</p></li>`).join('\n')}
            </ol>
            <p class="b-tags mono">${stack.map((g) => g.items.map((i) => `<span>${esc(i)}</span>`).join('')).join('')}</p>
            <ul class="b-timeline">
${experience.map((e) => `              <li><span class="mono">${esc(e.period)}</span><div><b>${esc(e.org)}</b><em>${esc(e.role)}</em><p>${esc(e.note)}</p></div></li>`).join('\n')}
            </ul>
          </div>
        </div>
      </article>`;

const sceneGithub = () => {
  if (!gh) return '';
  const c = gh.contributions || {};
  const range =
    c.from && c.to ? `${c.from.slice(0, 4)}.${c.from.slice(5, 7)} – ${c.to.slice(0, 4)}.${c.to.slice(5, 7)}` : '';
  const stamp = gh.fetchedAt ? gh.fetchedAt.slice(0, 10) : '';
  return `
      <article class="b-scene" id="s-github" data-title="开源" hidden>
        <div class="b-scene-bar">
          <p class="mono">OPEN SOURCE · 抓取于 ${stamp}</p>
          <button class="b-close" type="button" data-close>关闭 <span class="mono">ESC</span></button>
        </div>
        <div class="b-scene-body b-scene-body-flat">
          <div class="b-scene-text b-wide">
            <p class="b-statement">代码、提交、上游 review，都摊在这。</p>
            <p class="b-para">页面在构建时读公开数据，不在浏览器里请求 GitHub。</p>
            <ul class="b-gh-figures">
              <li><b>${c.total ?? 0}</b><span>次贡献</span></li>
              <li><b>${c.activeDays ?? 0}</b><span>天活跃</span></li>
              <li><b>${c.longestStreak ?? 0}</b><span>最长连续</span></li>
              <li><b>${(gh.profile && gh.profile.publicRepos) ?? (gh.repos || []).length}</b><span>个公开仓库</span></li>
            </ul>
            ${heatmap(c, range)}
            <ul class="b-repos">
${(gh.repos || [])
  .map(
    (r) => `              <li><a href="${esc(r.url)}" target="_blank" rel="noreferrer"><b>${esc(r.name)}</b><em class="mono">${esc(r.lang || '')}${r.stars ? ` ★ ${r.stars}` : ''}</em></a><p>${esc(r.desc || '')}</p></li>`,
  )
  .join('\n')}
            </ul>
            <ul class="b-activity">
${(gh.activity || [])
  .slice(0, 8)
  .map(
    (a) => `              <li><span class="mono">${esc(a.date || '')}</span><p>${esc(a.text)}</p><a class="mono" href="https://github.com/${esc(a.repo)}" target="_blank" rel="noreferrer">${esc(a.repo)} ↗</a></li>`,
  )
  .join('\n')}
            </ul>
          </div>
        </div>
      </article>`;
};

const sceneContact = () => `
      <article class="b-scene" id="s-contact" data-title="联系" hidden>
        <div class="b-scene-bar">
          <p class="mono">CONTACT · 联系</p>
          <button class="b-close" type="button" data-close>关闭 <span class="mono">ESC</span></button>
        </div>
        <div class="b-scene-body b-scene-body-flat">
          <div class="b-scene-text b-wide">
            <p class="b-statement">聊聊？</p>
            <p class="b-para">${esc(contact.note)}</p>
            <p class="b-mail"><a class="mono" href="mailto:${esc(contact.email)}">${esc(contact.email)}</a></p>
            <div class="cta">
              <button class="btn btn-solid" type="button" data-copy="${esc(contact.email)}">复制邮箱</button>
              ${
                profile.resume
                  ? `<a class="btn" href="${esc(profile.resume)}" download="${esc(profile.name)}-简历.pdf">简历 PDF</a>`
                  : ''
              }
            </div>
            <p class="b-tags mono">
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
      </article>`;

/* --------------------------------------------------------------- 首页 ---- */

const posterTile = (p, i, cls) => {
  const m = p.metrics?.[0];
  return `      <button class="b-tile b-poster ${cls}" type="button" data-open="work:${esc(p.id)}" aria-label="打开项目：${esc(p.indexTitle || p.title)}">
        <i class="b-brackets" aria-hidden="true"></i>
        ${posterSVG(p.diagram)}
        <span class="b-ghost" aria-hidden="true">${String(i + 1).padStart(2, '0')}</span>
        <span class="b-poster-head">
          <span class="b-no mono">${num(i + 1)}</span>
          <span class="b-poster-name">${esc(p.indexTitle || p.title)}</span>
        </span>
        <span class="b-poster-tags mono">${esc((p.tags || []).join(' · '))}</span>
        ${m ? `<span class="b-poster-fig"><b>${esc(m[0])}</b><em class="mono">${esc(m[1])}</em></span>` : ''}
        <span class="b-open mono">打开 ↗</span>
      </button>`;
};

const cardTile = () => `      <button class="b-tile b-card" type="button" data-open="about" aria-label="关于段利烨">
        <i class="b-brackets" aria-hidden="true"></i>
        <span class="b-card-top mono">名片 / CARD</span>
        <span class="b-card-name">${esc(profile.name)}</span>
        <span class="b-card-role">${esc(profile.role.replace(/ · /g, ' / '))}</span>
        <span class="b-card-line"><i></i>${esc(profile.status.replace(/ · /g, ' · '))} · ${esc(profile.location)}</span>
        <dl class="b-card-kv">
${(profile.facts || []).map(([k, v]) => `          <div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('\n')}
        </dl>
        <span class="b-card-mail mono">${esc(profile.email)}</span>
        <span class="b-open mono">打开 ↗</span>
      </button>`;

const aboutTile = () => `      <button class="b-tile b-about" type="button" data-open="about" aria-label="关于我">
        <i class="b-brackets" aria-hidden="true"></i>
        <span class="b-card-top mono">关于 / ABOUT</span>
        <span class="b-about-line">先跑通最小链路，再谈优化。</span>
        <ol class="b-about-list">
${about.principles.map((p) => `          <li><b>${esc(p.title)}</b><span>${esc(p.text)}</span></li>`).join('\n')}
        </ol>
        <span class="b-open mono">打开 ↗</span>
      </button>`;

const ghTile = () => {
  if (!gh) return '';
  const c = gh.contributions || {};
  const range =
    c.from && c.to ? `${c.from.slice(0, 4)}.${c.from.slice(5, 7)} – ${c.to.slice(0, 4)}.${c.to.slice(5, 7)}` : '';
  return `      <button class="b-tile b-gh" type="button" data-open="github" aria-label="打开开源数据">
        <i class="b-brackets" aria-hidden="true"></i>
        <span class="b-card-top mono">开源 / GITHUB</span>
        ${heatmap(c, range)}
        <span class="b-gh-fig"><b>${c.total ?? 0}</b><em class="mono">次贡献 · ${c.activeDays ?? 0} 天</em></span>
        <span class="b-open mono">打开 ↗</span>
      </button>`;
};

const tickerWords = [...new Set(content.stack.flatMap((g) => g.items))].slice(0, 24);

const buildStamp = Date.now().toString(36);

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
  <link rel="stylesheet" href="./assets/styles.css?v=${buildStamp}" />
  <link rel="stylesheet" href="./assets/board.css?v=${buildStamp}" />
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
  <a class="skip" href="#scene-host">跳到内容</a>
  <canvas class="b-fx" aria-hidden="true"></canvas>
  <i class="b-spot" aria-hidden="true"></i>

  <div class="b-app">
    <header class="b-top">
      <a class="b-brand" href="#/">
        ${esc(profile.name)}
        <span class="mono">${esc(profile.nameEn)}</span>
      </a>
      <p class="b-status mono"><i></i>${esc(profile.status)} · ${esc(profile.location)}</p>
      <div class="b-top-tools">
        <a class="b-gh-link mono" href="${esc(profile.github)}" target="_blank" rel="noreferrer">GitHub ↗</a>
        <button class="b-tool" id="theme-toggle" type="button" aria-pressed="false" aria-label="切换深浅色">夜</button>
      </div>
    </header>

    <main class="b-main" id="main">
      <div class="b-lede">
        <p class="b-kicker mono">2027 届 · 信息安全 · 安徽理工大学</p>
        <h1>把不确定的 Agent，<br />做成<em>可交付</em>的产品。</h1>
        <ul class="b-facts mono">
${profile.stats.map(([v, l]) => `          <li><b>${esc(v)}</b>${esc(l)}</li>`).join('\n')}
        </ul>
      </div>

      <div class="b-board">
${cardTile()}
${posterTile(work[0], 0, 'b-p1')}
${aboutTile()}
${posterTile(work[1], 1, 'b-p2')}
${posterTile(work[2], 2, 'b-p3')}
${posterTile(work[3], 3, 'b-p4')}
${ghTile()}
      </div>

      <div class="b-ticker" aria-hidden="true">
        <div class="b-ticker-track">
${tickerWords.map((w) => `          <span>${esc(w)}</span>`).join('\n')}
${tickerWords.map((w) => `          <span>${esc(w)}</span>`).join('\n')}
        </div>
      </div>
    </main>

    <footer class="b-foot">
      <p class="b-foot-mail"><a class="mono" href="mailto:${esc(contact.email)}">${esc(contact.email)}</a></p>
      <div class="cta">
        <button class="btn btn-solid" type="button" data-copy="${esc(contact.email)}">复制邮箱</button>
        ${
          profile.resume
            ? `<a class="btn" href="${esc(profile.resume)}" download="${esc(profile.name)}-简历.pdf">简历 PDF</a>`
            : ''
        }
        <button class="btn" type="button" data-open="contact">联系我</button>
      </div>
      <p class="b-foot-note mono">© <span id="year">2026</span> ${esc(profile.name)} · 手写 HTML / CSS · 无框架 · 无追踪</p>
    </footer>
  </div>

  <div class="b-scene-host" id="scene-host" hidden>
${work.map(sceneWork).join('\n')}
${sceneAbout()}
${sceneGithub()}
${sceneContact()}
  </div>

  <div class="toast" id="toast" role="status" aria-live="polite"></div>

  <script src="./assets/vendor/gsap.min.js?v=${buildStamp}" defer></script>
  <script src="./assets/vendor/ScrollTrigger.min.js?v=${buildStamp}" defer></script>
  <script src="./assets/fx.js?v=${buildStamp}" defer></script>
  <script src="./assets/main.js?v=${buildStamp}" defer></script>
</body>
</html>
`;

writeFileSync(new URL('./index.html', import.meta.url), html);
console.log(`✓ index.html 已生成（${work.length} 个项目 · ${stack.length} 组技术栈）`);
