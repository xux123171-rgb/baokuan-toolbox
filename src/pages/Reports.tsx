import { useState } from 'react'
import type { Report } from '../types'
import { reportToMarkdown, downloadMarkdown } from '../lib/storage'
import { useToast } from '../lib/useToast'

const GRADE_COLOR: Record<string, string> = { S: 'var(--gold)', A: 'var(--forest)', B: 'var(--blue)', C: 'var(--accent)', D: 'var(--muted)' }

export default function Reports({ reports, setReports, onGoWorkbench }: {
  reports: Report[]
  setReports: (r: Report[]) => void
  onGoWorkbench: () => void
}) {
  const { toast, show } = useToast()
  const [viewId, setViewId] = useState<string | null>(null)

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
              <div key={r.id}>
                <div className="report-item">
                  <div
                    className="grade"
                    style={{ color: GRADE_COLOR[r.score.grade] || 'var(--ink)' }}
                    title={`总分 ${r.score.total}`}
                  >{r.score.grade}</div>
                  <div className="info">
                    <h4>{r.input.slice(0, 48)}{r.input.length > 48 ? '…' : ''}</h4>
                    <p>{new Date(r.createdAt).toLocaleString('zh-CN')} · {r.track} · {r.score.total} 分 · {r.aiEnhanced ? 'AI 增强' : '本地引擎'}</p>
                  </div>
                  <div className="report-actions">
                    <button className="btn btn-ghost btn-sm" onClick={() => setViewId(viewId === r.id ? null : r.id)}>{viewId === r.id ? '收起' : '查看'}</button>
                    <button className="btn btn-ghost btn-sm" onClick={() => openReport(r)}>复制</button>
                    <button className="btn btn-ghost btn-sm" onClick={() => downloadMarkdown(r)}>下载</button>
                    <button className="btn btn-ghost btn-sm" onClick={() => removeReport(r.id)}>删除</button>
                  </div>
                </div>
                {viewId === r.id && (
                  <div className="detail-view">
                    <pre>{reportToMarkdown(r)}</pre>
                  </div>
                )}
              </div>
            ))}
          </>
        )}
      </div>
      {toast && <div className="toast">{toast}</div>}
    </>
  )
}
