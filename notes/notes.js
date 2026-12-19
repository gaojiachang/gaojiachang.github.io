// 新增笔记时，把 AI 生成的 HTML 文件放进 notes/ 目录，然后在这里加一项。
// - createdAt：创建时间，用作 /notes/ 列表的「时间」排序依据（支持 "YYYY-MM-DD" 或 "YYYY-MM-DD HH:mm"）。
// - title：纯文本标题（用于站内搜索匹配）。
// - titleHtml（可选）：带行内样式的标题（如 <strong>加粗加黑</strong>、<em>斜体</em>、<code>代码</code>），用于列表页展示。
// - pvKey（可选）：自定义 PV 计数 key，默认自动取 file 文件名（去掉 .html）。
// - 如需切换为自建 Cloudflare Worker + KV 计数服务，在此文件前/内设置：
//   window.PV_CONFIG = { provider: "custom", baseUrl: "https://your-worker.workers.dev" };
window.NOTES = [
  {
    title: "GR 里的语义 ID 到底怎么量化？",
    titleHtml: "GR 里的<strong>语义 ID</strong> 到底怎么量化？",
    file: "sid-quantization.html",
    createdAt: "2026-12-20 01:30",
    keywords: "GR 生成式推荐 语义 ID Semantic ID SID 量化 离散化 RQ-VAE 残差量化 对比量化 正交旋转 RQ-KMeans OPQ MPQ FSQ 稀疏稠密 TIGER CoST DOS GRID RPG REG4Rec RecGPT COBRA",
  },
  {
    title: "OneModel统一召粗精",
    titleHtml: "<strong>OneModel</strong>统一召粗精",
    file: "onemodel-cascade.html",
    createdAt: "2026-12-15 20:30",
    keywords: "OneModel 统一召粗精 召回 粗排 精排 级联漏斗 OneRec UniGRF Sona OneTrans-V2 UniPinRec OmniPreRank 生成式推荐 SID DCGR MAM KV Cache 复用 搜广推",
  },
  {
    title: "当推荐开始 Reasoning：从 CoT 到隐式推理",
    titleHtml: "当推荐开始 <strong>Reasoning</strong>：从 CoT 到隐式推理",
    file: "recsys-reasoning.html",
    createdAt: "2026-12-10 17:52",
    keywords: "Reasoning 推理 CoT 思维链 隐式推理 Latent Reasoning 推荐系统 GRPO RL Rec-SAVER REG4Rec OneRec-Think Think-Ahead RecZero RecOne ReaRec LatentR3 LARES 生成式推荐 序列推荐",
  },
  {
    title: "搜广推 × RSI：Agent驱动推荐系统自进化",
    titleHtml: "搜广推 × <strong>RSI</strong>：Agent驱动推荐系统自进化",
    file: "recsys-rsi.html",
    createdAt: "2026-12-08 19:14",
    keywords: "RSI 自进化 Self-Evolving Agent 搜广推 推荐系统 SERS RecEvolve A-MLE NOVA EvoRec AgentX Astar ReFuGe Case-Driven Search SR-Agent Harness SGPO AutoML",
  },
  {
    title: "Transformer统一建模超长序列和特征交互",
    titleHtml: "Transformer统一建模<strong>超长序列</strong>和<strong>特征交互</strong>",
    file: "unified-modeling.html",
    createdAt: "2026-12-08 01:48",
    keywords: "OneTrans HyFormer EST MixFormer TokenFormer TokenFormer V2 CTR 推荐系统 统一建模 超长序列 特征交互 Scaling Law",
  },
];
