# 作品集

一个零依赖、单页、可部署的工程师作品集。手写 HTML / CSS，没有框架、没有构建产物依赖、没有追踪脚本。

## 文件结构

```
content.mjs         ← 所有文案和项目数据（只改这个文件）
build.mjs           ← 生成 index.html
index.html          ← 构建产物，提交到仓库，直接部署
assets/styles.css   ← 样式（深色 / 浅色两套）
assets/main.js      ← 交互：主题、导航高亮、渐入、复制邮箱
serve.mjs           ← 本地预览
```

## 本地预览

```bash
node serve.mjs          # http://127.0.0.1:4173
```

改动 `content.mjs` 后重新生成：

```bash
node build.mjs
```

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

1. **背景与问题** — 当时真实发生了什么、为什么非做不可。写具体的痛，比如「同一类 bug 要修 6 遍」。
2. **关键设计** — 2–3 个真正做过取舍的决定，每个都写「为什么不选另一个方案」。这是面试官唯一会追问的部分。
3. **结果** — 数字。上线了没有、快了多少、省了多少、覆盖多少人。没有数字就写「未上线」「仅内部验证」，不要编。

`content.mjs` 里三个项目标了 `draft: true`，页面上会显示「示例内容」角标。换成你的真实项目后改成 `draft: false`。

改完检查一遍：

- [ ] 每个数字都有出处（监控截图、压测报告、commit、上线记录），面试时能对上
- [ ] 没有出现前公司敏感信息（客户名、内部指标、未公开架构）
- [ ] 所有链接点开是通的（仓库公开、演示可访问）
- [ ] 首屏一句话说清了「你是谁 + 解决什么问题」

## 打印成 PDF

浏览器 `Ctrl/Cmd + P`：

- 目标选「另存为 PDF」，边距「默认」，勾选「背景图形」可保留配色
- 站点会在打印时自动展开所有项目、切到浅色、隐藏导航
- 这份 PDF 可以直接当作品集附件，和简历一起投

## 换成自己的信息（清单）

- [ ] `profile.name` / `nameEn` / `role` / `tagline`
- [ ] `profile.email` / `github` / `location` / `status`
- [ ] `profile.stats` 三个数字
- [ ] `work` 三个项目：标题、一句话、背景、角色、3 条设计决策、结果数字、链接
- [ ] `stack`：只留你真能聊 20 分钟的技术
- [ ] `experience`：公司可写「某科技公司」，但时间线要真实
- [ ] 简历 PDF 放到 `resume.pdf`，并把 `profile.resume` 改成 `'./resume.pdf'`
- [ ] `meta.url` 换成上线后的真实地址
