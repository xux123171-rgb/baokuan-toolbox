// ===== 报告统计引擎 =====
// 从历史报告算出统计概览与 SVG 迷你趋势图点位。确定性纯函数，零依赖。

import type { Report } from '../types'

export interface ReportStats {
  count: number                    // 报告总数
  avg: number                      // 平均总分（四舍五入）
  best: number                     // 最高总分
  gradeDist: Record<string, number> // 评级分布 S/A/B/C/D
  trackDist: Record<string, number> // 赛道分布（出现次数）
  trend: number[]                  // 总分趋势，按时间升序（旧 → 新）
  aiRatio: number                  // AI 增强占比（0-100 整数）
}

const GRADES = ['S', 'A', 'B', 'C', 'D'] as const

export function reportStats(reports: Report[]): ReportStats {
  const count = reports.length
  const gradeDist: Record<string, number> = { S: 0, A: 0, B: 0, C: 0, D: 0 }
  const trackDist: Record<string, number> = {}
  let sum = 0
  let best = 0
  let aiCount = 0
  for (const r of reports) {
    sum += r.score.total
    if (r.score.total > best) best = r.score.total
    gradeDist[r.score.grade] = (gradeDist[r.score.grade] || 0) + 1
    trackDist[r.track] = (trackDist[r.track] || 0) + 1
    if (r.aiEnhanced) aiCount++
  }
  // 报告按新→旧存储，趋势要按时间升序（旧 → 新）
  const trend = [...reports].reverse().map((r) => r.score.total)
  return {
    count,
    avg: count ? Math.round(sum / count) : 0,
    best,
    gradeDist,
    trackDist,
    trend,
    aiRatio: count ? Math.round((aiCount / count) * 100) : 0,
  }
}

/** 生成折线图 polyline 的 points 字符串。values 为空/单值也有合理输出 */
export function sparklinePoints(values: number[], width = 160, height = 40, pad = 4): string {
  if (values.length === 0) return ''
  if (values.length === 1) return `${pad},${height - pad}`
  const min = Math.min(...values, 0)   // 分数下限锚定 0，波动更真实
  const max = Math.max(...values, 100) // 上限锚定 100
  const spanX = width - pad * 2
  const spanY = height - pad * 2
  return values
    .map((v, i) => {
      const x = pad + (spanX * i) / (values.length - 1)
      const y = pad + spanY * (1 - (v - min) / (max - min || 1))
      return `${x.toFixed(1)},${y.toFixed(1)}`
    })
    .join(' ')
}

/** 评级分布的有序数组（固定 S→D 顺序，方便渲染） */
export function gradeDistList(dist: Record<string, number>): { grade: string; count: number; pct: number }[] {
  const total = GRADES.reduce((s, g) => s + (dist[g] || 0), 0) || 1
  return GRADES.map((g) => ({ grade: g, count: dist[g] || 0, pct: ((dist[g] || 0) / total) * 100 }))
}

/** 赛道分布按出现次数降序，取前 N */
export function topTracks(dist: Record<string, number>, n = 3): { track: string; count: number }[] {
  return Object.entries(dist)
    .map(([track, count]) => ({ track, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, n)
}
