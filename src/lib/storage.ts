// 本地持久化：报告与设置。用 localStorage，无后端依赖，隐私友好。
import type { Report, Settings, ThemePref } from '../types'
import { DEFAULT_WEIGHTS } from './scoring'

const REPORT_KEY = 'baokuan_reports_v1'
const SETTINGS_KEY = 'baokuan_settings_v1'
const FAV_KEY = 'baokuan_favorites_v1'

const DEFAULT_SETTINGS: Settings = {
  aiBaseUrl: 'https://api.openai.com/v1',
  aiApiKey: '',
  aiModel: 'gpt-4o-mini',
  useAI: false,
  weights: { ...DEFAULT_WEIGHTS },
  theme: 'system',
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
      theme: parsed.theme === 'light' || parsed.theme === 'dark' ? parsed.theme : 'system',
    }
  } catch { return DEFAULT_SETTINGS }
}

export function saveSettings(s: Settings): void {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(s))
}

// ===== 案例收藏 =====

export function loadFavorites(): string[] {
  try {
    const raw = localStorage.getItem(FAV_KEY)
    const arr = raw ? JSON.parse(raw) : []
    return Array.isArray(arr) ? arr.filter((x) => typeof x === 'string') : []
  } catch { return [] }
}

export function toggleFavorite(id: string): string[] {
  const favs = loadFavorites()
  const idx = favs.indexOf(id)
  if (idx >= 0) favs.splice(idx, 1)
  else favs.unshift(id)
  localStorage.setItem(FAV_KEY, JSON.stringify(favs))
  return favs
}

// ===== 备份导出 / 导入 =====

/** 备份文件格式契约（版本化，方便将来演进） */
export interface BackupData {
  app: 'baokuan-toolbox'
  version: 1
  exportedAt: number
  reports: Report[]
  settings: Omit<Settings, 'aiApiKey'>   // Key 永不导出，防止备份文件泄露凭据
}

/** 导出备份 JSON 字符串。API Key 一律剔除 */
export function exportBackup(reports: Report[], settings: Settings): string {
  const { aiApiKey: _omit, ...settingsSafe } = settings
  void _omit
  const data: BackupData = {
    app: 'baokuan-toolbox',
    version: 1,
    exportedAt: Date.now(),
    reports,
    settings: settingsSafe,
  }
  return JSON.stringify(data, null, 2)
}

/** 把备份 JSON 下载为文件 */
export function downloadBackup(reports: Report[], settings: Settings): void {
  const blob = new Blob([exportBackup(reports, settings)], { type: 'application/json;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `爆款工作台备份_${new Date().toISOString().slice(0, 10)}.json`
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

/** 解析并校验备份文件。结构不符返回 null（不抛异常，调用方决定提示） */
export function parseBackup(text: string): BackupData | null {
  try {
    const d = JSON.parse(text)
    if (!d || d.app !== 'baokuan-toolbox' || d.version !== 1) return null
    if (!Array.isArray(d.reports)) return null
    // 报告逐条校验关键字段，脏数据整条丢弃而不是整体失败
    const reports = (d.reports as unknown[]).filter((r): r is Report =>
      !!r && typeof r === 'object' &&
      typeof (r as Report).id === 'string' &&
      typeof (r as Report).createdAt === 'number' &&
      typeof (r as Report).input === 'string' &&
      !!(r as Report).score && Array.isArray((r as Report).score.dimensions) &&
      !!(r as Report).breakdown && typeof (r as Report).breakdown.hook === 'string',
    )
    const s = d.settings && typeof d.settings === 'object' ? d.settings : {}
    const theme: ThemePref = s.theme === 'light' || s.theme === 'dark' ? s.theme : 'system'
    const settings: Omit<Settings, 'aiApiKey'> = {
      aiBaseUrl: typeof s.aiBaseUrl === 'string' ? s.aiBaseUrl : 'https://api.openai.com/v1',
      aiModel: typeof s.aiModel === 'string' ? s.aiModel : 'gpt-4o-mini',
      useAI: s.useAI === true,
      weights: s.weights && typeof s.weights === 'object' ? s.weights : {},
      theme,
    }
    return { app: 'baokuan-toolbox', version: 1, exportedAt: d.exportedAt || 0, reports, settings }
  } catch { return null }
}

/** 应用备份：写入本地存储并返回合并后的数据。导入时若备份不含 Key，保留现有 Key */
export function applyBackup(data: BackupData, currentSettings: Settings): { reports: Report[]; settings: Settings } {
  localStorage.setItem(REPORT_KEY, JSON.stringify(data.reports.slice(0, 50)))
  const settings: Settings = {
    ...data.settings,
    aiApiKey: currentSettings.aiApiKey, // Key 不随备份流转，保留本机现有 Key
    weights: { ...data.settings.weights },
  }
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings))
  return { reports: data.reports, settings }
}

/** 下载任意文本为文件（供批量 .md / .csv 导出等复用） */
export function downloadTextFile(content: string, filename: string, mime = 'text/markdown;charset=utf-8'): void {
  const blob = new Blob([content], { type: mime })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  setTimeout(() => URL.revokeObjectURL(url), 1000)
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
