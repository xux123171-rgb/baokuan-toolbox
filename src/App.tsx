import { useState } from 'react'
import Workbench from './pages/Workbench'
import Library from './pages/Library'
import Reports from './pages/Reports'
import SettingsPage from './pages/Settings'
import type { Report, Settings } from './types'
import { loadReports, loadSettings } from './lib/storage'

type Tab = 'workbench' | 'library' | 'reports' | 'settings'

const NAV: { key: Tab; icon: string; label: string }[] = [
  { key: 'workbench', icon: '⚡', label: '拆解工作台' },
  { key: 'library', icon: '📚', label: '案例库' },
  { key: 'reports', icon: '🗂', label: '我的报告' },
  { key: 'settings', icon: '⚙️', label: '设置' },
]

const TITLES: Record<Tab, string> = {
  workbench: '拆解工作台',
  library: '爆款案例库',
  reports: '我的报告',
  settings: '设置',
}

export default function App() {
  const [tab, setTab] = useState<Tab>('workbench')
  const [reports, setReports] = useState<Report[]>(() => loadReports())
  const [settings, setSettings] = useState<Settings>(() => loadSettings())

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brand">
          <h1>爆款<span>工作台</span></h1>
          <p>把爆款拆成可执行的规则</p>
        </div>
        <nav className="nav">
          {NAV.map((n) => (
            <button key={n.key} className={`nav-item ${tab === n.key ? 'active' : ''}`} onClick={() => setTab(n.key)}>
              <span className="icon">{n.icon}</span>{n.label}
            </button>
          ))}
        </nav>
        <div className="sidebar-foot">v1.0 · 本地优先 · 隐私友好</div>
      </aside>

      <main className="main">
        <div className="topbar">
          <h2>{TITLES[tab]}</h2>
          <span className="badge"><span className="dot" />{settings.useAI ? 'AI 增强已启用' : '本地引擎运行中'}</span>
        </div>
        <div className="content">
          {tab === 'workbench' && <Workbench settings={settings} onSaved={setReports} />}
          {tab === 'library' && <Library />}
          {tab === 'reports' && <Reports reports={reports} setReports={setReports} onGoWorkbench={() => setTab('workbench')} />}
          {tab === 'settings' && <SettingsPage settings={settings} setSettings={setSettings} />}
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
