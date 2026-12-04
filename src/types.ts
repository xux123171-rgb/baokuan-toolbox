// ===== 核心数据契约 =====
// 设计原则：数据不是"给人看的清单"，而是"给机器跑的规则"。

/** 钩子公式：结构化、可匹配、可评分 */
export interface HookFormula {
  id: string
  category: string          // 分类：反常识/身份点名/结果先行...
  name: string              // 公式名
  template: string          // 可套用模板，{占位符}
  example: string           // 真实示例
  on_screen: string         // 屏幕文字建议
  best_for: string          // 适用场景
  trap: string              // 翻车点（个别名"anti-pattern"）
  match: string             // 正则字符串，用于自动识别文案是否命中该公式
  pattern_type: 'opening' | 'mid' | 'closing'  // 用在开头/中段/结尾
  score_base: number        // 基础质量分 0-100
  tags: string[]
}

/** 拆解案例：Viral DNA 结构，带时间轴 */
export interface Breakdown {
  id: string
  track: string             // 赛道
  title: string             // 案例标题
  hook: string              // 钩子描述
  structure: string         // 结构描述
  transcript_key: string    // 关键句
  comments: string[]        // 高赞评论洞察
  replicate_angles: string[]// 可复制角度
  todo: string[]            // 执行清单
  publish_json: { title: string; tags: string[]; platforms: string[] }
  // === 升级字段：Viral DNA ===
  dna?: ViralDNA
  score?: number
}

/** Viral DNA：一条爆款的可执行拆解（对标 ViralForge 的 Viral DNA） */
export interface ViralDNA {
  hook_point: { time: string; text: string; technique: string }  // 钩子点
  beats: Array<{ time: string; role: string; action: string }>   // 逐镜拆解
  keywords: string[]        // 关键词锚点
  emotion_curve: string     // 情绪曲线描述
  conversion: string        // 转化逻辑
  shootable: boolean        // 是否可直接执行
}

/** 赛道 */
export interface Track {
  id: string
  name: string
  fit: string
  level: string
  monetize: string
  hook_count?: number
  case_count?: number
}

/** 评分维度 */
export interface ScoreDimension {
  key: string
  label: string
  score: number
  weight: number
  evidence: string[]        // 可解释：为什么是这个分
  tip: string               // 改进建议
}

/** 完整评分结果 */
export interface ScoreResult {
  total: number             // 加权总分 0-100
  grade: 'S' | 'A' | 'B' | 'C' | 'D'
  dimensions: ScoreDimension[]
  matched_hooks: HookFormula[]  // 命中的钩子公式
  summary: string
}

/** 生成的报告 */
export interface Report {
  id: string
  createdAt: number
  input: string
  track: string
  score: ScoreResult
  breakdown: GeneratedBreakdown
  aiEnhanced: boolean
}

/** AI/规则引擎生成的拆解报告 */
export interface GeneratedBreakdown {
  hook: string
  structure: string[]
  keywords: string[]
  rewrite: string           // 改编脚本
  variants: string[]        // A/B 变体
  on_screen: string[]       // 屏幕文字
  reminder: string          // 提醒/翻车点
}

/** 评分权重：6 个维度的相对权重（会归一化到总和 1） */
export type ScoreWeights = Record<string, number>

/** 主题偏好：跟随系统 / 强制亮色 / 强制暗色 */
export type ThemePref = 'system' | 'light' | 'dark'

/** 设置 */
export interface Settings {
  aiBaseUrl: string
  aiApiKey: string
  aiModel: string
  useAI: boolean
  weights: ScoreWeights
  theme: ThemePref
}
