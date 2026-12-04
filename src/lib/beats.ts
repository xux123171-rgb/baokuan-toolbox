// ===== 脚本节拍器 =====
// 把一段口播文案按句子切成「节拍」，自动标注时间轴与结构角色，
// 生成可执行的分镜节奏表。纯函数、零依赖、离线可用。

export interface Beat {
  index: number
  startSec: number      // 本节拍起始时间（秒）
  endSec: number
  time: string          // 0:00-0:04 展示格式
  text: string
  role: string          // 角色标签：钩子/铺垫/干货/转折/互动/收尾CTA
  note: string          // 执行建议
}

/** 中文口播参考语速：约 4.2 字/秒；句末标点停顿 0.3 秒（与 platform.ts 口径一致） */
const CHARS_PER_SECOND = 4.2
const PAUSE = 0.3

/** 句末切分：句号/问号/叹号/分号/换行（省略号合并到句内） */
function splitSentences(text: string): string[] {
  return text
    .split(/(?<=[。！？；!?;\n])/g)
    .map((s) => s.replace(/\s+/g, ' ').trim())
    .filter((s) => s.length > 0)
}

const CTA_WORDS = /关注|点赞|评论|收藏|转发|私信|主页|评论区|三连|扣[个一]|告诉我/
const STORY_WORDS = /后来|直到|结果|本来|原本|没想到|万万没想到|谁知道|那一天|那天|当时/
const NUMBER_WORDS = /\d|[一二两三四五六七八九十百千万零]/
const QUESTION_WORDS = /？|吗|呢|为什么|怎么|凭什么|是不是|有没有|你敢|凭什么/

/** 判断一句话的结构角色 */
export function classifyBeat(text: string, isFirst: boolean, isLast: boolean): { role: string; note: string } {
  if (isFirst) return { role: '钩子', note: '前 3 秒决定完播率：结论/冲突前置，别铺垫自我介绍' }
  if (isLast) {
    if (CTA_WORDS.test(text)) return { role: '收尾 CTA', note: '行动指令要具体（让用户做一件明确的事），别堆三个以上动作' }
    return { role: '收尾', note: '结尾缺行动指令：补一句「想看的评论区扣 1」之类的明确 CTA' }
  }
  if (CTA_WORDS.test(text)) return { role: '互动', note: '中段互动别打断干货节奏，放在一个信息点讲完之后' }
  if (STORY_WORDS.test(text)) return { role: '转折/故事', note: '故事是留人利器：这里可以配画面变化或音效切换' }
  if (QUESTION_WORDS.test(text)) return { role: '提问', note: '提问后停半秒，给观众默答的时间，代入感更强' }
  if (NUMBER_WORDS.test(text)) return { role: '干货点', note: '数字信息建议上屏幕文字，强化记忆点' }
  return { role: '铺垫', note: '铺垫别超过两句，太长会掉完播' }
}

function secToTime(sec: number): string {
  const mm = Math.floor(sec / 60)
  const ss = Math.round(sec % 60)
  return `${mm}:${String(ss).padStart(2, '0')}`
}

/** 有效口播字数：标点与空白不计入（与 platform.ts 口径一致） */
function speakingChars(text: string): number {
  let n = 0
  for (const ch of text) {
    if (/[。！？；!?;.，,、：:\s]/.test(ch)) continue
    if (/[\u4e00-\u9fff]/.test(ch)) n += 1
    else n += 0.5
  }
  return n
}

/**
 * 脚本节拍拆分：按句切分 → 估算每拍时间 → 标注结构角色。
 * 过短的相邻句（<6 个有效字）自动并入上一拍，避免节拍碎掉。
 */
export function splitBeats(text: string): Beat[] {
  const trimmed = text.trim()
  if (!trimmed) return []
  let sentences = splitSentences(trimmed)
  // 合并过短句
  const merged: string[] = []
  for (const s of sentences) {
    if (merged.length > 0 && speakingChars(s) < 6 && merged.length < sentences.length - 1) {
      merged[merged.length - 1] += s
    } else merged.push(s)
  }
  sentences = merged
  let cursor = 0
  return sentences.map((s, i) => {
    const dur = speakingChars(s) / CHARS_PER_SECOND + PAUSE
    const start = cursor
    cursor += dur
    const { role, note } = classifyBeat(s, i === 0, i === sentences.length - 1)
    return {
      index: i + 1,
      startSec: Math.round(start),
      endSec: Math.round(cursor),
      time: `${secToTime(start)}-${secToTime(cursor)}`,
      text: s,
      role,
      note,
    }
  })
}

/** 节拍表整体时长（秒） */
export function beatsTotal(beats: Beat[]): number {
  return beats.length ? beats[beats.length - 1].endSec : 0
}

/** 角色统计：{ 干货点: 3, 铺垫: 1, ... } */
export function roleSummary(beats: Beat[]): Record<string, number> {
  const out: Record<string, number> = {}
  for (const b of beats) out[b.role] = (out[b.role] || 0) + 1
  return out
}

/** 一句话节奏诊断：提醒节拍分布问题 */
export function beatsDiagnosis(beats: Beat[]): string {
  if (beats.length === 0) return '尚未输入文案'
  const summary = roleSummary(beats)
  const notes: string[] = []
  const total = beatsTotal(beats)
  if (total > 60) notes.push(`总时长约 ${total} 秒，超过抖音完播舒适区，考虑砍掉一拍铺垫或压缩干货`)
  if ((summary['铺垫'] || 0) > 1) notes.push('铺垫拍偏多，开头之后尽快进入第一个信息点')
  if (!summary['互动'] && !summary['收尾 CTA']) notes.push('全篇没有互动/CTA 拍，补一句评论区引导')
  const first = beats[0]
  if (first.endSec > 5) notes.push(`第一拍 ${first.endSec} 秒才讲完，钩子太长，拆成「结论半句 + 悬念半句」`)
  if (beats.length === 1) notes.push('只有一拍：太整了，按「钩子→干货→CTA」至少拆三拍')
  if (notes.length === 0) return '节奏健康：钩子短、干货密、结尾有行动指令，可以进棚录了'
  return notes.join('；')
}
