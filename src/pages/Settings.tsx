import { useRef } from 'react'
import type { Report, Settings } from '../types'
import { saveSettings, downloadBackup, parseBackup, applyBackup } from '../lib/storage'
import { useToast } from '../lib/useToast'
import { DEFAULT_WEIGHTS, DIMENSION_LABELS } from '../lib/scoring'
import { API_PRESETS } from '../lib/presets'

export default function SettingsPage({ settings, setSettings, reports, setReports }: {
  settings: Settings
  setSettings: (s: Settings) => void
  reports: Report[]
  setReports: (r: Report[]) => void
}) {
  const { toast, show } = useToast()
  const fileRef = useRef<HTMLInputElement>(null)

  function update(patch: Partial<Settings>) {
    const next = { ...settings, ...patch }
    setSettings(next)
    saveSettings(next)
  }

  function onImportFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = '' // 允许连续导入同一文件
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      const data = parseBackup(String(reader.result))
      if (!data) { show('导入失败：文件不是本工具的有效备份'); return }
      const next = applyBackup(data, settings)
      setReports(next.reports)
      setSettings(next.settings)
      show(`已恢复 ${next.reports.length} 条报告与配置（API Key 不随备份流转，仍用本机保存的 Key）`)
    }
    reader.readAsText(file)
  }

  return (
    <>
      <div className="card">
        <div className="card-title">运行模式</div>
        <p style={{ fontSize: 13, color: 'var(--muted)', marginBottom: 16 }}>
          默认使用<b style={{ color: 'var(--text)' }}>本地规则引擎</b>——无需任何配置、离线可用、隐私友好，拆解评分完全在本机完成。
          如需 AI 生成更灵活的改编脚本，可在下方填入任意 OpenAI 兼容的 API（支持 DeepSeek / 通义 / 智谱 等）。
        </p>
        <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer' }}>
          <input
            type="checkbox"
            checked={settings.useAI}
            onChange={(e) => update({ useAI: e.target.checked })}
            style={{ width: 18, height: 18 }}
          />
          启用 AI 增强改编（需 API Key）
        </label>
      </div>

      <div className="card">
        <div className="card-title">评分权重 <span style={{ color: 'var(--muted)', fontWeight: 400, fontSize: 12 }}>拖滑块调整各维度的重要性，系统自动归一化</span></div>
        <p style={{ fontSize: 12, color: 'var(--muted)', marginBottom: 18 }}>
          不同赛道看重的点不同：带货可加重「价值明确」，涨粉可加重「悬念缺口」。调整后，工作台的评分会立即按新权重计算。
        </p>
        {Object.keys(DIMENSION_LABELS).map((key) => {
          const pct = Math.round((settings.weights[key] ?? 0) * 100)
          return (
            <div className="weight-row" key={key}>
              <span className="weight-label">{DIMENSION_LABELS[key]}</span>
              <input
                type="range" min="0" max="40" step="1"
                value={Math.round((settings.weights[key] ?? 0) * 100)}
                onChange={(e) => update({ weights: { ...settings.weights, [key]: Number(e.target.value) / 100 } })}
                style={{ flex: 1, accentColor: 'var(--accent)' }}
              />
              <span className="weight-val">{pct}</span>
            </div>
          )
        })}
        <button className="btn btn-ghost btn-sm" style={{ marginTop: 16 }} onClick={() => { update({ weights: { ...DEFAULT_WEIGHTS } }); show('权重已恢复默认') }}>恢复默认权重</button>
      </div>

      <div className="card">
        <div className="card-title">AI 接口配置</div>
        <p style={{ fontSize: 12, color: 'var(--muted)', marginBottom: 12 }}>
          选择一家免费/低成本服务，一键填好地址和模型名，只需粘贴自己申请的 Key。推荐智谱 GLM——永久免费、国内直连。
        </p>
        <div className="preset-grid">
          {API_PRESETS.map((p) => (
            <div className={`preset-card ${settings.aiBaseUrl === p.baseUrl && settings.aiModel === p.model ? 'active' : ''}`} key={p.id}>
              <div className="preset-head">
                <span className="preset-name">{p.name}</span>
                <span className="preset-badge">{p.badge}</span>
              </div>
              <div className="preset-note">{p.note}</div>
              <div className="preset-actions">
                <button className="btn btn-ghost btn-sm" onClick={() => {
                  update({ aiBaseUrl: p.baseUrl, aiModel: p.model, useAI: true })
                  show(`已填入 ${p.name}，粘贴 Key 即可使用`)
                }}>使用此配置</button>
                <a href={p.signupUrl} target="_blank" rel="noopener noreferrer" className="preset-link">申请 Key ↗</a>
              </div>
            </div>
          ))}
        </div>
        <div style={{ display: 'grid', gap: 14, marginTop: 18 }}>
          <div>
            <label>API Base URL</label>
            <input type="text" value={settings.aiBaseUrl} onChange={(e) => update({ aiBaseUrl: e.target.value })} placeholder="https://api.openai.com/v1" />
          </div>
          <div>
            <label>API Key</label>
            <input type="password" value={settings.aiApiKey} onChange={(e) => update({ aiApiKey: e.target.value })} placeholder="sk-...（仅保存在本机浏览器）" />
          </div>
          <div>
            <label>模型名</label>
            <input type="text" value={settings.aiModel} onChange={(e) => update({ aiModel: e.target.value })} placeholder="gpt-4o-mini" />
          </div>
        </div>
        <p style={{ fontSize: 11, color: 'var(--muted)', marginTop: 12 }}>
          🔒 Key 只存在你自己的浏览器 localStorage 里，不会上传到任何服务器。AI 不可用时会自动降级为本地引擎，功能不中断。
        </p>
        <button className="btn btn-ghost btn-sm" style={{ marginTop: 14 }} onClick={() => { update({ aiBaseUrl: 'https://api.openai.com/v1', aiApiKey: '', aiModel: 'gpt-4o-mini', useAI: false, weights: { ...DEFAULT_WEIGHTS } }); show('已重置') }}>重置配置</button>
      </div>

      <div className="card">
        <div className="card-title">外观</div>
        <label>主题</label>
        <div className="chips">
          {(['system', 'light', 'dark'] as const).map((t) => (
            <button key={t} className={`chip ${settings.theme === t ? 'active' : ''}`} onClick={() => update({ theme: t })}>
              {t === 'system' ? '🖥 跟随系统' : t === 'light' ? '☀️ 亮色' : '🌙 暗色'}
            </button>
          ))}
        </div>
        <p style={{ fontSize: 12, color: 'var(--muted)', marginTop: 8 }}>
          「跟随系统」会在系统切换深浅色时自动跟随。暗色主题为暖夜纸配色，正文对比度实测 ≥4.5:1。
        </p>
      </div>

      <div className="card">
        <div className="card-title">数据与隐私</div>
        <p style={{ fontSize: 13, color: 'var(--muted)' }}>
          所有报告、设置均保存在本地浏览器，不联网、不上传。清除浏览器数据会一并删除。
        </p>
        <p style={{ fontSize: 13, color: 'var(--muted)', marginTop: 8 }}>
          换电脑或换浏览器前，先把数据备份成 JSON 文件带走到新设备导入。
          <b style={{ color: 'var(--text)' }}>API Key 不会写入备份</b>，导入后继续用本机已保存的 Key。
        </p>
        <div className="report-actions" style={{ marginTop: 14 }}>
          <button
            className="btn btn-ghost"
            onClick={() => { downloadBackup(reports, settings); show('备份文件已开始下载') }}
            disabled={reports.length === 0}
          >
            导出备份（{reports.length} 条报告 + 配置）
          </button>
          <button className="btn btn-ghost" onClick={() => fileRef.current?.click()}>导入备份</button>
          <input
            ref={fileRef} type="file" accept="application/json,.json" style={{ display: 'none' }}
            onChange={onImportFile}
          />
        </div>
      </div>
      {toast && <div className="toast">{toast}</div>}
    </>
  )
}
