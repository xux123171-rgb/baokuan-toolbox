import { useEffect, useState } from 'react'
import type { Report, Settings, ScoreResult, GeneratedBreakdown } from '../types'
import { scoreText } from '../lib/scoring'
import { aiAnalyze } from '../lib/analyzer'
import tracksData from '../data/tracks.json'
import breakdownsData from '../data/breakdowns.json'
import { saveReport, reportToMarkdown, downloadMarkdown } from '../lib/storage'
import { useToast } from '../lib/useToast'
import { cardColors, renderShareCard, downloadCard } from '../lib/sharecard'
import { checkCompliance, complianceLevelLabel, CATEGORY_LABELS } from '../lib/compliance'
import { estimateDuration, platformFit, platformStatusClass } from '../lib/platform'
import BatchWorkbench from './BatchWorkbench'
import CompareWorkbench from './CompareWorkbench'

const tracks = tracksData as any[]
const SAMPLES = [
  '别再天天练腹肌了，真相是减脂根本不靠卷腹。30天从0到10万粉，方法就三步。你是不是也遇到过这种情况？评论区聊聊。',
  '新手妈妈注意了，这条能帮你省下三千块。我踩过坑，千万别急着交定金。建议收藏，评论区说说你的经历。',
  '谁说涨粉要靠日更？我用3条视频推翻它。直到赔了两万，我才明白合同里那行字的分量。你觉得呢？',
]

const DIM_COLORS: Record<string, string> = {
  specificity: '#4d9bff', contrast: '#ff4d4f', emotion: '#ff7a45',
  curiosity: '#a06bff', value: '#35c88a', cta: '#f5c451',
}

