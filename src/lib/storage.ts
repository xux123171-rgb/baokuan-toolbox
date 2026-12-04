// 本地持久化：报告与设置。用 localStorage，无后端依赖，隐私友好。
import type { Report, Settings } from '../types'
import { DEFAULT_WEIGHTS } from './scoring'

const REPORT_KEY = 'baokuan_reports_v1'
const SETTINGS_KEY = 'baokuan_settings_v1'

const DEFAULT_SETTINGS: Settings = {
  aiBaseUrl: 'https://api.openai.com/v1',
  aiApiKey: '',
  aiModel: 'gpt-4o-mini',
  useAI: false,
  weights: { ...DEFAULT_WEIGHTS },
}

export function loadReports(): Report[] {
  try {
    const raw = localStorage.getItem(REPORT_KEY)
    return raw ? JSON.parse(raw) : []
  } catch { return [] }
}

export function saveReport(report: Report): Report[] {
  const reports = [report, ...loadReports()].slice(0, 50)
  localStorage.setItem(REPORT_KEY, JSON.stringify(reports))
  return reports
}

export function deleteReport(id: string): Report[] {
  const reports = loadReports().filter((r) => r.id !== id)
  localStorage.setItem(REPORT_KEY, JSON.stringify(reports))
  return reports
}

export function clearReports(): Report[] {
  localStorage.removeItem(REPORT_KEY)
  return []
}

export function loadSettings(): Settings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY)
    if (!raw) return DEFAULT_SETTINGS
    const parsed = JSON.parse(raw)
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
      // 权重逐个维度合并，兼容旧版本/缺字段的设置
      weights: { ...DEFAULT_WEIGHTS, ...(parsed.weights || {}) },
    }
  } catch { return DEFAULT_SETTINGS }
}

export function saveSettings(s: Settings): void {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(s))
}

/** 把报告以 .md 文件下载到本地（零依赖，用 Blob + a[download]） */
export function downloadMarkdown(r: Report): void {
  const md = reportToMarkdown(r)
  const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  const safe = r.input.slice(0, 16).replace(/[\\/:*?"<>|\s]+/g, '_') || 'report'
  a.download = `爆款拆解_${safe}_${new Date(r.createdAt).toISOString().slice(0, 10)}.md`
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

/** 导出为可复制的 Markdown */
export function reportToMarkdown(r: Report): string {
  const dims = r.score.dimensions.map((d) => `- ${d.label}: ${d.score} 分（权重 ${(d.weight * 100).toFixed(0)}%）— ${d.evidence[0]}`).join('\n')
  return `# 爆款拆解报告

> 生成时间：${new Date(r.createdAt).toLocaleString('zh-CN')}　赛道：${r.track}　总分：${r.score.total}（${r.score.grade}）

## 原始文案
${r.input}

## 评分诊断
${r.score.summary}

${dims}

## 钩子拆解
${r.breakdown.hook}

## 结构拆解
${r.breakdown.structure.map((s, i) => `${i + 1}. ${s}`).join('\n')}

## 关键词
${r.breakdown.keywords.join(' / ')}

## 改编脚本
${r.breakdown.rewrite}

## A/B 变体
${r.breakdown.variants.map((v, i) => `${i + 1}. ${v}`).join('\n')}

## 屏幕文字建议
${r.breakdown.on_screen.map((s) => `- ${s}`).join('\n')}

## 翻车提醒
${r.breakdown.reminder}
`
}
