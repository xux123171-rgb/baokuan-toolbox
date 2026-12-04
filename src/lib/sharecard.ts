// 评分分享卡：用 Canvas 把拆解结果画成一张可保存/分享的 PNG 图片。零依赖。
import type { ScoreResult } from '../types'

export interface CardColors {
  paper: string
  ink: string
  ink2: string
  muted: string
  rule: string
  accent: string
  surface: string
  dim: boolean   // 暗色主题下的个别色微调
}

const W = 1080
const H = 1440

/** 按 DOM 主题解析出画布配色（与 index.css 的亮/暗令牌保持一致） */
export function cardColors(isDark: boolean): CardColors {
  return isDark
    ? { paper: '#191713', ink: '#ece4d4', ink2: '#c9bfa8', muted: '#9a8f78', rule: '#3a352b', accent: '#e0512f', surface: '#211e18', dim: true }
    : { paper: '#f4efe6', ink: '#1d1b17', ink2: '#46402f', muted: '#6f6652', rule: '#d8ceba', accent: '#b3361e', surface: '#fbf8f1', dim: false }
}

/** 文本按最大宽度折行（返回行数组），用于把文案塞进卡片 */
export function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const lines: string[] = []
  for (const para of text.split('\n')) {
    let cur = ''
    for (const ch of para) {
      const next = cur + ch
      if (ctx.measureText(next).width > maxWidth && cur) {
        lines.push(cur)
        cur = ch
      } else {
        cur = next
      }
    }
    lines.push(cur)
  }
  return lines
}

/** 生成分享卡 PNG Blob。canvas 为离屏绘制，不插入 DOM */
export async function renderShareCard(score: ScoreResult, input: string, track: string, colors: CardColors): Promise<Blob> {
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')!
  const serif = '"Noto Serif SC", "Songti SC", Georgia, serif'
  const mono = '"IBM Plex Mono", ui-monospace, monospace'

  // 背景：纸
  ctx.fillStyle = colors.paper
  ctx.fillRect(0, 0, W, H)
  // 边框（编辑风规则线）
  ctx.strokeStyle = colors.rule
  ctx.lineWidth = 2
  ctx.strokeRect(40, 40, W - 80, H - 80)

  // 刊头
  ctx.fillStyle = colors.muted
  ctx.font = `500 22px ${mono}`
  ctx.fillText('FIELD NOTES · 爆款拆解', 80, 116)

  // 评级印章（右上）
  const seal = 150
  ctx.fillStyle = colors.accent
  ctx.fillRect(W - 80 - seal, 80, seal, seal)
  ctx.fillStyle = colors.paper
  ctx.font = `900 96px ${serif}`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(score.grade, W - 80 - seal / 2, 80 + seal / 2 + 6)
  ctx.textAlign = 'left'
  ctx.textBaseline = 'alphabetic'

  // 总分
  ctx.fillStyle = colors.ink
  ctx.font = `900 200px ${mono}`
  ctx.fillText(String(score.total), 80, 340)
  ctx.fillStyle = colors.muted
  ctx.font = `500 26px ${mono}`
  ctx.fillText('爆款指数 / 100', 84, 390)

  // 原文摘录（最多 4 行）
  ctx.fillStyle = colors.ink2
  ctx.font = `400 30px ${serif}`
  const excerpt = input.length > 120 ? input.slice(0, 120) + '…' : input
  const lines = wrapLines(ctx, excerpt, W - 160).slice(0, 4)
  let y = 470
  for (const line of lines) {
    ctx.fillText(line, 80, y)
    y += 46
  }

  // 六维条
  y += 36
  const barW = W - 160
  for (const d of score.dimensions) {
    ctx.fillStyle = colors.muted
    ctx.font = `500 24px ${mono}`
    ctx.fillText(`${d.label}`, 80, y)
    ctx.fillText(`${d.score}`, W - 80, y, 80)
    // 轨道
    ctx.fillStyle = colors.rule
    ctx.fillRect(80, y + 14, barW, 12)
    // 得分条
    ctx.fillStyle = colors.accent
    ctx.fillRect(80, y + 14, (barW * d.score) / 100, 12)
    y += 62
  }

  // 摘要
  y += 10
  ctx.fillStyle = colors.ink
  ctx.font = `400 28px ${serif}`
  const summaryLines = wrapLines(ctx, score.summary, W - 160).slice(0, 3)
  for (const line of summaryLines) {
    ctx.fillText(line, 80, y)
    y += 44
  }

  // 页脚
  ctx.fillStyle = colors.muted
  ctx.font = `500 22px ${mono}`
  ctx.fillText(`${track} · ${new Date().toLocaleDateString('zh-CN')}`, 80, H - 96)

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('toBlob 失败'))), 'image/png')
  })
}

/** 触发浏览器下载 PNG */
export function downloadCard(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
