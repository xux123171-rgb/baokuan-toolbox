// 可解释评分引擎：6 维度 + 正则证据 + 改进建议
// 对标 instagram-agent-skill 的 hookscore.py，但做中文适配。
import type { HookFormula, ScoreDimension, ScoreResult, ScoreWeights } from '../types'
import hooksData from '../data/hooks.json'

const hooks = hooksData as HookFormula[]

/** 6 个评分维度的默认权重（总和为 1） */
export const DEFAULT_WEIGHTS: ScoreWeights = {
  specificity: 0.22,
  contrast: 0.18,
  emotion: 0.16,
  curiosity: 0.2,
  value: 0.16,
  cta: 0.08,
}

/** 维度展示名，供设置页共用 */
export const DIMENSION_LABELS: Record<string, string> = {
  specificity: '具体性',
  contrast: '反差感',
  emotion: '情绪强度',
  curiosity: '悬念缺口',
  value: '价值明确',
  cta: '行动引导',
}

interface Rule {
  key: string
  label: string
  weight: number
  // 命中模式：正则 -> 加分 + 证据文案
  positives: Array<{ re: RegExp; bonus: number; evidence: string }>
  // 反模式：命中则扣分
  negatives: Array<{ re: RegExp; penalty: number; evidence: string }>
  tip: string
}

const NUM = /\d/
// 中文数字 + 量词（三千块、两万、三分钟、十万个…）
const CN_NUM = /[一二三四五六七八九十百千万两]\s*(块|元|万|个|天|周|月|年|分钟|秒|倍|成|步|招|条|次)(?!别|不|能|会|要)/
const RULES: Rule[] = [
  {
    key: 'specificity',
    label: '具体性',
    weight: 0.22,
    positives: [
      { re: /\d/, bonus: 22, evidence: '含具体数字，增强可信度' },
      { re: /\d+\s*(天|周|月|年|小时|分钟|秒|块|元|个|倍|%)/, bonus: 14, evidence: '数字带单位，量化到位' },
      { re: CN_NUM, bonus: 14, evidence: '中文数字带量词，量化到位' },
      { re: /[A-Za-z]{3,}/, bonus: 8, evidence: '含专有名词/英文术语' },
    ],
    negatives: [{ re: /很多|一些|不少|挺|比较|大概|几个|大家可以看看/, penalty: 12, evidence: '存在模糊量词' }],
    tip: '把"很多/一些"换成具体数字，例如"3 个方法""省下 3000 块"。',
  },
  {
    key: 'contrast',
    label: '反差感',
    weight: 0.18,
    positives: [
      { re: /别再|不要|千万别|错|误区|其实|真相|反而|竟然|没想到|原来|谁说/, bonus: 26, evidence: '有反常识/颠覆表达' },
      { re: /但是|却|然而|差别|为什么/, bonus: 12, evidence: '制造了对比张力' },
      { re: /踩过坑|后悔|警惕|注意了|避坑/, bonus: 14, evidence: '有警示性反差表达' },
    ],
    negatives: [],
    tip: '开头先否定一个大众误区，再给反转结论，例如"别再…真相是…"。',
  },
  {
    key: 'emotion',
    label: '情绪强度',
    weight: 0.16,
    positives: [
      { re: /惊|绝了|炸|太|超|狠|爽|扎心|破防|绝绝|Amazing|震惊/, bonus: 20, evidence: '使用了高唤醒情绪词' },
      { re: /[！!?？]{1,}/, bonus: 8, evidence: '有情绪标点强化语气' },
      { re: /你是不是|凭什么|为什么我/, bonus: 10, evidence: '激起共鸣或不满' },
    ],
    negatives: [],
    tip: '加入一个有画面感的情绪词，但别堆砌感叹号。',
  },
  {
    key: 'curiosity',
    label: '悬念缺口',
    weight: 0.2,
    positives: [
      { re: /直到|最后|没想到|竟然|原来|直到我|后来|结果/, bonus: 22, evidence: '留下信息缺口，激发好奇' },
      { re: /第[一二三四五六七八九十\d]+个|这件事|这一步|答案/, bonus: 14, evidence: '制造了"想知道答案"的钩子' },
      { re: /\？|\?/, bonus: 8, evidence: '用提问制造悬念' },
    ],
    negatives: [{ re: /.$/, penalty: 0, evidence: '' }],
    tip: '别把结论说尽，留一句"直到…我才明白"或"第 3 个最关键"。',
  },
  {
    key: 'value',
    label: '价值明确',
    weight: 0.16,
    positives: [
      { re: /学会|掌握|搞定|省下|省|赚|涨粉|变现|教程|方法|技巧|攻略|清单|免费|帮你/, bonus: 20, evidence: '承诺了明确收益' },
      { re: /你|我|我们/, bonus: 6, evidence: '与受众利益相关' },
    ],
    negatives: [{ re: /干货分享|值得一看|建议收藏(?![，。])/, penalty: 8, evidence: '价值表达空泛' }],
    tip: '说清楚用户能拿走什么：一个方法、一笔钱、一项技能。',
  },
  {
    key: 'cta',
    label: '行动引导',
    weight: 0.08,
    positives: [
      { re: /评论区|留言|点赞|关注|收藏|转发|试试|评论区见/, bonus: 24, evidence: '有明确互动指令' },
    ],
    negatives: [],
    tip: '结尾抛一个开放式问题，引导评论，例如"你觉得呢？评论区见"。',
  },
]

