import { useState } from 'react'
import type { Report, Settings, ScoreResult, GeneratedBreakdown } from '../types'
import { scoreText } from '../lib/scoring'
import { localAnalyze } from '../lib/analyzer'
import tracksData from '../data/tracks.json'
import { saveReport, reportToMarkdown, downloadTextFile } from '../lib/storage'
import { batchToCsvWithBom, type CsvRow } from '../lib/csv'
import { useToast } from '../lib/useToast'
import { checkCompliance, complianceLevelLabel } from '../lib/compliance'
import { estimateDuration } from '../lib/platform'

const tracks = tracksData as any[]
const MAX = 20
const SAMPLE_BATCH = [
  '别再天天练腹肌了，真相是减脂根本不靠卷腹。30天从0到10万粉，方法就三步。',
  '新手妈妈注意了，这条能帮你省下三千块。我踩过坑，千万别急着交定金。',
  '谁说涨粉要靠日更？我用3条视频推翻它。直到赔了两万，我才明白合同里那行字的分量。',
  '30岁还没存款的人，不是不努力，是没选对赛道。看完这条，少走五年弯路。',
].join('\n')

interface BatchItem {
  id: string
  text: string
  score: ScoreResult
  breakdown: GeneratedBreakdown
  expanded: boolean
}

function toReport(item: BatchItem, track: string, idx: number): Report {
  return {
    id: `${Date.now()}-${idx}`,
    createdAt: Date.now(),
    input: item.text,
    track,
    score: item.score,
    breakdown: item.breakdown,
    aiEnhanced: false,
  }
}

