import { useState } from 'react'
import Workbench from './pages/Workbench'
import HookForge from './pages/HookForge'
import Library from './pages/Library'
import Reports from './pages/Reports'
import SettingsPage from './pages/Settings'
import type { Report, Settings } from './types'
import { loadReports, loadSettings } from './lib/storage'

type Tab = 'workbench' | 'forge' | 'library' | 'reports' | 'settings'

const NAV: { key: Tab; icon: string; label: string; idx: string; crumb: string }[] = [
  { key: 'workbench', icon: '⚡', label: '拆解工作台', idx: '01', crumb: 'WORKBENCH / 拆解' },
  { key: 'forge', icon: '🪝', label: '钩子工坊', idx: '02', crumb: 'HOOK FORGE / 生成' },
  { key: 'library', icon: '📚', label: '爆款案例库', idx: '03', crumb: 'LIBRARY / 案例' },
  { key: 'reports', icon: '🗂', label: '我的报告', idx: '04', crumb: 'ARCHIVE / 报告' },
  { key: 'settings', icon: '⚙️', label: '设置', idx: '05', crumb: 'SETTINGS / 配置' },
]

const TITLES: Record<Tab, string> = {
  workbench: '拆解工作台',
  forge: '钩子工坊',
  library: '爆款案例库',
  reports: '我的报告',
  settings: '设置',
}

export default function App() {
  const [tab, setTab] = useState<Tab>('workbench')
  const [reports, setReports] = useState<Report[]>(() => loadReports())
  const [settings, setSettings] = useState<Settings>(() => loadSettings())
  const [forgeSeed, setForgeSeed] = useState('')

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
          <span className={`badge ${settings.useAI ? 'online' : ''}`}><span className="dot" />{settings.useAI ? 'AI 增强已启用' : '本地引擎运行中'}</span>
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