function grade(total: number): ScoreResult['grade'] {
  if (total >= 90) return 'S'
  if (total >= 80) return 'A'
  if (total >= 68) return 'B'
  if (total >= 55) return 'C'
  return 'D'
}

/** 匹配文案命中的钩子公式 */
export function matchHooks(text: string): HookFormula[] {
  const found: HookFormula[] = []
  for (const h of hooks) {
    try {
      if (new RegExp(h.match).test(text)) found.push(h)
    } catch { /* 忽略非法正则 */ }
  }
  return found.slice(0, 4)
}

/** 对一段文案做 6 维度可解释评分。weights 可选，传入则归一化后使用。 */
export function scoreText(input: string, weights?: ScoreWeights): ScoreResult {
  const text = input.trim()
  // 合并默认值与自定义权重，并归一化到总和 1
  const raw: ScoreWeights = { ...DEFAULT_WEIGHTS, ...(weights || {}) }
  const totalW = Object.values(raw).reduce((s, w) => s + (Number(w) > 0 ? Number(w) : 0), 0) || 1
  const normalized: ScoreWeights = Object.fromEntries(
    Object.entries(raw).map(([k, w]) => [k, (Number(w) > 0 ? Number(w) : 0) / totalW]),
  )

  const dimensions: ScoreDimension[] = RULES.map((rule) => {
    let score = 45 // 基准分
    const evidence: string[] = []
    for (const p of rule.positives) {
      if (p.re.test(text)) { score += p.bonus; evidence.push(p.evidence) }
    }
    for (const n of rule.negatives) {
      if (n.penalty && n.re.test(text)) { score -= n.penalty; evidence.push(n.evidence) }
    }
    score = Math.max(0, Math.min(100, score))
    return {
      key: rule.key,
      label: rule.label,
      score,
      weight: normalized[rule.key] ?? rule.weight,
      evidence: evidence.length ? evidence.slice(0, 3) : ['未检测到明显信号'],
      tip: rule.tip,
    }
  })

  const total = Math.round(dimensions.reduce((s, d) => s + d.score * d.weight, 0))
  const matched = matchHooks(text)
  const weakest = [...dimensions].sort((a, b) => a.score - b.score)[0]
  const strongest = [...dimensions].sort((a, b) => b.score - a.score)[0]

  let summary = `综合评级 ${grade(total)}。`
  if (matched.length) {
    summary += `命中 ${matched.length} 个爆款公式（${matched.map((h) => h.name).join('、')}）。`
  } else {
    summary += '未命中已知爆款公式，建议套用一个经过验证的钩子结构。'
  }
  summary += `最强项「${strongest.label}」，最弱项「${weakest.label}」——优先优化它。`

  return { total, grade: grade(total), dimensions, matched_hooks: matched, summary }
}

/** 对拆解案例打分（用于案例库排序） */
export function scoreBreakdown(dimScore: number): number {
  return Math.max(0, Math.min(100, dimScore))
}

export { NUM }
