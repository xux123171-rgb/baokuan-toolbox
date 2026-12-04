import { useState } from 'react'
import type { Settings } from '../types'
import { compareTexts, type CompareResult } from '../lib/compare'
import tracksData from '../data/tracks.json'
import { useToast } from '../lib/useToast'

const tracks = tracksData as any[]

const SAMPLE_PAIR: [string, string] = [
  '别再天天练腹肌了，真相是减脂根本不靠卷腹。30天从0到10万粉，方法就三步。',
  '今天聊聊腹肌训练的一些常见误区，比如卷腹其实对减脂帮助不大，大家可以了解一下。',
]

const DIM_COLORS: Record<string, string> = {
  specificity: '#4d9bff', contrast: '#b3361e', emotion: '#ff7a45',
  curiosity: '#a06bff', value: '#2f6b4f', cta: '#a07d1e',
}

export default function CompareWorkbench({ settings }: { settings: Settings }) {
  const [textA, setTextA] = useState('')
  const [textB, setTextB] = useState('')
  const [track, setTrack] = useState(tracks[0]?.name || '口播干货')
  const [result, setResult] = useState<CompareResult | null>(null)
  const { toast, show } = useToast()

  function run() {
    if (textA.trim().length < 8 || textB.trim().length < 8) { show('两段文案都至少要 8 个字'); return }
    setResult(compareTexts(textA.trim(), textB.trim(), settings.weights))
    show('对比完成（本地引擎）')
  }

  async function copyVerdict() {
    if (!result) return
    const md = [
      `# A/B 对比结论`,
      ``,
      `> 赛道：${track}　生成时间：${new Date().toLocaleString('zh-CN')}`,
      ``,
      `## A 版（${result.a.total} 分 ${result.a.grade}）`,
      textA.trim(),
      ``,
      `## B 版（${result.b.total} 分 ${result.b.grade}）`,
      textB.trim(),
      ``,
      `## 逐维度对比`,
      ...result.dims.map((d) => `- ${d.label}：A ${d.aScore} / B ${d.bScore}（差 ${d.diff > 0 ? '+' : ''}${d.diff}，${d.better === 'tie' ? '平' : d.better === 'a' ? 'A 优' : 'B 优'}）`),
      ``,
      `## 结论`,
      `${result.winner === 'tie' ? '平手' : result.winner === 'a' ? 'A 版胜出' : 'B 版胜出'}（差 ${Math.abs(result.delta)} 分）`,
      result.advice,
    ].join('\n')
    try { await navigator.clipboard.writeText(md); show('对比结论已复制') }
    catch { show('复制失败，请手动选择') }
  }

  const gradeColor = (g: string) => ({ S: 'var(--gold)', A: 'var(--forest)', B: 'var(--blue)', C: 'var(--accent)', D: 'var(--muted)' }[g] || 'var(--ink)')

  return (
    <>
      <div className="card">
        <div className="card-title"><span className="num">01</span> 两段文案并排输入</div>
        <p style={{ fontSize: 13, color: 'var(--muted)', marginBottom: 14 }}>
          同一个选题写了两版开头？贴进来逐维度比一比：本地引擎评分，谁强谁弱、差在哪个维度，一目了然。
        </p>
        <div className="compare-inputs">
          <div>
            <label>A 版文案</label>
            <textarea value={textA} onChange={(e) => setTextA(e.target.value)} placeholder="第一版…" />
          </div>
          <div className="compare-vs">VS</div>
          <div>
            <label>B 版文案</label>
            <textarea value={textB} onChange={(e) => setTextB(e.target.value)} placeholder="第二版…" />
          </div>
        </div>
        <div className="row" style={{ marginTop: 14, alignItems: 'flex-end' }}>
          <div>
            <label>赛道</label>
            <select value={track} onChange={(e) => setTrack(e.target.value)}>
              {tracks.map((t) => <option key={t.id} value={t.name}>{t.name}</option>)}
            </select>
          </div>
          <button className="btn btn-ghost" onClick={() => { setTextA(SAMPLE_PAIR[0]); setTextB(SAMPLE_PAIR[1]) }}>🎲 示例对比</button>
          <button className="btn btn-primary" onClick={run}>⚖ 开始对比</button>
        </div>
      </div>

      {result && (
        <div className="card">
          <div className="card-title"><span className="num">02</span> 对比结果</div>
          <div className={`verdict ${result.winner}`}>
            {result.winner === 'tie'
              ? `⚖ 平手 · 总分差 ${Math.abs(result.delta)} 分`
              : `${result.winner === 'a' ? 'A' : 'B'} 版胜出 · 领先 ${Math.abs(result.delta)} 分`}
          </div>
          <div className="compare-scoreboard">
            {(['a', 'b'] as const).map((side) => {
              const r = side === 'a' ? result.a : result.b
              return (
                <div className={`scoreboard-item ${result.winner === side ? 'winner' : ''}`} key={side}>
                  <span className="side-tag">{side.toUpperCase()} 版</span>
                  <span className="scoreboard-total">{r.total}</span>
                  <span className="grade" style={{ color: gradeColor(r.grade) }}>{r.grade}</span>
                  {result.winner === side && <span className="winner-mark">🏆 胜</span>}
                </div>
              )
            })}
          </div>
          <div style={{ marginTop: 20 }}>
            {result.dims.map((d) => (
              <div className="dim" key={d.key}>
                <div className="dim-head">
                  <span>{d.label}</span>
                  <span className="v">{d.aScore} <span style={{ color: 'var(--muted)' }}>vs</span> {d.bScore}</span>
                </div>
                <div className="compare-bars">
                  <div className="compare-bar">
                    <div className="dim-fill" style={{ width: `${d.aScore}%`, background: DIM_COLORS[d.key] }} />
                  </div>
                  <div className="compare-bar">
                    <div className="dim-fill" style={{ width: `${d.bScore}%`, background: DIM_COLORS[d.key], opacity: 0.55 }} />
                  </div>
                </div>
                <div className="dim-evidence">
                  {d.better === 'tie' ? '两版持平' : `${d.better === 'a' ? 'A' : 'B'} 版高 ${Math.abs(d.diff)} 分`}
                </div>
              </div>
            ))}
          </div>
          <div className="block verdict-advice"><p>{result.advice}</p></div>
          <div className="report-actions" style={{ marginTop: 16 }}>
            <button className="btn btn-primary" onClick={copyVerdict}>复制对比结论</button>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </>
  )
}
