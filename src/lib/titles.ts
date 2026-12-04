// ===== 标题工坊 =====
// 12 条标题公式 × 槽位词典，本地生成标题候选并做平台长度体检。
// 标题 ≠ 钩子：钩子管开头 3 秒，标题管点击率（封面文字 / 笔记首行 / 推文标题）。

export interface TitleFormula {
  id: string
  name: string
  template: string
  best_for: string
}

export interface GeneratedTitle {
  text: string
  formula: TitleFormula
  /** 小红书标题硬上限 20 字；超出会被截断折叠 */
  tooLong: boolean
  len: number
}

export const TITLES: TitleFormula[] = [
  { id: 't01', name: '数字清单', template: '{N}个{主题}技巧，第{N2}个最少人知道', best_for: '干货合集类封面' },
  { id: 't02', name: '前后对比', template: '从{主题}小白到上手，我只用了{时间}', best_for: '成长记录类' },
  { id: 't03', name: '身份点名', template: '{主题}新手必看：这是我最想早点知道的{N2}件事', best_for: '科普避坑类' },
  { id: 't04', name: '反常识', template: '{主题}根本不用{常见做法}，方法对了才见效', best_for: '颠覆认知类' },
  { id: 't05', name: '提问式', template: '{主题}到底怎么入门？一条讲明白', best_for: '搜索流量类' },
  { id: 't06', name: '损失厌恶', template: '别再{错误行为}了，{主题}的正确打开方式在这', best_for: '纠错类' },
  { id: 't07', name: '结果前置', template: '靠这{N2}步，我把{主题}做成了', best_for: '结果展示类' },
  { id: 't08', name: '悬念留白', template: '关于{主题}，90% 的人都理解错了这一点', best_for: '观点类' },
  { id: 't09', name: '亲历自述', template: '我踩过的{主题}坑，你不用再踩一遍', best_for: '经验分享类' },
  { id: 't10', name: '时间承诺', template: '{时间}搞定{主题}，照着做就行', best_for: '教程类' },
  { id: 't11', name: '圈层黑话', template: '{主题}老手不会告诉你的{N2}个细节', best_for: '内幕揭秘类' },
  { id: 't12', name: '场景痛点', template: '一做{主题}就卡壳？先解决这一步', best_for: '问题诊断类' },
]

const POOL: Record<string, string[]> = {
  时间: ['30 天', '两周', '7 天', '一个月'],
  N: ['3', '5', '7'],
  N2: ['3', '5', '1'],
}

const SLOTS: Record<string, (t: string) => string> = {
  常见做法: (t) => `硬刷${t}教程`,
  错误行为: (t) => `瞎折腾${t}`,
}

function fill(template: string, topic: string, rand: () => number): string {
  return template.replace(/\{([^}]+)\}/g, (_m, slot: string) => {
    if (POOL[slot]) return POOL[slot][Math.floor(rand() * POOL[slot].length) % POOL[slot].length]
    const fn = SLOTS[slot]
    return fn ? fn(topic) : topic
  })
}

/** 生成全部 12 条标题候选（rand 可注入便于测试） */
export function generateTitles(topic: string, rand: () => number = Math.random): GeneratedTitle[] {
  const t = topic.trim()
  if (!t) return []
  return TITLES.map((formula) => {
    const text = fill(formula.template, t, rand)
    return { text, formula, len: text.length, tooLong: text.length > 20 }
  })
}
