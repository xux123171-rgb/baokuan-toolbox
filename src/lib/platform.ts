// ===== 口播时长估算 + 平台适配检查 =====
// 纯函数、零依赖。语速与字数区间为创作经验常量，可按需调整。

export interface DurationEstimate {
  chars: number        // 有效字数（中文 1 字，英文/数字按 0.5 字折算）
  seconds: number      // 口播时长（秒）
  mmss: string         // 分:秒 展示
}

export interface PlatformFit {
  platform: string     // 平台名
  icon: string
  status: 'fit' | 'warn' | 'over'
  statusLabel: string  // 适配 / 需调整 / 超限
  advice: string       // 具体建议
}

/** 中文口播参考语速：约 4.2 字/秒（250 字/分钟，短视频常用偏快档） */
const CHARS_PER_SECOND = 4.2
/** 句末标点按停顿计：每个 0.3 秒 */
const PAUSE_PER_SENTENCE = 0.3

/** 统计有效字数：中文/全角算 1，英文与数字算 0.5 */
export function countChars(text: string): number {
  let n = 0
  for (const ch of text) {
    if (/[\u4e00-\u9fff\u3000-\u303f\uff00-\uffef]/.test(ch)) n += 1
    else if (/\S/.test(ch)) n += 0.5
  }
  return Math.round(n)
}

/**
 * 口播时长估算：字数 ÷ 语速 + 句末停顿修正。
 * 30 秒的口播稿按此估约 125 字，与实际录制偏差通常在 ±10% 内。
 */
export function estimateDuration(text: string): DurationEstimate {
  const chars = countChars(text)
  // 句末标点/换行只按停顿计，不计入口播字数
  const pauses = (text.match(/[。！？.!?；;\n]/g) || []).length
  const speaking = Math.max(chars - pauses, 0)
  const seconds = Math.round(speaking / CHARS_PER_SECOND + pauses * PAUSE_PER_SENTENCE)
  const mm = Math.floor(seconds / 60)
  const ss = seconds % 60
  return { chars, seconds, mmss: `${mm}:${String(ss).padStart(2, '0')}` }
}

/** 顺手把秒数格式化为 mm:ss（供外部复用） */
export function secondsToMmss(seconds: number): string {
  const mm = Math.floor(seconds / 60)
  const ss = Math.round(seconds % 60)
  return `${mm}:${String(ss).padStart(2, '0')}`
}

interface PlatformRule {
  platform: string
  icon: string
  /** 舒适字数区间 */
  min: number
  max: number
  /** 硬上限（超过即 over） */
  hardMax: number
  /** 硬下限（低于即 over，太短撑不起该平台的内容形态） */
  hardMin: number
  advice: string
}

const RULES: PlatformRule[] = [
  { platform: '抖音 · 口播', icon: '🎬', min: 110, max: 280, hardMax: 450, hardMin: 60, advice: '60 秒内说完一个完整钩子+干货+CTA，开头 3 秒别铺垫' },
  { platform: '小红书 · 笔记', icon: '📕', min: 200, max: 800, hardMax: 1000, hardMin: 80, advice: '正文 300–800 字最稳，首行当标题写，结尾带 3–6 个话题标签' },
  { platform: '公众号 · 推文', icon: '💬', min: 600, max: 2500, hardMax: 4000, hardMin: 300, advice: '开头 100 字内抛出问题，多用小标题分段，金句单独成段' },
  { platform: 'B站 · 口播', icon: '📺', min: 300, max: 1500, hardMax: 2500, hardMin: 150, advice: '中长视频可讲透，注意每 30 秒安排一个信息点拉住观众' },
]

/**
 * 平台适配检查：按字数给出各平台的 fit/warn/over 与建议。
 * fit=在舒适区间；warn=接近边界但在硬限内；over=超出硬限或低于下限。
 */
export function platformFit(text: string): PlatformFit[] {
  const chars = countChars(text)
  return RULES.map((r) => {
    let status: PlatformFit['status']
    let statusLabel: string
    if (chars > r.hardMax) { status = 'over'; statusLabel = '超限' }
    else if (chars < r.hardMin) { status = 'over'; statusLabel = '太短' }
    else if (chars >= r.min && chars <= r.max) { status = 'fit'; statusLabel = '适配' }
    else { status = 'warn'; statusLabel = '需调整' }
    return { platform: r.platform, icon: r.icon, status, statusLabel, advice: r.advice }
  })
}

/** 平台适配状态的展示色（CSS class 后缀） */
export function platformStatusClass(status: PlatformFit['status']): string {
  return { fit: 'ok', warn: 'warn', over: 'bad' }[status]
}
