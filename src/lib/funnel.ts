// ===== 数据漏斗估算器 =====
// 输入播放/阅读量，按各平台的行业基准率估算互动漏斗。
// 三档系数（保守/中位/乐观）全部为经验基准，实际以自己账号后台为准。

export interface FunnelInput {
  views: number       // 播放/阅读量
  platform: string    // 平台名（PLATFORMS 之一）
}

export interface FunnelTier {
  label: string       // 保守 / 中位 / 乐观
  completionRate: number  // 完播率 %
  likes: number
  comments: number
  saves: number
  follows: number
}

export interface FunnelResult {
  platform: string
  views: number
  tiers: FunnelTier[]
  note: string
}

/** 平台基准率（百分比，经验值）：完播率/点赞率/评论率/收藏率/涨粉转化率 */
interface Bench {
  completion: [number, number, number]
  like: [number, number, number]
  comment: [number, number, number]
  save: [number, number, number]
  follow: [number, number, number]
}

const BENCH: Record<string, Bench> = {
  抖音: {
    completion: [25, 40, 55], like: [2, 4, 7], comment: [0.3, 0.8, 1.5],
    save: [0.5, 1.2, 2], follow: [0.3, 0.8, 1.5],
  },
  小红书: {
    completion: [15, 25, 40], like: [3, 6, 10], comment: [0.5, 1.2, 2],
    save: [2, 4, 8], follow: [0.5, 1, 2],
  },
  公众号: {
    completion: [40, 55, 70], like: [1, 2, 4], comment: [0.3, 0.8, 1.5],
    save: [0.5, 1, 2], follow: [0.2, 0.5, 1],
  },
  B站: {
    completion: [30, 45, 60], like: [4, 8, 12], comment: [1, 2, 4],
    save: [1, 2, 4], follow: [0.5, 1.2, 2.5],
  },
}

const TIERS = ['保守', '中位', '乐观'] as const

/**
 * 漏斗估算：按平台基准率三档估算完播/赞/评/藏/粉数量（四舍五入）。
 * 完播人数单独给出；小红书以「读完率」口径近似。
 */
export function estimateFunnel(views: number, platform: string): FunnelResult {
  const bench = BENCH[platform] || BENCH['抖音']
  const tiers: FunnelTier[] = TIERS.map((label, i) => ({
    label,
    completionRate: bench.completion[i],
    likes: Math.round((views * bench.like[i]) / 100),
    comments: Math.round((views * bench.comment[i]) / 100),
    saves: Math.round((views * bench.save[i]) / 100),
    follows: Math.round((views * bench.follow[i]) / 100),
  }))
  return {
    platform: BENCH[platform] ? platform : '抖音',
    views,
    tiers,
    note: BENCH[platform] ? '基准率随内容质量浮动很大：钩子与完播是杠杆，先保证前 3 秒' : '未识别平台，按抖音基准估算',
  }
}

export const FUNNEL_PLATFORMS: string[] = Object.keys(BENCH)
