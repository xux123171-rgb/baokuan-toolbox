// ===== 发布时间参考 =====
// 各平台的经验发布时段 +「下一个推荐窗口」计算。纯函数、零依赖。
// 时段为创作者社区长期共识的经验值，实际以自己账号的后台数据为准。

export interface TimeWindow {
  label: string       // 「07:00-09:00」
  start: number       // 小时
  end: number         // 小时
  scene: string       // 适合什么内容/人群
}

export interface PlatformTiming {
  platform: string
  icon: string
  windows: TimeWindow[]
  note: string
}

export const TIMINGS: PlatformTiming[] = [
  {
    platform: '抖音',
    icon: '🎬',
    windows: [
      { label: '07:00-09:00', start: 7, end: 9, scene: '通勤碎片时间，轻干货/资讯类' },
      { label: '12:00-13:30', start: 12, end: 13.5, scene: '午休高峰，适合日更首发' },
      { label: '18:00-20:00', start: 18, end: 20, scene: '晚高峰开局，先发互动型内容' },
      { label: '21:00-23:00', start: 21, end: 23, scene: '全天最大流量池，重内容压轴发' },
    ],
    note: '抖音吃前 2 小时互动率，发后 1 小时内自己先把评论互动做起来',
  },
  {
    platform: '小红书',
    icon: '📕',
    windows: [
      { label: '08:00-10:00', start: 8, end: 10, scene: '晨间浏览，攻略/清单类' },
      { label: '12:30-14:00', start: 12.5, end: 14, scene: '午休搜索高峰，教程类易被搜到' },
      { label: '19:00-22:00', start: 19, end: 22, scene: '夜浏览黄金档，变美/生活方式类' },
    ],
    note: '小红书吃长尾搜索：发布 24 小时内的首评与收藏率决定能不能进二级流量池',
  },
  {
    platform: '公众号',
    icon: '💬',
    windows: [
      { label: '07:30-08:30', start: 7.5, end: 8.5, scene: '晨间推文，资讯/观点类' },
      { label: '12:00-13:00', start: 12, end: 13, scene: '午间轻阅读' },
      { label: '20:00-22:00', start: 20, end: 22, scene: '深度长文首选档，读完率最高' },
    ],
    note: '公众号靠标题+摘要获打开率，粉丝列表页排序按时间，晚上发更容易被睡前翻到',
  },
  {
    platform: 'B站',
    icon: '📺',
    windows: [
      { label: '11:00-12:30', start: 11, end: 12.5, scene: '午休中长视频档' },
      { label: '17:00-19:00', start: 17, end: 19, scene: '放学/下班后，年轻人活跃' },
      { label: '20:00-22:00', start: 20, end: 22, scene: '周末夜黄金档，投稿首选' },
    ],
    note: 'B站吃完播+三连，中长视频建议周五晚或周末上午投，给足发酵时间',
  },
]

const WEEKEND_SHIFT_NOTE = '周末整体晚 1-2 小时：起床晚、夜睡更晚，把窗口顺延即可'

function hhmm(hourFloat: number): string {
  const h = Math.floor(hourFloat)
  const m = Math.round((hourFloat - h) * 60)
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
}

/** 现在是否处于某个窗口内 */
export function inWindow(hour: number, w: TimeWindow): boolean {
  return hour >= w.start && hour < w.end
}

/**
 * 给定当前小时（0-24），返回各平台「下一个推荐窗口」：
 * 若已在窗口内 → 该窗口；否则找今天下一个开始时间 > 当前小时的窗口；都没有则取明天第一个窗口。
 */
export function nextWindows(hour: number, isWeekend = false): Array<{ platform: string; icon: string; window: TimeWindow; waitingHours: number }> {
  const out: Array<{ platform: string; icon: string; window: TimeWindow; waitingHours: number }> = []
  for (const p of TIMINGS) {
    const active = p.windows.find((w) => inWindow(hour, w))
    if (active) { out.push({ platform: p.platform, icon: p.icon, window: active, waitingHours: 0 }); continue }
    const next = p.windows.find((w) => w.start > hour)
    if (next) out.push({ platform: p.platform, icon: p.icon, window: next, waitingHours: Math.round((next.start - hour) * 10) / 10 })
    else out.push({ platform: p.platform, icon: p.icon, window: p.windows[0], waitingHours: Math.round((24 - hour + p.windows[0].start) * 10) / 10 })
  }
  void isWeekend
  return out
}

/** 时段表整体说明（周末提示拼在一起） */
export function timingIntro(): string {
  return '经验时段来自创作者社区长期共识，起量逻辑是「错峰 + 蹲活跃档」；' + WEEKEND_SHIFT_NOTE
}

export { hhmm }
