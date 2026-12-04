import { useState } from 'react'
import type { Report } from '../types'
import { reportToMarkdown, downloadMarkdown } from '../lib/storage'
import { reportStats, sparklinePoints, gradeDistList, topTracks } from '../lib/stats'
import { useToast } from '../lib/useToast'

const GRADE_COLOR: Record<string, string> = { S: 'var(--gold)', A: 'var(--forest)', B: 'var(--blue)', C: 'var(--accent)', D: 'var(--muted)' }

export default function Reports({ reports, setReports, onGoWorkbench }: {
  reports: Report[]
  setReports: (r: Report[]) => void
  onGoWorkbench: () => void
}) {
  const { toast, show } = useToast()
  const [viewId, setViewId] = useState<string | null>(null)
  const stats = reportStats(reports)
  const points = sparklinePoints(stats.trend)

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
      {reports.length > 0 && (
        <div className="card">
          <div className="card-title">统计概览 <span style={{ color: 'var(--muted)', fontWeight: 400, fontSize: 12 }}>随保存/删除实时更新</span></div>
          <div className="stat-grid">
            <div className="stat-item"><span className="stat-num">{stats.count}</span><span className="stat-lbl">累计拆解</span></div>
            <div className="stat-item"><span className="stat-num">{stats.avg}</span><span className="stat-lbl">平均分</span></div>
            <div className="stat-item"><span className="stat-num">{stats.best}</span><span className="stat-lbl">最高分</span></div>
            <div className="stat-item"><span className="stat-num">{stats.aiRatio}%</span><span className="stat-lbl">AI 增强占比</span></div>
          </div>
          <div className="stat-charts">
            <div className="stat-chart">
              <div className="stat-chart-title">总分趋势（旧 → 新）</div>
              {points ? (
                <svg viewBox="0 0 160 40" width="100%" height="44" preserveAspectRatio="none" role="img" aria-label="总分趋势折线图">
                  <polyline points={points} fill="none" stroke="var(--accent)" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
                </svg>
              ) : <p style={{ fontSize: 12, color: 'var(--muted)' }}>暂无数据</p>}
            </div>
            <div className="stat-chart">
              <div className="stat-chart-title">评级分布</div>
              {gradeDistList(stats.gradeDist).map((g) => (
                <div className="grade-row" key={g.grade}>
                  <span className="grade-letter" style={{ color: GRADE_COLOR[g.grade] }}>{g.grade}</span>
                  <div className="grade-bar"><div style={{ width: `${g.pct}%`, background: GRADE_COLOR[g.grade], opacity: 0.8 }} /></div>
                  <span className="grade-count">{g.count}</span>
                </div>
              ))}
            </div>
            {topTracks(stats.trackDist).length > 0 && (
              <div className="stat-chart">
                <div className="stat-chart-title">最常拆的赛道</div>
                {topTracks(stats.trackDist).map((t) => (
                  <div className="grade-row" key={t.track}>
                    <span className="grade-letter" style={{ color: 'var(--ink)', fontSize: 11 }}>{t.track}</span>
                    <div className="grade-bar"><div style={{ width: `${(t.count / stats.count) * 100}%`, background: 'var(--ink)', opacity: 0.7 }} /></div>
                    <span className="grade-count">{t.count}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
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