export default function BatchWorkbench({ settings, onSaved }: {
  settings: Settings
  onSaved: (r: Report[]) => void
}) {
  const [input, setInput] = useState('')
  const [track, setTrack] = useState(tracks[0]?.name || '口播干货')
  const [items, setItems] = useState<BatchItem[]>([])
  const [loading, setLoading] = useState(false)
  const { toast, show } = useToast()

  const lineCount = input.split(/\n+/).map((s) => s.trim()).filter((s) => s.length >= 8).length

  function run() {
    const lines = input.split(/\n+/).map((s) => s.trim()).filter((s) => s.length >= 8)
    if (lines.length === 0) { show('请至少输入一条 8 字以上的文案（每行一条）'); return }
    if (lines.length > MAX) { show(`一次最多 ${MAX} 条，请分批拆解`); return }
    setLoading(true)
    // 批量走本地引擎：快、离线可用、不消耗 AI 额度。AI 精拆留给单条模式。
    const results: BatchItem[] = lines.map((text, i) => {
      const score = scoreText(text, settings.weights)
      const breakdown = localAnalyze(text, score, track)
      return { id: `${Date.now()}-${i}`, text, score, breakdown, expanded: false }
    })
    results.sort((a, b) => b.score.total - a.score.total)
    setItems(results)
    setLoading(false)
    show(`已拆解 ${results.length} 条，按分数排序`)
  }

  function toggle(id: string) {
    setItems((prev) => prev.map((it) => it.id === id ? { ...it, expanded: !it.expanded } : it))
  }

  function saveAll() {
    if (!items.length) return
    let latest: Report[] = []
    items.forEach((it, i) => { latest = saveReport(toReport(it, track, i)) })
    onSaved(latest)
    show(`已保存 ${items.length} 条到我的报告`)
  }

  function buildMarkdown(): string {
    const dims = items[0].score.dimensions.map((d) => d.label).join(' / ')
    const header = `# 批量爆款拆解（${items.length} 条）\n\n> 赛道：${track}　评分维度：${dims}　生成时间：${new Date().toLocaleString('zh-CN')}\n\n`
    const body = items.map((it, i) => `---\n\n## ${i + 1}. [${it.score.total}分 ${it.score.grade}] ${it.text.slice(0, 40)}\n\n${reportToMarkdown(toReport(it, track, i))}`).join('\n\n')
    return header + body
  }

  async function exportAll() {
    if (!items.length) return
    try {
      await navigator.clipboard.writeText(buildMarkdown())
      show('已复制全部报告为 Markdown')
    } catch { show('复制失败，请手动选择') }
  }

  function downloadAll() {
    if (!items.length) return
    downloadTextFile(buildMarkdown(), `批量爆款拆解_${items.length}条_${new Date().toISOString().slice(0, 10)}.md`)
    show('已下载 .md 文件')
  }

  /** 导出 CSV（带 UTF-8 BOM，Excel 打开中文不乱码），方便做数据透视或二次分析 */
  function downloadCsv() {
    if (!items.length) return
    const rows: CsvRow[] = items.map((it, i) => {
      const compliance = checkCompliance(it.text)
      return {
        index: i + 1,
        text: it.text,
        total: it.score.total,
        grade: it.score.grade,
        dims: it.score.dimensions.map((d) => ({ label: d.label, score: d.score })),
        duration: estimateDuration(it.text).mmss,
        compliance: complianceLevelLabel(compliance.level),
      }
    })
    downloadTextFile(batchToCsvWithBom(rows), `批量爆款拆解_${items.length}条_${new Date().toISOString().slice(0, 10)}.csv`, 'text/csv;charset=utf-8')
    show('已下载 .csv 文件')
  }

  const scores = items.map((it) => it.score.total)
  const avg = scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : 0
  const best = scores.length ? Math.max(...scores) : 0
  const worst = scores.length ? Math.min(...scores) : 0

  return (
    <>
      <div className="card">
        <div className="card-title"><span className="num">01</span> 批量输入文案</div>
        <p style={{ fontSize: 12, color: 'var(--muted)', marginBottom: 12 }}>
          每行一条文案，一次最多 {MAX} 条。批量使用<b style={{ color: 'var(--text)' }}>本地引擎</b>（快速、不耗 AI 额度），结果自动按爆款指数排序；需要 AI 精拆请用「单条拆解」。
        </p>
        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={'每行一条，例如：\n别再天天练腹肌了，真相是…\n新手妈妈注意了，这条能帮你…'}
          style={{ minHeight: 150 }}
        />
        <div className="row" style={{ marginTop: 14, alignItems: 'flex-end' }}>
          <div>
            <label>统一赛道</label>
            <select value={track} onChange={(e) => setTrack(e.target.value)}>
              {tracks.map((t) => <option key={t.id} value={t.name}>{t.name}</option>)}
            </select>
          </div>
          <button className="btn btn-ghost" onClick={() => setInput(SAMPLE_BATCH)}>填入示例</button>
          <button className="btn btn-ghost" onClick={() => setInput('')}>清空</button>
          <button className="btn btn-primary" onClick={run} disabled={loading}>
            {loading ? '拆解中…' : `⚡ 批量拆解${lineCount ? `（${lineCount} 条）` : ''}`}
          </button>
        </div>
      </div>

      {items.length > 0 && (
        <>
          <div className="batch-stats">
            <div><span className="bs-val">{items.length}</span><span className="bs-lbl">拆解条数</span></div>
            <div><span className="bs-val">{avg}</span><span className="bs-lbl">平均分</span></div>
            <div><span className="bs-val best">{best}</span><span className="bs-lbl">最高分</span></div>
            <div><span className="bs-val worst">{worst}</span><span className="bs-lbl">最低分</span></div>
          </div>

          <div className="card">
            <div className="card-title">
              <span className="num">02</span> 拆解结果（按分数排序）
              <span style={{ marginLeft: 'auto', display: 'flex', gap: 8 }}>
                <button className="btn btn-ghost btn-sm" onClick={exportAll}>复制全部</button>
                <button className="btn btn-ghost btn-sm" onClick={downloadAll}>下载 .md</button>
                <button className="btn btn-ghost btn-sm" onClick={downloadCsv}>导出 CSV</button>
                <button className="btn btn-primary btn-sm" onClick={saveAll}>全部保存</button>
              </span>
            </div>
            <div className="batch-list">
              {items.map((it, i) => (
                <div className={`batch-item ${it.expanded ? 'open' : ''}`} key={it.id}>
                  <div className="batch-row" onClick={() => toggle(it.id)}>
                    <span className="batch-rank">{i + 1}</span>
                    <span className={`batch-score ${it.score.total >= 68 ? 'hi' : it.score.total >= 55 ? 'mid' : 'low'}`}>{it.score.total}</span>
                    <span className="batch-grade">{it.score.grade}</span>
                    <span className="batch-text">{it.text}</span>
                    <span className="batch-meta">{estimateDuration(it.text).mmss}</span>
                    <span className="batch-toggle">{it.expanded ? '收起 ▲' : '展开 ▼'}</span>
                  </div>
                  {it.expanded && (
                    <div className="batch-detail">
                      <div className="block"><h4>发布体检 <span className={`chip ${checkCompliance(it.text).level === 'clean' ? 'ok' : checkCompliance(it.text).level === 'high' ? 'bad' : 'warn'}`}>{complianceLevelLabel(checkCompliance(it.text).level)}</span></h4>
                        <p>{checkCompliance(it.text).hits.length === 0 ? '未命中风险词库' : checkCompliance(it.text).hits.map((h) => `「${h.word}」→ ${h.suggestion}`).join('；')}</p>
                      </div>
                      <div className="block"><h4>钩子诊断</h4><p>{it.breakdown.hook}</p></div>
                      <div className="block"><h4>结构拆解</h4><ol>{it.breakdown.structure.map((s, j) => <li key={j}>{s}</li>)}</ol></div>
                      <div className="block"><h4>改编脚本</h4><pre className="script">{it.breakdown.rewrite}</pre></div>
                      <div className="block"><h4>A/B 变体</h4><ol>{it.breakdown.variants.map((v, j) => <li key={j}>{v}</li>)}</ol></div>
                      <div className="block" style={{ borderColor: 'rgba(255,122,69,.5)' }}><h4>⚠️ 翻车提醒</h4><p>{it.breakdown.reminder}</p></div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </>
      )}
      {toast && <div className="toast">{toast}</div>}
    </>
  )
}
