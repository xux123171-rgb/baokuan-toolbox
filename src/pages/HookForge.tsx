import { useMemo, useState } from 'react'
import { generateHooks, HOOKS, HOOK_CATEGORIES, type GeneratedHook } from '../lib/hookforge'
import { useToast } from '../lib/useToast'

const DEFAULT_COUNT = 12

export default function HookForge({ onSendToWorkbench }: {
  onSendToWorkbench: (text: string) => void
}) {
  const [topic, setTopic] = useState('')
  const [category, setCategory] = useState('全部')
  const [hooks, setHooks] = useState<GeneratedHook[]>([])
  const [count, setCount] = useState(DEFAULT_COUNT)
  const { toast, show } = useToast()

  // 类别筛选只影响"公式浏览"区；生成区始终覆盖全类别（按质量分取前 N）
  const formulaList = useMemo(() => {
    const list = category === '全部' ? HOOKS : HOOKS.filter((h) => h.category === category)
    return list
  }, [category])

  function run() {
    const t = topic.trim()
    if (!t) { show('先填一个主题词，比如「健身」「副业」「育儿」'); return }
    setHooks(generateHooks(t, count))
    show(`已用「${t}」生成 ${Math.min(count, HOOKS.length)} 条钩子，可重掷换一批`)
  }

  function reroll() {
    if (!topic.trim()) return
    setHooks(generateHooks(topic.trim(), count))
    show('已重掷一批')
  }

  async function copyOne(text: string) {
    try { await navigator.clipboard.writeText(text); show('已复制钩子') }
    catch { show('复制失败，请手动选择') }
  }

  return (
    <>
      <div className="card">
        <div className="card-title"><span className="num">01</span> 输入主题，批量生成钩子</div>
        <p style={{ fontSize: 13, color: 'var(--muted)', marginBottom: 14 }}>
          基于内置的 {HOOKS.length} 条爆款钩子公式，把你的主题词填进模板，本地生成、秒出、无需联网。
          生成后可一键送去工作台打分。
        </p>
        <div className="row" style={{ alignItems: 'flex-end' }}>
          <div style={{ flex: 1 }}>
            <label>主题词（越具体越好）</label>
            <input
              type="text" value={topic}
              onChange={(e) => setTopic(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') run() }}
              placeholder="例如：健身 / 副业变现 / 新手育儿 / 学英语"
            />
          </div>
          <div>
            <label>生成条数</label>
            <select value={count} onChange={(e) => setCount(Number(e.target.value))}>
              <option value={6}>6 条</option>
              <option value={12}>12 条</option>
              <option value={20}>20 条</option>
              <option value={39}>全部 {HOOKS.length} 条</option>
            </select>
          </div>
          <button className="btn btn-ghost" onClick={reroll} disabled={!hooks.length}>🎲 重掷一批</button>
          <button className="btn btn-primary" onClick={run}>⚡ 生成钩子</button>
        </div>
      </div>

      {hooks.length > 0 && (
        <div className="card">
          <div className="card-title"><span className="num">02</span> 生成结果 <span className="count-tag">{hooks.length} 条</span></div>
          <div className="forge-grid">
            {hooks.map((h, i) => (
              <div className="hook-card" key={`${h.formula.id}-${i}`}>
                <div className="hook-card-head">
                  <span className="chip active">{h.formula.category}</span>
                  <span className="score-hint">公式质量 {h.formula.score_base}</span>
                </div>
                <p className="hook-text">{h.text}</p>
                <div className="hook-meta">
                  <span>🖥 屏幕文字：{h.formula.on_screen}</span>
                  <span>⚠ 翻车点：{h.formula.trap}</span>
                </div>
                <p className="hook-example">原版示例：{h.formula.example}</p>
                <div className="report-actions">
                  <button className="btn btn-ghost btn-sm" onClick={() => copyOne(h.text)}>复制</button>
                  <button className="btn btn-ghost btn-sm" onClick={() => onSendToWorkbench(h.text)}>送工作台评分 →</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {!hooks.length && (
        <div className="card empty">
          <div className="big">🪝</div>
          <p>填一个主题词，{HOOKS.length} 条公式帮你把「想拍什么」变成「开口第一句」。</p>
        </div>
      )}

      <div className="card">
        <div className="card-title"><span className="num">03</span> 公式库浏览 <span className="count-tag">{HOOKS.length} 条 / {HOOK_CATEGORIES.length} 类</span></div>
        <div className="chips">
          <button className={`chip ${category === '全部' ? 'active' : ''}`} onClick={() => setCategory('全部')}>全部</button>
          {HOOK_CATEGORIES.map((c) => (
            <button key={c} className={`chip ${category === c ? 'active' : ''}`} onClick={() => setCategory(c)}>{c}</button>
          ))}
        </div>
        <div className="formula-list">
          {formulaList.map((f) => (
            <div className="formula-item" key={f.id}>
              <div className="formula-head">
                <b>{f.name}</b>
                <span className="score-hint">基础分 {f.score_base} · {f.pattern_type === 'opening' ? '开头' : f.pattern_type === 'mid' ? '中段' : '结尾'}</span>
              </div>
              <p className="hook-text">{f.template}</p>
              <p className="hook-example">示例：{f.example}</p>
              <div className="hook-meta"><span>适用：{f.best_for}</span><span>⚠ {f.trap}</span></div>
            </div>
          ))}
        </div>
      </div>
      {toast && <div className="toast">{toast}</div>}
    </>
  )
}
