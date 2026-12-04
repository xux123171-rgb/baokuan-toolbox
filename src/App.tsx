import { useEffect, useState } from 'react'
import Workbench from './pages/Workbench'
import HookForge from './pages/HookForge'
import Library from './pages/Library'
import Reports from './pages/Reports'
import SettingsPage from './pages/Settings'
import Toolbox from './pages/Toolbox'
import type { Report, Settings } from './types'
import { loadReports, loadSettings, saveSettings } from './lib/storage'
import { resolveTheme, nextThemePref, themeLabel } from './lib/theme'

type Tab = 'workbench' | 'forge' | 'toolbox' | 'library' | 'reports' | 'settings'

const NAV: { key: Tab; icon: string; label: string; idx: string; crumb: string }[] = [
  { key: 'workbench', icon: '⚡', label: '拆解工作台', idx: '01', crumb: 'WORKBENCH / 拆解' },
  { key: 'forge', icon: '🪝', label: '钩子工坊', idx: '02', crumb: 'HOOK FORGE / 生成' },
  { key: 'toolbox', icon: '🧰', label: '工具箱', idx: '03', crumb: 'TOOLBOX / 工具' },
  { key: 'library', icon: '📚', label: '爆款案例库', idx: '04', crumb: 'LIBRARY / 案例' },
  { key: 'reports', icon: '🗂', label: '我的报告', idx: '05', crumb: 'ARCHIVE / 报告' },
  { key: 'settings', icon: '⚙️', label: '设置', idx: '06', crumb: 'SETTINGS / 配置' },
]

const TITLES: Record<Tab, string> = {
  workbench: '拆解工作台',
  forge: '钩子工坊',
  toolbox: '工具箱',
  library: '爆款案例库',
  reports: '我的报告',
  settings: '设置',
}

export default function App() {
  const [tab, setTab] = useState<Tab>('workbench')
  const [reports, setReports] = useState<Report[]>(() => loadReports())
  const [settings, setSettings] = useState<Settings>(() => loadSettings())
  const [forgeSeed, setForgeSeed] = useState('')

  // 主题：偏好持久化在 settings，实际主题 = 偏好 + 系统暗色；跟随系统时监听变化
  const [systemDark, setSystemDark] = useState(() => window.matchMedia('(prefers-color-scheme: dark)').matches)
  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    const fn = (e: MediaQueryListEvent) => setSystemDark(e.matches)
    mq.addEventListener('change', fn)
    return () => mq.removeEventListener('change', fn)
  }, [])
  const resolvedTheme = resolveTheme(settings.theme, systemDark)
  useEffect(() => {
    document.documentElement.dataset.theme = resolvedTheme
  }, [resolvedTheme])

  /** 顶栏主题按钮：循环切换并持久化 */
  function cycleTheme() {
    const next = { ...settings, theme: nextThemePref(settings.theme) }
    setSettings(next)
    saveSettings(next)
  }

  /** 钩子工坊 → 工作台：送评并切换页面 */
  function sendToWorkbench(text: string) {
    setForgeSeed(text)
    setTab('workbench')
  }

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brand">
          <span className="issue">FIELD NOTES · 内容情报简报</span>
          <h1>爆款<span>工作台</span></h1>
          <p>把爆款拆成可执行的规则</p>
        </div>
        <nav className="nav">
          {NAV.map((n) => (
            <button key={n.key} className={`nav-item ${tab === n.key ? 'active' : ''}`} onClick={() => setTab(n.key)}>
              <span className="idx">{n.idx}</span>
              <span className="icon">{n.icon}</span>{n.label}
            </button>
          ))}
        </nav>
        <div className="sidebar-foot">
          <div className="status"><span className="dot" />{settings.useAI ? 'AI 增强已连接' : '本地引擎在线'}</div>
          <div>VOL.01 · 2026 · 本地优先 / 隐私友好</div>
        </div>
      </aside>

      <main className="main">
        <div className="topbar">
          <div>
            <div className="crumb">{NAV.find((n) => n.key === tab)?.crumb}</div>
            <h2>{TITLES[tab]}</h2>
          </div>
          <div className="topbar-right">
            <button className="theme-btn" onClick={cycleTheme} title="点击切换主题（跟随系统 → 亮色 → 暗色）">
              {settings.theme === 'dark' ? '🌙' : settings.theme === 'light' ? '☀️' : '🖥'} {themeLabel(settings.theme)}
            </button>
            <span className={`badge ${settings.useAI ? 'online' : ''}`}><span className="dot" />{settings.useAI ? 'AI 增强已启用' : '本地引擎运行中'}</span>
          </div>
        </div>
        <div className="content">
          {tab === 'workbench' && (
            <Workbench
              settings={settings}
              onSaved={setReports}
              injectedText={forgeSeed}
              onInjectedConsumed={() => setForgeSeed('')}
            />
          )}
          {tab === 'forge' && <HookForge onSendToWorkbench={sendToWorkbench} />}
          {tab === 'toolbox' && <Toolbox />}
          {tab === 'library' && <Library />}
          {tab === 'reports' && <Reports reports={reports} setReports={setReports} onGoWorkbench={() => setTab('workbench')} />}
          {tab === 'settings' && <SettingsPage settings={settings} setSettings={setSettings} reports={reports} setReports={setReports} />}
        </div>
      </main>

      <nav className="mobile-bar">
        {NAV.map((n) => (
          <button key={n.key} className={tab === n.key ? 'active' : ''} onClick={() => setTab(n.key)}>
            <span className="icon">{n.icon}</span>{n.label.replace('拆解', '')}
          </button>
        ))}
      </nav>
    </div>
  )
}
