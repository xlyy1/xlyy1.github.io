// ============================================================================
// 作品集内容源文件 —— 只改这里，然后运行 `node build.mjs` 重新生成 index.html
// 所有字段都是纯文本，会自动做 HTML 转义，可以放心写 & < > 等字符。
// 带 `draft: true` 的项目会在页面上显示「示例内容」角标，改成 false 即消失。
// ============================================================================

export const content = {
  meta: {
    title: '你的名字 · 全栈 / AI Agent 开发',
    description:
      '全栈工程师，专注 AI Agent 与后端系统：把模型的不确定性做成可交付、可观测、可回滚的产品。',
    url: 'https://example.com',
    lang: 'zh-CN',
  },

  profile: {
    name: '你的名字',
    nameEn: 'YOUR NAME',
    role: '全栈工程师 · AI Agent / 后端',
    // 一句话定位：写给「谁」解决「什么问题」，不要写形容词堆砌
    tagline: '把 Agent 的不确定性，做成可交付的产品。',
    location: '上海 · 可远程',
    status: '开放全职机会',
    email: 'you@example.com',
    github: 'https://github.com/yourname',
    // 有 PDF 简历就填相对路径（如 './resume.pdf'），留空则首屏显示「关于我」
    resume: '',
    // 首屏三行速览
    facts: [
      ['方向', 'Agent 运行时 / 全栈 / 后端'],
      ['在做', 'Agent 编排层与离线评测集'],
      ['状态', '开放全职机会 · 随时到岗'],
    ],
    stats: [
      ['3', '个精选项目'],
      ['2', '个开源仓库'],
      ['3 年', '工程经验'],
    ],
  },

  about: {
    lead:
      '我关心的问题很具体：当模型输出不稳定时，系统怎么还能稳定地交付给用户。过去几年我在做这件事——把 LLM 能力拆成可测试的组件，用工程手段兜住它的不确定性。',
    paragraphs: [
      '写后端出身，后来把前端、部署和模型侧都补齐了，所以大多数项目是我一个人从 schema 设计做到上线监控。习惯先写清楚「怎么算成功」，再动手。',
      '最近在补的两块：Agent 的可观测性（每一步的输入、输出、耗时、成本都能回放），以及把评测集当成和代码一样的资产来维护。',
    ],
    principles: [
      {
        title: '先定验收标准',
        text: '动手前写清楚成功指标和失败兜底。没有指标的「优化」不叫优化。',
      },
      {
        title: '把不确定性关进笼子',
        text: '模型负责生成，代码负责约束：结构化输出、重试、降级、人工兜底，逐层收口。',
      },
      {
        title: '能回放，才能改进',
        text: '每次调用留存输入、上下文、耗时与成本，出问题能复现，改完能对比。',
      },
    ],
  },

  // --------------------------------------------------------------------------
  // 精选项目：建议 3–4 个，每个都按「问题 → 决策 → 结果」写，弱化功能罗列
  // --------------------------------------------------------------------------
  work: [
    {
      id: 'agent-runtime',
      no: '01',
      draft: true,
      title: '把 6 个业务 Agent 收进一个可观测的运行时',
      summary:
        '此前每个 Agent 各自拼 prompt、各自重试，出问题只能翻日志。我抽出一层编排运行时：统一工具调用、状态机、重试与回放。',
      period: '2025.03 — 2025.09',
      role: '独立设计 + 实现（后端 / Agent 运行时）',
      tags: ['TypeScript', 'Postgres', 'LLM', '可观测性'],
      metrics: [
        ['6 → 1', '套编排实现'],
        ['P95', '单轮 3.2s'],
        ['100%', '步骤可回放'],
      ],
      context:
        '业务侧陆续接了 6 个 Agent（客服分流、工单摘要、SQL 助手等），每个都是一份复制粘贴的循环：调模型、解析 JSON、调工具、失败重试。同一类 bug 要修 6 遍，线上出问题只能靠散落的 console.log 拼时间线。',
      roleText:
        '从协议设计到落地全是我：状态机、工具注册表、持久化 schema、回放 UI 的数据接口，以及迁移 6 个存量 Agent 的改造。',
      decisions: [
        {
          title: '把「一步」定义成可持久化的事件',
          text: '每次模型调用、工具调用、人工介入都落一条事件（输入、输出、耗时、token 成本、是否重试）。Agent 变成事件序列的回放，而不是一段跑完就消失的控制流。',
        },
        {
          title: '工具注册表 + 显式 schema',
          text: '工具不再是自由函数，而是带 JSON Schema 的注册项，由运行时做参数校验和权限检查。模型幻觉出的参数在进业务代码前就被拦下。',
        },
        {
          title: '失败分级，而不是统一重试',
          text: '区分「模型格式错」（重试 + 纠正提示）、「工具暂时失败」（退避重试）、「业务拒绝」（直接结束并交人工）。三类失败混在一起重试，是之前成本失控的主因。',
        },
      ],
      results: [
        { value: '6 → 1', label: '编排实现收敛', note: '同一类修复只改一处' },
        { value: '-38%', label: '单次任务 token 成本', note: '去掉重复上下文注入' },
        { value: 'P95 3.2s', label: '单轮响应', note: '工具并行化后' },
      ],
      stack: ['TypeScript', 'Node.js', 'Postgres', 'Redis', 'OpenTelemetry'],
      links: [
        { label: '代码仓库', href: 'https://github.com/yourname/agent-runtime', type: 'code' },
        { label: '架构说明', href: '#', type: 'doc' },
      ],
    },
    {
      id: 'rag-eval',
      no: '02',
      draft: true,
      title: 'RAG 从「凭感觉调」到「可评测的检索链路」',
      summary:
        '检索效果一直靠人肉试问句。我先做了一套 200 条的评测集和打分脚本，再据此重构切分与重排，把「感觉变好了」变成可对比的数字。',
      period: '2025.01 — 2025.05',
      role: '独立实现（检索 / 评测 / 服务化）',
      tags: ['Python', 'RAG', '向量检索', '评测'],
      metrics: [
        ['+21pt', 'Recall@5'],
        ['200', '条评测样本'],
        ['< 400ms', '检索 P95'],
      ],
      context:
        '知识库问答的答案质量波动很大，但没人说得清是哪一步的问题：切分、embedding、还是重排。每次调整都靠抽几个问题试试，改完不知道是变好还是变坏。',
      roleText: '评测集设计、召回与重排实现、离线评测流水线、在线服务接口。',
      decisions: [
        {
          title: '先造尺子，再改系统',
          text: '从真实工单里抽 200 个问题，人工标注「哪几个 chunk 是对的」，形成 Recall@k / MRR 的固定基准。没有这把尺子，后面所有优化都是猜。',
        },
        {
          title: '按文档结构切分，而不是定长切分',
          text: 'Markdown 标题层级 + 表格边界作为切分点，chunk 带父级标题路径。定长切分把表格切碎，是之前召回差的主因之一。',
        },
        {
          title: '召回宽、重排窄',
          text: '向量召回 top-50 交给 cross-encoder 重排取 top-5。召回阶段宁滥勿缺，精度交给重排，两段各自可单独评测。',
        },
      ],
      results: [
        { value: '+21pt', label: 'Recall@5', note: '相对基线' },
        { value: '< 400ms', label: '检索 P95', note: '含重排' },
        { value: '0 回归', label: '上线对比', note: '200 条评测集全量跑' },
      ],
      stack: ['Python', 'FastAPI', 'pgvector', 'sentence-transformers'],
      links: [{ label: '代码仓库', href: 'https://github.com/yourname/rag-eval', type: 'code' }],
    },
    {
      id: 'realtime-board',
      no: '03',
      draft: true,
      title: '多人实时白板：CRDT 冲突合并的完整落地',
      summary:
        '要做一块多人同时画的白板，难点不在画布，而在离线编辑后重新连上时怎么合并。用 CRDT 做无冲突合并，服务端只做广播和持久化。',
      period: '2024.08 — 2024.12',
      role: '全栈（前端画布 / 同步协议 / 服务端）',
      tags: ['React', 'WebSocket', 'CRDT', 'Canvas'],
      metrics: [
        ['< 80ms', '同步延迟'],
        ['离线可用', '断网继续编辑'],
        ['1.2k', '并发房间'],
      ],
      context:
        '最初用「操作锁 + 服务端串行」的方案，两人同时编辑就会互相覆盖，弱网下体验更差。产品要求断网也能画、恢复后自动合并。',
      roleText: '同步协议选型与实现、画布渲染、服务端房间管理与持久化。',
      decisions: [
        {
          title: '选 CRDT 而不是 OT',
          text: 'OT 需要中心服务器串行变换，离线场景下复杂度陡增；CRDT 的合并是交换律的，客户端可以先本地应用，联网后任意顺序合并。代价是元数据变大，用压缩和定期快照抵消。',
        },
        {
          title: '服务端不管语义，只做日志',
          text: '服务端不解析图形语义，只按房间存操作日志并广播，天然可水平扩展；新加入的客户端拉快照 + 增量日志即可。',
        },
        {
          title: '画布分层渲染',
          text: '静态层（已提交图形）做离屏缓存，动态层只重绘正在拖拽的对象，避免每次操作全量重绘。',
        },
      ],
      results: [
        { value: '< 80ms', label: '同步延迟', note: '同城 P95' },
        { value: '1.2k', label: '并发房间', note: '单机压测' },
        { value: '0', label: '合并冲突丢数据', note: '随机操作回放 1 万次' },
      ],
      stack: ['React', 'TypeScript', 'Yjs', 'WebSocket', 'Redis'],
      links: [{ label: '在线演示', href: '#', type: 'demo' }],
    },
  ],

  stack: [
    { group: '语言', items: ['TypeScript', 'Python', 'Go', 'SQL'] },
    { group: '后端', items: ['Node.js', 'FastAPI', 'Postgres', 'Redis', '消息队列'] },
    { group: 'AI / Agent', items: ['LLM 编排', 'RAG', '结构化输出', '评测集', '可观测性'] },
    { group: '前端', items: ['React', 'Vite', 'CSS 架构', 'Canvas / WebGL'] },
    { group: '基础设施', items: ['Docker', 'CI/CD', 'Linux', '监控告警'] },
  ],

  experience: [
    {
      period: '2023 — 至今',
      org: '某科技公司',
      role: '全栈工程师',
      note: '负责 AI 应用从 0 到 1：Agent 运行时、知识库问答、上线后的成本与质量监控。',
    },
    {
      period: '2021 — 2023',
      org: '某互联网公司',
      role: '后端工程师',
      note: '订单与履约链路，峰值 QPS 级别的稳定性改造与容量治理。',
    },
    {
      period: '2017 — 2021',
      org: '某大学',
      role: '计算机科学 · 本科',
      note: '毕业设计：分布式任务调度。',
    },
  ],

  contact: {
    email: 'you@example.com',
    note: '邮件通常 24 小时内回复。也欢迎直接看代码。',
    links: [
      { label: 'GitHub', href: 'https://github.com/yourname' },
      { label: '简历 PDF', href: './resume.pdf' },
      { label: 'Email', href: 'mailto:you@example.com' },
    ],
  },
};
