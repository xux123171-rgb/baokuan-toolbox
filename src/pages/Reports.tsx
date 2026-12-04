import type { Report } from '../types'
import { reportToMarkdown } from '../lib/storage'
import { useToast } from '../lib/useToast'

const GRADE_COLOR: Record<string, string> = { S: '#f5c451', A: '#35c88a', B: '#4d9bff', C: '#ff7a45', D: '#8b96a8' }

export default function Reports({ reports, setReports, onGoWorkbench }: {
  reports: Report[]
  setReports: (r: Report[]) => void
  onGoWorkbench: () => void
}) {
  const { toast, show } = useToast()

  function openReport(r: Report) {
    navigator.clipboard?.writeText(reportToMarkdown(r)).then(
      () => show('报告已复制到剪贴板'),
      () => show('复制失败'),
    )
  }

  function removeReport(id: string) {
    const next = reports.filter((r) => r.id !== id)
    setReports(next)
    show('已删除')
  }

  function clearAll() {
    if (!reports.length) return
    setReports([])
    show('已清空全部报告')
  }

  return (
    <>
      <div className="card">
        <div className="card-title">历史报告 <span style={{ color: 'var(--muted)', fontWeight: 400, fontSize: 12 }}>保存在本机浏览器 · 最多 50 条</span></div>
        {reports.length === 0 ? (
          <div className="empty">
            <div className="big">🗂</div>
            <p>还没有保存的报告</p>
            <button className="btn btn-primary" style={{ marginTop: 14 }} onClick={onGoWorkbench}>去拆解第一条 →</button>
          </div>
        ) : (
          <>
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 8 }}>
              <button className="btn btn-ghost btn-sm" onClick={clearAll}>清空全部</button>
            </div>
            {reports.map((r) => (
              <div className="report-item" key={r.id}>
                <div
                  className="grade"
                  style={{ color: GRADE_COLOR[r.score.grade] || '#fff' }}
                  title={`总分 ${r.score.total}`}
                >{r.score.grade}</div>
                <div className="info">
                  <h4>{r.input.slice(0, 48)}{r.input.length > 48 ? '…' : ''}</h4>
                  <p>{new Date(r.createdAt).toLocaleString('zh-CN')} · {r.track} · {r.score.total} 分 · {r.aiEnhanced ? 'AI 增强' : '本地引擎'}</p>
                </div>
                <button className="btn btn-ghost btn-sm" onClick={() => openReport(r)}>复制</button>
                <button className="btn btn-ghost btn-sm" onClick={() => removeReport(r.id)}>删除</button>
              </div>
            ))}
          </>
        )}
      </div>
      {toast && <div className="toast">{toast}</div>}
    </>
  )
}
