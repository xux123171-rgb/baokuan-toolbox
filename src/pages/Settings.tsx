import type { Settings } from '../types'
import { saveSettings } from '../lib/storage'
import { useToast } from '../lib/useToast'
import { DEFAULT_WEIGHTS, DIMENSION_LABELS } from '../lib/scoring'
import { API_PRESETS } from '../lib/presets'

export default function SettingsPage({ settings, setSettings }: {
  settings: Settings
  setSettings: (s: Settings) => void
}) {
  const { toast, show } = useToast()

  function update(patch: Partial<Settings>) {
    const next = { ...settings, ...patch }
    setSettings(next)
    saveSettings(next)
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
        <div className="card-title">数据与隐私</div>
        <p style={{ fontSize: 13, color: 'var(--muted)' }}>
          所有报告、设置均保存在本地浏览器，不联网、不上传。清除浏览器数据会一并删除。你可以随时在「拆解工作台」复制 Markdown 报告做备份。
        </p>
      </div>
      {toast && <div className="toast">{toast}</div>}
    </>
  )
}
