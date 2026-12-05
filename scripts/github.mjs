// 抓取 GitHub 公开数据，写入 data/github.json，供 build.mjs 静态渲染。
// 用法：node scripts/github.mjs [用户名]
// 只读公开接口；不需要 token。抓不到贡献图时仍会写出仓库与活动数据。

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const login = process.argv[2] || 'xlyy1';
const HEADERS = { 'User-Agent': 'portfolio-build', Accept: 'application/vnd.github+json' };
const OUT = new URL('../data/github.json', import.meta.url);

// 抓取失败（本机网络、GitHub 限流）时沿用上一次的数据，避免把页面写成 0。
let prev = null;
try {
  prev = JSON.parse(readFileSync(OUT, 'utf8'));
} catch {
  prev = null;
}

const getJSON = async (url) => {
  const res = await fetch(url, { headers: HEADERS });
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  return res.json();
};

const getText = async (url) => {
  const res = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0' } });
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  return res.text();
};

/* ------------------------------------------------------------ 贡献日历 ---- */
// GitHub 的 /users/:name/contributions 返回服务端渲染的日历：
// <td data-date="2026-01-01" id="contribution-day-component-x-y" data-level="2">
// 计数在各格子的 <tool-tip for="...">3 contributions on January 1st.</tool-tip> 里。
const parseContributions = (html) => {
  const counts = new Map();
  for (const m of html.matchAll(/<tool-tip[^>]*\bfor="([^"]+)"[^>]*>([^<]*)<\/tool-tip>/g)) {
    const text = m[2].trim();
    const hit = text.match(/^(\d[\d,]*)\s+contributions?/);
    counts.set(m[1], hit ? Number(hit[1].replace(/,/g, '')) : 0);
  }

  const days = [];
  for (const m of html.matchAll(/<td\b[^>]*>/g)) {
    const tag = m[0];
    const date = tag.match(/data-date="([\d-]+)"/);
    if (!date) continue;
    const id = tag.match(/\bid="([^"]+)"/);
    const level = tag.match(/data-level="(\d)"/);
    days.push({
      date: date[1],
      level: level ? Number(level[1]) : 0,
      count: id ? counts.get(id[1]) || 0 : 0,
    });
  }

  days.sort((a, b) => (a.date < b.date ? -1 : 1));

  let streak = 0;
  let best = 0;
  for (let i = 0; i < days.length; i++) {
    const prev = days[i - 1];
    const contiguous =
      prev && (new Date(days[i].date) - new Date(prev.date)) / 86400000 === 1;
    streak = days[i].count > 0 ? (contiguous ? streak + 1 : 1) : 0;
    best = Math.max(best, streak);
  }

  return {
    days,
    total: days.reduce((sum, d) => sum + d.count, 0),
    activeDays: days.filter((d) => d.count > 0).length,
    longestStreak: best,
  };
};

/* ---------------------------------------------------------------- 活动 ---- */
const eventLabel = (e) => {
  const repo = e.repo.name;
  const p = e.payload || {};
  switch (e.type) {
    case 'PushEvent':
      return { kind: 'push', text: `推送 ${p.commits?.length || 1} 个提交`, repo };
    case 'PullRequestEvent': {
      const n = p.pull_request?.number;
      const map = { opened: '提交 PR', closed: p.pull_request?.merged ? '合并 PR' : '关闭 PR', reopened: '重开 PR' };
      return { kind: 'pr', text: `${map[p.action] || '更新 PR'} #${n}`, repo };
    }
    case 'PullRequestReviewEvent':
      return { kind: 'review', text: `审阅 PR #${p.pull_request?.number}`, repo };
    case 'IssuesEvent':
      return { kind: 'issue', text: `${p.action === 'closed' ? '关闭' : '新建'} issue #${p.issue?.number}`, repo };
    default:
      return null;
  }
};

/* ------------------------------------------------------------------ 主流程 ---- */
const round = (iso) => (iso ? iso.slice(0, 10) : '');

const [user, repos, events] = await Promise.all([
  getJSON(`https://api.github.com/users/${login}`).catch((err) => {
    if (prev?.profile) return { public_repos: prev.profile.publicRepos, followers: prev.profile.followers, created_at: prev.profile.createdAt };
    throw err;
  }),
  getJSON(`https://api.github.com/users/${login}/repos?per_page=100&sort=pushed`).catch((err) => {
    if (!prev?.repos) throw err;
    return prev.repos.map((r) => ({
      name: r.name,
      html_url: r.url,
      description: r.desc,
      language: r.lang,
      stargazers_count: r.stars,
      fork: false,
      pushed_at: r.pushed,
    }));
  }),
  getJSON(`https://api.github.com/users/${login}/events/public?per_page=50`).catch(() => []),
]);

const clean = (s) =>
  String(s || '')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[*_`#>]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

const own = repos
  .filter(
    (r) =>
      !r.fork &&
      r.name.toLowerCase() !== login.toLowerCase() &&
      r.name.toLowerCase() !== `${login.toLowerCase()}.github.io`,
  )
  .sort((a, b) => (a.pushed_at < b.pushed_at ? 1 : -1))
  .slice(0, 4)
  .map((r) => ({
    name: r.name,
    url: r.html_url,
    desc: clean(r.description).slice(0, 96),
    lang: r.language || '',
    stars: r.stargazers_count,
    pushed: round(r.pushed_at),
  }));

const seen = new Set();
const fresh = events
  .map((e) => {
    const label = eventLabel(e);
    return label ? { date: round(e.created_at), ...label } : null;
  })
  .filter((a) => {
    if (!a) return false;
    const key = `${a.repo}|${a.text}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  })
  .slice(0, 8);

const activity = fresh.length ? fresh : prev?.activity || [];

let cal = { days: [], total: 0, activeDays: 0, longestStreak: 0 };
try {
  cal = parseContributions(await getText(`https://github.com/users/${login}/contributions`));
  if (!cal.days.length) throw new Error('日历为空');
} catch (err) {
  console.warn('贡献日历抓取失败，沿用上次数据：', err.message);
  if (prev?.contributions?.days?.length) {
    const c = prev.contributions;
    cal = { days: c.days, total: c.total, activeDays: c.activeDays, longestStreak: c.longestStreak };
  }
}

const data = {
  fetchedAt: new Date().toISOString(),
  login,
  profile: {
    publicRepos: user.public_repos,
    followers: user.followers,
    createdAt: round(user.created_at),
  },
  contributions: {
    from: cal.days[0]?.date || '',
    to: cal.days.at(-1)?.date || '',
    total: cal.total,
    activeDays: cal.activeDays,
    longestStreak: cal.longestStreak,
    days: cal.days,
  },
  repos: own,
  activity,
};

mkdirSync(new URL('../data/', import.meta.url), { recursive: true });
writeFileSync(new URL('../data/github.json', import.meta.url), JSON.stringify(data, null, 2) + '\n', 'utf8');

console.log(
  `✓ data/github.json：${own.length} 个仓库、${activity.length} 条活动、${cal.total} 次贡献（${cal.activeDays} 天活跃）`,
);
