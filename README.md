# 段利烨 · 作品集

一个零依赖、可交互的工程师作品集。首页是一张工作台画布：名片、四个项目海报、
关于、GitHub 贡献各占一块，点任意一块从原位置展开成全屏场景。手写 HTML / CSS，
没有框架、没有构建产物依赖、没有追踪脚本。

## 交互模型

| 位置 | 动作 | 结果 |
| --- | --- | --- |
| 画布上的任意一块 | 点击 / 回车 | 展开全屏场景，URL 变成 `#/work/<id>`、`#/about`、`#/github`、`#/contact` |
| 场景内结构图节点 | 点击 / 回车 / 空格 | 高亮该节点和相连连线，下方显示它在做什么 |
| 场景右上角「关闭」或 `Esc` | — | 回到画布，焦点回到刚才点的那一块 |

场景是预渲染在 `index.html` 里的（不是运行时拼的），所以直接访问 `#/work/sec-llm`
也能打开；`Esc` 关闭后用浏览器后退可以回上一层。

## 文件结构

```
content.mjs         ← 所有文案和项目数据（只改这个文件）
build.mjs           ← 读 content.mjs + data/github.json，生成 index.html 和 favicon
scripts/github.mjs  ← 抓 GitHub 公开数据（仓库 / 贡献日历 / 最近活动）→ data/github.json
data/github.json    ← 抓下来的数据，提交进仓库；页面构建时读它，不在浏览器请求 GitHub
scripts/fonts.mjs   ← 按页面实际用到的字，重新生成中文字体子集
assets/fonts/       ← 自托管字体子集（Noto Sans SC + Inter，合计约 226KB）
index.html          ← 构建产物，提交到仓库，直接部署
assets/board.css    ← 交互画布 + 全屏场景的样式（近黑底 + 暖橙；深色默认，浅色可切）
assets/styles.css   ← 基础样式与设计变量、结构图、热力图、打印
assets/main.js      ← 交互：场景路由、结构图点选、主题、复制邮箱
assets/resume.pdf   ← 简历 PDF
serve.mjs           ← 本地预览
```

## 本地预览

```bash
node serve.mjs          # http://127.0.0.1:4173
```

改完 `content.mjs` 重新生成页面：

```bash
node build.mjs
```

## 字体

标题、正文的中文来自自托管的 **Noto Sans SC** 子集，拉丁字符来自 **Inter** 子集，
都放在 `assets/fonts/`，页面用 `<link rel="preload">` 预加载。这样 Mac 和 Windows 看到的
是同一套字（不会出现"你的机器用微软雅黑、HR 的 Mac 用苹方"）。

子集只包含**页面实际用到的字**（约 680 个），所以总共只要 226KB。
**改了 `content.mjs` 里的文案后，要重新生成一次子集**，否则新增的字会回退到系统字体：

```bash
node build.mjs          # 先生成页面
node scripts/fonts.mjs  # 再按新页面里出现的字重新切字体
```

需要 Python + `pip install fonttools brotli`；源字体首次运行会自动下载到 `.tmp/fonts-src`。

## 更新 GitHub 数据

`开源` 这一块（贡献日历、仓库、最近活动）是构建时抓好的静态数据，浏览器里不会请求 GitHub：

```bash
node scripts/github.mjs      # 重新抓一遍，写入 data/github.json
node build.mjs               # 再生成页面
```

- 只用公开接口，不需要 token；贡献日历来自 `github.com/users/<用户名>/contributions` 的服务端渲染页面
- 想换用户名：`node scripts/github.mjs 别人`
- `data/github.json` 抓不到时，`build.mjs` 会自动跳过整块，站点照常构建
- 自动更新：仓库里已经带 `.github/workflows/github-data.yml`（每 6 小时跑上面两行命令并提交数据），也可以在 Actions 页面手动触发。下面是它的等价写法：

```yaml
# .github/workflows/github-data.yml
on:
  schedule: [{ cron: '0 3 * * 1' }]
  workflow_dispatch:
jobs:
  refresh:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: 20 }
      - run: node scripts/github.mjs
      - run: node build.mjs
      - run: |
          git config user.name github-actions
          git config user.email github-actions@github.com
          git add data/github.json index.html
          git diff --cached --quiet || git commit -m "chore: 更新 GitHub 数据"
          git push

## 设计

视觉是「海报 / 图版」结构：首屏一句主张 + 右侧项目索引 + 底部数字条，项目区按编号一张张展开。近黑底 + 单一暖橙（`#ff5a2a`），零圆角、零阴影、零渐变，分隔只用 1px 细线。