export default function Workbench({ settings, onSaved, injectedText, onInjectedConsumed }: {
  settings: Settings
  onSaved: (r: Report[]) => void
  injectedText?: string
  onInjectedConsumed?: () => void
}) {
  const [input, setInput] = useState('')
  const [track, setTrack] = useState(tracks[0]?.name || '口播干货')
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<{ score: ScoreResult; breakdown: GeneratedBreakdown } | null>(null)
  const [aiUsed, setAiUsed] = useState(false)
  const [mode, setMode] = useState<'single' | 'batch' | 'compare'>('single')
  const { toast, show } = useToast()

  // 钩子工坊「送工作台评分」：接收文本并切回单条模式
  useEffect(() => {
    if (injectedText) {
      setInput(injectedText)
      setMode('single')
      onInjectedConsumed?.()
    }
  }, [injectedText, onInjectedConsumed])

  async function run() {
    if (input.trim().length < 8) { show('请至少输入 8 个字'); return }
    setLoading(true)
    const score = scoreText(input, settings.weights)
    const breakdown = await aiAnalyze(input, score, track, settings)
    setResult({ score, breakdown })
    setAiUsed(settings.useAI && !!settings.aiApiKey)
    setLoading(false)
    show('拆解完成')
  }

  function save() {
    if (!result) return
    const report: Report = {
      id: Date.now().toString(),
      createdAt: Date.now(),
      input: input.trim(),
      track,
      score: result.score,
      breakdown: result.breakdown,
      aiEnhanced: aiUsed,
    }
    onSaved(saveReport(report))
    show('已保存到我的报告')
  }

  function currentReport(id = '0'): Report {
    return {
      id, createdAt: Date.now(), input: input.trim(), track,
      score: result!.score, breakdown: result!.breakdown, aiEnhanced: aiUsed,
    }
  }

  async function copyAll() {
    if (!result) return
    try {
      await navigator.clipboard.writeText(reportToMarkdown(currentReport()))
      show('已复制完整报告')
    } catch { show('复制失败，请手动选择') }
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault()
      if (!loading) run()
    }
  }

  async function copyText(text: string, what: string) {
    try { await navigator.clipboard.writeText(text); show(`已复制${what}`) }
    catch { show('复制失败，请手动选择') }
  }

  /** 用 Canvas 把评分结果画成分享卡 PNG 并下载（跟随当前主题配色） */
  async function exportShareCard() {
    if (!result) return
    try {
      const isDark = document.documentElement.dataset.theme === 'dark'
      const blob = await renderShareCard(result.score, input.trim(), track, cardColors(isDark))
      downloadCard(blob, `爆款指数_${result.score.total}分_${new Date().toISOString().slice(0, 10)}.png`)
      show('分享卡已生成并下载')
    } catch { show('分享卡生成失败') }
  }

  return (
    <>
      <div className="mode-switch">
        <button className={mode === 'single' ? 'active' : ''} onClick={() => setMode('single')}>单条精拆{settings.useAI ? ' · AI' : ''}</button>
        <button className={mode === 'batch' ? 'active' : ''} onClick={() => setMode('batch')}>批量拆解 · 本地</button>
        <button className={mode === 'compare' ? 'active' : ''} onClick={() => setMode('compare')}>A/B 对比 · 本地</button>
      </div>

      {mode === 'batch' ? <BatchWorkbench settings={settings} onSaved={onSaved} />
        : mode === 'compare' ? <CompareWorkbench settings={settings} /> : (
      <>
      <div className="card">
        <div className="card-title"><span className="num">01</span> 输入你的文案</div>
        <label>粘贴一段短视频口播/文案（8 字以上）</label>
        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="例如：别再天天练腹肌了，真相是减脂根本不靠卷腹…"
        />
        <p style={{ fontSize: 11, color: 'var(--muted)', marginTop: 6 }}>
          提示：按 <kbd>Ctrl</kbd> / <kbd>⌘</kbd> + <kbd>Enter</kbd> 可快速开始拆解
        </p>
        {input.trim().length >= 8 && (
          <p style={{ fontSize: 11, color: 'var(--muted)', marginTop: 4 }}>
            实时统计：{estimateDuration(input).chars} 字 · 口播约 {estimateDuration(input).mmss}
          </p>
        )}
        <div className="row" style={{ marginTop: 14, alignItems: 'flex-end' }}>
          <div>
            <label>赛道</label>
            <select value={track} onChange={(e) => setTrack(e.target.value)}>
              {tracks.map((t) => <option key={t.id} value={t.name}>{t.name}</option>)}
            </select>
          </div>
          <button className="btn btn-ghost" onClick={() => setInput(SAMPLES[Math.floor(Math.random() * SAMPLES.length)])}>🎲 随机示例</button>
          <button className="btn btn-primary" onClick={run} disabled={loading}>
            {loading ? '拆解中…' : '⚡ 开始拆解'}
          </button>
        </div>
      </div>

      {result && (
        <>
          <div className="card">
            <div className="card-title"><span className="num">02</span> 爆款指数 · 可解释评分</div>
            <div className="score-hero">
              <div className="score-ring" style={{ '--pct': result.score.total } as any}>
                <div className="val">{result.score.total}</div>
                <div className="lbl">综合分</div>
              </div>
              <div className="score-meta">
                <h3>评级 {result.score.grade}　<span style={{ fontSize: 12, color: 'var(--muted)' }}>{aiUsed ? 'AI 增强' : '本地引擎'}</span></h3>
                <p>{result.score.summary}</p>
              </div>
            </div>
            <div style={{ marginTop: 22 }}>
              {result.score.dimensions.map((d) => (
                <div className="dim" key={d.key}>
                  <div className="dim-head">
                    <span>{d.label} <span style={{ color: 'var(--muted)' }}>({Math.round(d.weight * 100)}%)</span></span>
                    <span className="v">{d.score}</span>
                  </div>
                  <div className="dim-bar"><div className="dim-fill" style={{ width: `${d.score}%`, background: DIM_COLORS[d.key] }} /></div>
                  <div className="dim-evidence" title={d.tip}>{d.evidence[0]}</div>
                </div>
              ))}
            </div>
            {result.score.matched_hooks.length > 0 && (
              <div className="block" style={{ marginTop: 8 }}>
                <h4>命中的爆款公式</h4>
                <div className="dna-tags" style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  {result.score.matched_hooks.map((h) => <span key={h.id} className="chip active">{h.name}</span>)}
                </div>
              </div>
            )}
          </div>

          <div className="card">
            <div className="card-title"><span className="num">03</span> 拆解报告</div>
            <div className="block">
              <h4>钩子诊断 <button className="inline-copy" onClick={() => copyText(result.breakdown.hook, '钩子诊断')}>复制</button></h4>
              <p>{result.breakdown.hook}</p>
            </div>
            <div className="block">
              <h4>结构拆解 <button className="inline-copy" onClick={() => copyText(result.breakdown.structure.map((s, i) => `${i + 1}. ${s}`).join('\n'), '结构拆解')}>复制</button></h4>
              <ol>{result.breakdown.structure.map((s, i) => <li key={i}>{s}</li>)}</ol>
            </div>
            <div className="block"><h4>关键词锚点</h4><p>{result.breakdown.keywords.join(' / ')}</p></div>
            <div className="block">
              <h4>改编脚本 <button className="inline-copy" onClick={() => copyText(result.breakdown.rewrite, '改编脚本')}>复制</button></h4>
              <pre className="script">{result.breakdown.rewrite}</pre>
            </div>
            <div className="block">
              <h4>A/B 变体 <button className="inline-copy" onClick={() => copyText(result.breakdown.variants.map((v, i) => `变体${'ABC'[i] || i + 1}：${v}`).join('\n'), 'A/B 变体')}>复制</button></h4>
              <ol>{result.breakdown.variants.map((v, i) => <li key={i}>{v}</li>)}</ol>
            </div>
            <div className="block"><h4>屏幕文字建议</h4><ul>{result.breakdown.on_screen.map((s, i) => <li key={i}>{s}</li>)}</ul></div>
            <div className="block warn"><h4>翻车提醒</h4><p>{result.breakdown.reminder}</p></div>
            <div className="report-actions" style={{ marginTop: 16 }}>
              <button className="btn btn-primary" onClick={save}>保存报告</button>
              <button className="btn btn-ghost" onClick={copyAll}>复制完整报告</button>
              <button className="btn btn-ghost" onClick={() => result && downloadMarkdown(currentReport())}>下载 .md</button>
              <button className="btn btn-ghost" onClick={exportShareCard}>生成分享卡 PNG</button>
            </div>
          </div>

          <div className="card">
            <div className="card-title"><span className="num">04</span> 发布体检 · 合规与平台适配</div>
            {(() => {
              const compliance = checkCompliance(input.trim())
              const fits = platformFit(input.trim())
              return (
                <>
                  <div className="block">
                    <h4>合规体检 <span className={`chip ${compliance.level === 'clean' ? 'ok' : compliance.level === 'high' ? 'bad' : 'warn'}`} style={{ marginLeft: 8 }}>{complianceLevelLabel(compliance.level)}</span></h4>
                    <p>{compliance.summary}</p>
                    {compliance.hits.length > 0 && (
                      <div style={{ marginTop: 10, display: 'grid', gap: 8 }}>
                        {compliance.hits.map((h, i) => (
                          <div key={i} className="hook-card" style={{ padding: '10px 14px' }}>
                            <div style={{ fontSize: 13 }}>
                              <b>「{h.word}」</b>
                              <span className="chip" style={{ margin: '0 8px' }}>{CATEGORY_LABELS[h.category]}</span>
                              <span style={{ color: 'var(--muted)' }}>→ 建议改为：{h.suggestion}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                  <div className="block">
                    <h4>平台适配（按当前字数 {estimateDuration(input.trim()).chars} 字）</h4>
                    <div className="stat-grid" style={{ marginTop: 10 }}>
                      {fits.map((f) => (
                        <div key={f.platform} className="stat-item" style={{ textAlign: 'left' }}>
                          <div style={{ fontSize: 13, fontWeight: 600 }}>
                            {f.icon} {f.platform}
                            <span className={`chip ${platformStatusClass(f.status)}`} style={{ marginLeft: 8 }}>{f.statusLabel}</span>
                          </div>
                          <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 6 }}>{f.advice}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="block">
                    <h4>口播时长</h4>
                    <p>{estimateDuration(input.trim()).chars} 字，按 250 字/分钟估算，口播约 <b>{estimateDuration(input.trim()).mmss}</b>（含句末停顿）。抖音建议控制在 1 分钟内，超时优先砍中段铺垫。</p>
                  </div>
                </>
              )
            })()}
          </div>
        </>
      )}

      {!result && (
        <div className="card empty">
          <div className="big">⚡</div>
          <p>贴一段文案，点「开始拆解」——立刻得到钩子诊断、6 维评分、结构拆解、改编脚本和 A/B 变体。</p>
          <p style={{ fontSize: 12, marginTop: 10 }}>
            案例库已有 {breakdownsData.length} 条深度拆解 · 点右上角「随机示例」可一键体验
          </p>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
      </>
      )}
    </>
  )
}
