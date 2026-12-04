import { useState } from 'react'
import breakdownsData from '../data/breakdowns.json'
import tracksData from '../data/tracks.json'
import type { Breakdown } from '../types'
import { loadFavorites, toggleFavorite } from '../lib/storage'
import { useToast } from '../lib/useToast'

const breakdowns = breakdownsData as Breakdown[]
const tracks = tracksData as any[]

const PAGE_SIZE = 12

export default function Library() {
  const [filter, setFilter] = useState('全部')
  const [query, setQuery] = useState('')
  const [detail, setDetail] = useState<Breakdown | null>(null)
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE)
  const [favs, setFavs] = useState<string[]>(() => loadFavorites())
  const { toast, show } = useToast()

  const favSet = new Set(favs)

  function star(id: string) {
    const next = toggleFavorite(id)
    setFavs(next)
    show(favSet.has(id) ? '已取消收藏' : '已加入收藏')
  }

  const filtered = breakdowns.filter((b) => {
    const matchTrack = filter === '全部' ? true
      : filter === '★ 已收藏' ? favSet.has(b.id)
      : b.track === filter
    const matchQuery = !query || (b.title + b.hook + b.dna?.keywords?.join('')).toLowerCase().includes(query.toLowerCase())
    return matchTrack && matchQuery
  })
  const visible = filtered.slice(0, visibleCount)

  function selectTrack(name: string) { setFilter(name); setVisibleCount(PAGE_SIZE) }
  function onQuery(v: string) { setQuery(v); setVisibleCount(PAGE_SIZE) }

  return (
    <>
      <div className="card">
        <div className="card-title">搜索与筛选 <span style={{ color: 'var(--muted)', fontWeight: 400, fontSize: 12 }}>共 {breakdowns.length} 条深度拆解</span></div>
        <input type="text" value={query} onChange={(e) => onQuery(e.target.value)} placeholder="搜索标题、钩子、关键词…" />
        <div className="chips" style={{ marginTop: 14 }}>
          <button className={`chip ${filter === '全部' ? 'active' : ''}`} onClick={() => selectTrack('全部')}>全部</button>
          <button className={`chip ${filter === '★ 已收藏' ? 'active' : ''}`} onClick={() => selectTrack('★ 已收藏')}>★ 已收藏 {favs.length > 0 ? `(${favs.length})` : ''}</button>
          {tracks.map((t) => <button key={t.id} className={`chip ${filter === t.name ? 'active' : ''}`} onClick={() => selectTrack(t.name)}>{t.name}</button>)}
        </div>
      </div>

      {detail ? (
        <div className="card">
          <div className="card-title">
            <button className="btn btn-ghost btn-sm" onClick={() => setDetail(null)}>← 返回</button>
            <span style={{ marginLeft: 8 }}>{detail.title}</span>
          </div>
          <div className="block"><h4>钩子点</h4><p><b>{detail.dna?.hook_point?.time}</b> · {detail.dna?.hook_point?.technique} — {detail.dna?.hook_point?.text}</p></div>
          <div className="block">
            <h4>逐镜拆解（Viral DNA）</h4>
            <ol>{detail.dna?.beats?.map((b: any, i: number) => <li key={i}><b>{b.time} · {b.role}</b>：{b.action}</li>)}</ol>
          </div>
          <div className="block"><h4>关键词锚点</h4><div className="dna-tags">{detail.dna?.keywords?.map((k, i) => <span key={i}>{k}</span>)}</div></div>
          <div className="block"><h4>情绪曲线</h4><p>{detail.dna?.emotion_curve}</p></div>
          <div className="block"><h4>转化逻辑</h4><p>{detail.dna?.conversion}</p></div>
          <div className="block"><h4>关键句</h4><p>{detail.transcript_key}</p></div>
          <div className="block"><h4>可复制角度</h4><ul>{detail.replicate_angles.map((a, i) => <li key={i}>{a}</li>)}</ul></div>
          <div className="block"><h4>执行清单</h4><ol>{detail.todo.map((t, i) => <li key={i}>{t}</li>)}</ol></div>
          <div className="block"><h4>高赞评论洞察</h4><ul>{detail.comments.map((c, i) => <li key={i}>{c}</li>)}</ul></div>
        </div>
      ) : (
        <div className="grid">
          {visible.map((b) => (
            <div className="case-card" key={b.id} onClick={() => setDetail(b)} style={{ cursor: 'pointer' }}>
              <button
                className={`fav-star ${favSet.has(b.id) ? 'on' : ''}`}
                title={favSet.has(b.id) ? '取消收藏' : '收藏'}
                onClick={(e) => { e.stopPropagation(); star(b.id) }}
              >★</button>
              <span className="track-tag">{b.track}</span>
              <h3>{b.title}</h3>
              <p className="hook-line">{b.hook}</p>
              <div className="dna-tags">
                {b.dna?.hook_point && <span>技法：{b.dna.hook_point.technique}</span>}
                {b.dna?.keywords?.slice(0, 3).map((k, i) => <span key={i}>{k}</span>)}
              </div>
              <div style={{ marginTop: 12, display: 'flex', justifyContent: 'space-between', fontSize: 11, color: 'var(--muted)' }}>
                <span>质量分 {b.score}</span><span>查看详情 →</span>
              </div>
            </div>
          ))}
        </div>
      )}
      {!detail && visibleCount < filtered.length && (
        <div style={{ textAlign: 'center', marginTop: 20 }}>
          <button className="btn btn-ghost" onClick={() => setVisibleCount((c) => c + PAGE_SIZE)}>
            加载更多（已显示 {visible.length} / {filtered.length}）
          </button>
        </div>
      )}
      {filtered.length === 0 && !detail && <div className="card empty"><div className="big">🔍</div><p>没有匹配的案例，换个关键词试试</p></div>}
      {toast && <div className="toast">{toast}</div>}
    </>
  )
}
