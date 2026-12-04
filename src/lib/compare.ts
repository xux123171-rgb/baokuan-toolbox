// ===== A/B 对比引擎 =====
// 两段文案本地评分并逐维度对比，确定性纯函数，不依赖 AI。

import { scoreText } from './scoring'
import type { ScoreResult, ScoreWeights } from '../types'

export interface CompareDim {
  key: string
  label: string
  aScore: number
  bScore: number
  diff: number              // a - b，正数代表 A 高
  better: 'a' | 'b' | 'tie'
}

export interface CompareResult {
  a: ScoreResult
  b: ScoreResult
  winner: 'a' | 'b' | 'tie'
  delta: number             // 总分差（a - b），tie 时为 0
  dims: CompareDim[]
  advice: string            // 一句话结论
}

const TIE_BAND = 2 // 总分差 ≤2 视为平手，避免伪精度

/** 对比两段文案：本地引擎评分，逐维度找差距，给一句话结论 */
export function compareTexts(textA: string, textB: string, weights?: ScoreWeights): CompareResult {
  const a = scoreText(textA, weights)
  const b = scoreText(textB, weights)
  const dims: CompareDim[] = a.dimensions.map((da, i) => {
    const db = b.dimensions[i]
    const diff = da.score - db.score
    return {
      key: da.key,
      label: da.label,
      aScore: da.score,
      bScore: db.score,
      diff,
      better: diff > 0 ? 'a' : diff < 0 ? 'b' : 'tie',
    }
  })
  const delta = a.total - b.total
  const winner = Math.abs(delta) <= TIE_BAND ? 'tie' : delta > 0 ? 'a' : 'b'

  // 结论：先说胜者，再点出 A 领先/落后的最大维度
  let advice: string
  if (winner === 'tie') {
    advice = `两版总分只差 ${Math.abs(delta)} 分，基本打平——建议用评论区/小流量做真实投放再定。`
  } else {
    const win = winner === 'a' ? a : b
    const sorted = [...dims].sort((x, y) => Math.abs(y.diff) - Math.abs(x.diff))
    const biggest = sorted[0]
    const leadSide = biggest.better === 'a' ? 'A 版' : 'B 版'
    advice = `${leadSide}胜出（领先 ${Math.abs(delta)} 分），最大差距在「${biggest.label}」（${biggest.aScore} vs ${biggest.bScore}）。${win.summary}`
  }
  return { a, b, winner, delta, dims, advice }
}