要改配色只动 `assets/styles.css` 顶部的变量：`--bg` `--fg` `--accent` 改完，浅色 / 深色 / 打印会一起跟着变。默认深色，点右上角「深 / 浅」切换，选择会记住。

排版只用系统字体（Inter / 苹方 / 微软雅黑），不加载外部字体，断网也是这个效果。

## 部署（任选一种，都是免费的）

| 方式 | 做法 | 适合 |
| --- | --- | --- |
| **GitHub Pages** | 推到仓库 → Settings → Pages → Source 选 `main` / `(root)` → 得到 `用户名.github.io/仓库名` | 有 GitHub 账号，最快 |
| **Vercel** | 导入仓库，Framework 选 `Other`，Build 留空，Output 填 `.` | 想绑自定义域名 |
| **Cloudflare Pages** | 同上，Build command 留空，输出目录 `/` | 国内访问相对稳 |

仓库根目录已经放了 `.nojekyll`，GitHub Pages 不会再用 Jekyll 处理，可以直接用。

自定义域名：在域名服务商加一条 CNAME 指向托管平台给的地址，再到平台绑定即可。

## 内容怎么写

一个项目的说服力来自三段，不是功能清单：

1. **背景与问题** — 当时真实发生了什么、为什么非做不可。写具体的痛。
2. **关键设计** — 2–4 个真正做过取舍的决定，每个都写「为什么不选另一个方案」。这是面试官唯一会追问的部分。
3. **结果** — 数字。上线了没有、快了多少、省了多少、覆盖多少人。没有数字就写「未上线」「仅内部验证」，不要编。

每个数字都要能对上出处（评测记录、压测报告、commit、上线记录），面试时能被追问到底。

改完检查一遍：

- [ ] 每个数字都有出处
- [ ] 没有出现前公司敏感信息（客户名、内部指标、未公开架构）
- [ ] 所有链接点开是通的（仓库公开、演示可访问）
- [ ] 首屏一句话说清了「你是谁 + 解决什么问题」

## 项目结构图（可交互）

每个项目展开后有一张结构图：点节点看说明，相关连线同时点亮。数据写在 `content.mjs` 的 `diagram` 里：

```js
diagram: {
  caption: '执行结构 · 点节点看说明',
  cols: 3, rows: 1,                       // 网格：决定画布多大
  nodes: [
    { id: 'task', col: 0, row: 0,
      label: '分析任务', sub: '检索 · 推理 · 验证',
      tag: '入口', detail: '输入是一个复合问题…' },
    { id: 'sup', col: 1, row: 0,
      label: 'Supervisor', sub: '单轮 ≤ 20 步',
      tag: '调度', detail: '看完整进度再决定下一步…' },
    { id: 'kb', col: 2, row: 0,
      label: '知识检索专家', sub: '混合召回 + 重排',
      tag: '专家', detail: 'BM25 与向量混合召回…' },
  ],
  edges: [
    ['task', 'sup'],                       // 相邻列：左→右自动走线
    ['sup', 'kb'],
    // { from: 'kb', to: 'sup', kind: 'loop' }  // loop：从底部绕回（可选）
  ],
}
```

- 节点按 `col/row` 排网格，同一个 `col` 上下叠、`row` 决定高度；连线自动走直角，同列自动竖着连。
- 不写 `diagram` 的项目就只有文字，不会渲染空图。
- 窄屏（≤900px）自动从图换成按钮列表，说明面板逻辑不变。
- 加项目时先画 4–8 个节点，超过 8 个图会挤，宁可拆成「流程」和「细节」两段。

## 打印成 PDF

浏览器 `Ctrl/Cmd + P`：

- 目标选「另存为 PDF」，边距「默认」，勾选「背景图形」可保留配色
- 站点会在打印时自动展开所有项目、切到浅色、隐藏导航
- 这份 PDF 可以直接当作品集附件，和简历一起投

## 维护清单

- [ ] `profile.*`：姓名、方向、一句话、邮箱、GitHub、城市、求职状态
- [ ] `profile.resume`：换成新的简历后，把文件覆盖到 `assets/resume.pdf` 即可
- [ ] `work`：新增项目时补 `id` / 标题 / `indexTitle`（首屏索引里的短名）/ 一句话 / 3 个指标 / 背景 / 角色 / 4 条设计决策 / 结果数字
- [ ] `stack`：只留真能聊 20 分钟的技术
- [ ] `experience`：时间线要真实
- [ ] `meta.url`：换成上线后的真实地址（现在是 `https://xlyy1.github.io/` 占位）
