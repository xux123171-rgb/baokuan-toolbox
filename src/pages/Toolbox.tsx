import { useMemo, useState } from 'react'
import { splitBeats, beatsDiagnosis, beatsTotal } from '../lib/beats'
import { generateTitles } from '../lib/titles'
import { recommendTags, tagsToLine, TAG_TRACKS } from '../lib/tags'
import { TIMINGS, nextWindows, timingIntro } from '../lib/timing'
import { estimateFunnel, FUNNEL_PLATFORMS } from '../lib/funnel'
import { generateTopics } from '../lib/topics'
import { toSpoken } from '../lib/colloquial'
import tracksData from '../data/tracks.json'
import { useToast } from '../lib/useToast'

const tracks = tracksData as Array<{ id: string; name: string }>

const ROLE_COLORS: Record<string, string> = {
  '钩子': 'var(--accent)',
  '收尾 CTA': 'var(--accent)',
  '收尾': 'var(--accent)',
  '干货点': 'var(--blue)',
  '转折/故事': 'var(--violet)',
  '提问': 'var(--violet)',
  '互动': 'var(--gold)',
  '铺垫': 'var(--muted)',
}

type ToolKey = 'beats' | 'titles' | 'tags' | 'topics' | 'timing' | 'funnel' | 'spoken'

const TOOLS: { key: ToolKey; icon: string; name: string; desc: string }[] = [
  { key: 'beats', icon: '🎬', name: '脚本节拍器', desc: '按句切成节拍，自动标时间轴与结构角色，给节奏诊断' },
  { key: 'titles', icon: '🏷', name: '标题工坊', desc: '12 条标题公式生成候选，自带小红书 20 字长度体检' },
  { key: 'tags', icon: '#️⃣', name: '话题标签推荐', desc: '按赛道 + 文案关键词推荐话题标签，一键复制' },
  { key: 'topics', icon: '💡', name: '选题灵感', desc: '10 条选题公式 × 赛道落点词典，解决「今天拍什么」' },
  { key: 'timing', icon: '🕐', name: '发布时间参考', desc: '四平台经验时段表 + 按当前时间算下一个推荐窗口' },
  { key: 'funnel', icon: '📊', name: '数据漏斗估算', desc: '输入播放量，按行业基准估完播/赞/评/藏/粉三档区间' },
  { key: 'spoken', icon: '🎙', name: '口播化改写', desc: '书面腔转口播腔：词典替换 + 长句拆分建议 + 口语化评分' },
]

export default function Toolbox() {
  const [tool, setTool] = useState<ToolKey>('beats')
  const { toast, show } = useToast()

  async function copyText(text: string, what: string) {
    try { await navigator.clipboard.writeText(text); show(`已复制${what}`) }
    catch { show('复制失败，请手动选择') }
  }

  return (
    <>
      <div className="mode-switch">
        {TOOLS.map((t) => (
          <button key={t.key} className={tool === t.key ? 'active' : ''} onClick={() => setTool(t.key)}>
            {t.icon} {t.name}
          </button>
        ))}
      </div>

      <div className="card">
        <p style={{ fontSize: 13, color: 'var(--muted)' }}>
          🧰 工具箱：{TOOLS.find((t) => t.key === tool)?.desc}。全部本地计算、离线可用，与拆解工作台共用同一套设计系统。
        </p>
      </div>

      {tool === 'beats' && <BeatsTool copyText={copyText} />}
      {tool === 'titles' && <TitlesTool copyText={copyText} />}
      {tool === 'tags' && <TagsTool copyText={copyText} />}
      {tool === 'topics' && <TopicsTool copyText={copyText} />}
      {tool === 'timing' && <TimingTool />}
      {tool === 'funnel' && <FunnelTool />}
      {tool === 'spoken' && <SpokenTool copyText={copyText} />}

      {toast && <div className="toast">{toast}</div>}
    </>
  )
}

function BeatsTool({ copyText }: { copyText: (t: string, w: string) => void }) {
  const [input, setInput] = useState('')
  const beats = useMemo(() => (input.trim().length >= 8 ? splitBeats(input) : []), [input])
  const total = beatsTotal(beats)

  function exportText() {
    const lines = beats.map((b) => `${b.time}　[${b.role}]　${b.text.replace(/\n/g, ' ')}\n　　↳ ${b.note}`)
    return `# 脚本节拍表\n\n总时长约 ${total} 秒\n\n${lines.join('\n\n')}\n\n## 节奏诊断\n\n${beatsDiagnosis(beats)}`
  }

  return (
    <div className="card">
      <div className="card-title"><span className="num">01</span> 贴入口播脚本</div>
      <textarea
        value={input}
        onChange={(e) => setInput(e.target.value)}
        placeholder="粘贴完整口播脚本，例如：\n别再天天练腹肌了，真相是减脂根本不靠卷腹。\n30天从0到10万粉，方法就三步。\n第一步，先算热量缺口…\n觉得有用的话，评论区扣 1。"
        style={{ minHeight: 120 }}
      />
      {beats.length > 0 && (
        <>
          <div className="batch-stats" style={{ marginTop: 14 }}>
            <div><span className="bs-val">{beats.length}</span><span className="bs-lbl">节拍数</span></div>
            <div><span className="bs-val">{total}s</span><span className="bs-lbl">总时长</span></div>
          </div>
          <div style={{ marginTop: 14, display: 'grid', gap: 8 }}>
            {beats.map((b) => (
              <div key={b.index} className="hook-card" style={{ padding: '10px 14px' }}>
                <div style={{ display: 'flex', gap: 10, alignItems: 'baseline' }}>
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: 12, color: 'var(--muted)', flexShrink: 0 }}>{b.time}</span>
                  <span className="chip" style={{ borderColor: ROLE_COLORS[b.role], color: ROLE_COLORS[b.role], flexShrink: 0 }}>{b.role}</span>
                  <span style={{ fontSize: 14 }}>{b.text}</span>
                </div>
                <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 6 }}>↳ {b.note}</div>
              </div>
            ))}
          </div>
          <div className="block" style={{ marginTop: 14 }}>
            <h4>节奏诊断</h4>
            <p>{beatsDiagnosis(beats)}</p>
          </div>
          <div className="row" style={{ marginTop: 12 }}>
            <button className="btn btn-primary" onClick={() => copyText(exportText(), '节拍表')}>复制节拍表</button>
          </div>
        </>
      )}
    </div>
  )
}

function TitlesTool({ copyText }: { copyText: (t: string, w: string) => void }) {
  const [topic, setTopic] = useState('')
  const titles = useMemo(() => (topic.trim() ? generateTitles(topic) : []), [topic])

  return (
    <div className="card">
      <div className="card-title"><span className="num">01</span> 输入主题词</div>
      <input
        type="text"
        value={topic}
        onChange={(e) => setTopic(e.target.value)}
        placeholder="例如：健身 / 考研 / 存钱 / 做饭"
        style={{ width: '100%' }}
      />
      {titles.length > 0 && (
        <>
          <div style={{ marginTop: 14, display: 'grid', gap: 8 }}>
            {titles.map((t) => (
              <div key={t.formula.id} className="hook-card" style={{ padding: '10px 14px' }}>
                <div style={{ display: 'flex', gap: 10, alignItems: 'baseline', flexWrap: 'wrap' }}>
                  <span className="chip" style={t.tooLong ? { borderColor: 'var(--accent)', color: 'var(--accent)' } : { borderColor: 'var(--forest)', color: 'var(--forest)' }}>
                    {t.len} 字{t.tooLong ? ' · 超小红书 20 字限' : ' · 合规'}
                  </span>
                  <b style={{ fontSize: 14 }}>{t.text}</b>
                  <button className="inline-copy" style={{ marginLeft: 'auto' }} onClick={() => copyText(t.text, '标题')}>复制</button>
                </div>
                <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 6 }}>公式：{t.formula.name} · 适合{t.formula.best_for}</div>
              </div>
            ))}
          </div>
          <div className="row" style={{ marginTop: 12 }}>
            <button className="btn btn-primary" onClick={() => copyText(titles.map((t) => `[${t.formula.name}] ${t.text}`).join('\n'), '全部标题')}>复制全部</button>
          </div>
        </>
      )}
    </div>
  )
}

function TagsTool({ copyText }: { copyText: (t: string, w: string) => void }) {
  const [input, setInput] = useState('')
  const [track, setTrack] = useState(tracks[0]?.name || TAG_TRACKS[0])
  const picks = useMemo(() => recommendTags(input, track), [input, track])

  return (
    <div className="card">
      <div className="card-title"><span className="num">01</span> 选赛道、贴文案</div>
      <div className="row" style={{ marginBottom: 12 }}>
        <div>
          <label>赛道</label>
          <select value={track} onChange={(e) => setTrack(e.target.value)}>
            {tracks.map((t) => <option key={t.id} value={t.name}>{t.name}</option>)}
          </select>
        </div>
        <button className="btn btn-ghost" onClick={() => setInput('')}>清空</button>
      </div>
      <textarea
        value={input}
        onChange={(e) => setInput(e.target.value)}
        placeholder="粘贴文案正文（可选）——会按关键词追加联想话题，例如出现「省钱」自动加 #省钱攻略"
        style={{ minHeight: 90 }}
      />
      {picks.length > 0 && (
        <>
          <div className="chips" style={{ marginTop: 14 }}>
            {picks.map((p) => (
              <span key={p.tag} className="chip" title={p.reason} style={{ cursor: 'default' }}>{p.tag}</span>
            ))}
          </div>
          <p style={{ fontSize: 12, color: 'var(--muted)', marginTop: 10 }}>
            悬停可看推荐理由。话题热度以平台当日为准，建议 3-6 个，别堆满。
          </p>
          <div className="row" style={{ marginTop: 12 }}>
            <button className="btn btn-primary" onClick={() => copyText(tagsToLine(picks), '话题标签')}>复制标签行</button>
          </div>
        </>
      )}
    </div>
  )
}

function TopicsTool({ copyText }: { copyText: (t: string, w: string) => void }) {
  const [track, setTrack] = useState(tracks[0]?.name || '口播干货')
  const [seed, setSeed] = useState(1)
  const ideas = useMemo(() => {
    let s = seed
    const rand = () => { s = (s * 9301 + 49297) % 233280; return s / 233280 }
    return generateTopics(track, 8, rand)
  }, [track, seed])

  function exportText() {
    return `# 选题灵感 · ${track}\n\n` + ideas.map((t, i) => `${i + 1}. ${t.text}\n   公式：${t.angle}\n   ↳ ${t.note}`).join('\n\n')
  }

  return (
    <div className="card">
      <div className="card-title"><span className="num">01</span> 选赛道，掷一批选题</div>
      <div className="row" style={{ marginBottom: 12 }}>
        <div>
          <label>赛道</label>
          <select value={track} onChange={(e) => setTrack(e.target.value)}>
            {tracks.map((t) => <option key={t.id} value={t.name}>{t.name}</option>)}
          </select>
        </div>
        <button className="btn btn-ghost" onClick={() => setSeed((s) => s + 1)}>🎲 再掷一批</button>
      </div>
      {ideas.length > 0 && (
        <>
          <div style={{ display: 'grid', gap: 8 }}>
            {ideas.map((t, i) => (
              <div key={i} className="hook-card" style={{ padding: '10px 14px' }}>
                <div style={{ fontSize: 14 }}><b>{t.text}</b></div>
                <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 6 }}>公式：{t.angle} · ↳ {t.note}</div>
              </div>
            ))}
          </div>
          <div className="row" style={{ marginTop: 12 }}>
            <button className="btn btn-primary" onClick={() => copyText(exportText(), '选题清单')}>复制选题清单</button>
          </div>
        </>
      )}
    </div>
  )
}

function SpokenTool({ copyText }: { copyText: (t: string, w: string) => void }) {
  const [input, setInput] = useState('')
  const result = useMemo(() => (input.trim().length >= 8 ? toSpoken(input) : null), [input])

  return (
    <div className="card">
      <div className="card-title"><span className="num">01</span> 贴入书面稿，转成口播腔</div>
      <textarea
        value={input}
        onChange={(e) => setInput(e.target.value)}
        placeholder="粘贴偏书面风格的稿子，例如：\n众所周知，运动有益于健康。然而，许多人并不知道如何进行科学训练。综上所述，建议立即制定计划。"
        style={{ minHeight: 110 }}
      />
      {result && (
        <>
          <div className="batch-stats" style={{ marginTop: 14 }}>
            <div><span className="bs-val">{result.spokenness}</span><span className="bs-lbl">口语化程度</span></div>
            <div><span className="bs-val">{result.replacements.length}</span><span className="bs-lbl">替换处数</span></div>
            <div><span className="bs-val">{result.longSentences.length}</span><span className="bs-lbl">长句待拆</span></div>
          </div>
          {result.replacements.length > 0 && (
            <div className="block" style={{ marginTop: 14 }}>
              <h4>替换明细</h4>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 8 }}>
                {result.replacements.map((r, i) => (
                  <span key={i} className="chip" title={`${r.from} → ${r.to}（${r.count} 处）`}>{r.from} → {r.to}{r.count > 1 ? ` ×${r.count}` : ''}</span>
                ))}
              </div>
            </div>
          )}
          <div className="block" style={{ marginTop: 14 }}>
            <h4>改写后文案 <button className="inline-copy" onClick={() => copyText(result.rewritten, '改写文案')}>复制</button></h4>
            <p>{result.rewritten}</p>
          </div>
          <div className="block" style={{ marginTop: 14 }}>
            <h4>口播建议</h4>
            <ul>{result.tips.map((t, i) => <li key={i}>{t}</li>)}</ul>
            {result.longSentences.length > 0 && (
              <>
                <h4 style={{ marginTop: 10 }}>待拆长句</h4>
                <ul style={{ color: 'var(--muted)' }}>{result.longSentences.map((s, i) => <li key={i}>{s}</li>)}</ul>
              </>
            )}
          </div>
        </>
      )}
    </div>
  )
}

function TimingTool() {
  const now = new Date()
  const hour = now.getHours() + now.getMinutes() / 60
  const isWeekend = [0, 6].includes(now.getDay())
  const nexts = nextWindows(hour, isWeekend)

  return (
    <div className="card">
      <div className="card-title"><span className="num">01</span> 四平台经验时段表</div>
      <p style={{ fontSize: 12, color: 'var(--muted)' }}>{timingIntro()}</p>
      <p style={{ fontSize: 12, color: 'var(--muted)', marginTop: 6 }}>
        现在是 {String(now.getHours()).padStart(2, '0')}:{String(now.getMinutes()).padStart(2, '0')}
        {isWeekend ? '（周末）' : '（工作日）'}，加粗为各平台<b>下一个推荐窗口</b>。
      </p>
      <div style={{ marginTop: 14, display: 'grid', gap: 14 }}>
        {TIMINGS.map((p, idx) => (
          <div key={p.platform} className="block">
            <h4>{p.icon} {p.platform} <span className="chip ok" style={{ marginLeft: 8 }}>下一个窗口 {nexts[idx].window.label}</span></h4>
            <div style={{ display: 'grid', gap: 6, marginTop: 8 }}>
              {p.windows.map((w) => (
                <div key={w.label} style={{ fontSize: 13 }}>
                  <b style={{ fontFamily: 'var(--font-mono)' }}>{w.label}</b>
                  <span style={{ color: 'var(--muted)' }}> — {w.scene}</span>
                </div>
              ))}
            </div>
            <p style={{ fontSize: 12, color: 'var(--muted)', marginTop: 8 }}>↳ {p.note}</p>
          </div>
        ))}
      </div>
    </div>
  )
}

function FunnelTool() {
  const [views, setViews] = useState('10000')
  const [platform, setPlatform] = useState(FUNNEL_PLATFORMS[0])
  const num = parseInt(views, 10)
  const result = useMemo(() => (Number.isFinite(num) && num > 0 ? estimateFunnel(num, platform) : null), [num, platform])

  return (
    <div className="card">
      <div className="card-title"><span className="num">01</span> 输入播放/阅读量</div>
      <div className="row">
        <div>
          <label>数量</label>
          <input type="number" value={views} onChange={(e) => setViews(e.target.value)} min="1" style={{ width: 140 }} />
        </div>
        <div>
          <label>平台</label>
          <select value={platform} onChange={(e) => setPlatform(e.target.value)}>
            {FUNNEL_PLATFORMS.map((p) => <option key={p} value={p}>{p}</option>)}
          </select>
        </div>
      </div>
      {result && (
        <>
          <div className="batch-stats" style={{ marginTop: 14 }}>
            <div><span className="bs-val">{result.views.toLocaleString()}</span><span className="bs-lbl">播放/阅读</span></div>
          </div>
          <div style={{ marginTop: 14, display: 'grid', gap: 10 }}>
            {result.tiers.map((t) => (
              <div key={t.label} className="hook-card" style={{ padding: '10px 14px' }}>
                <div style={{ display: 'flex', gap: 10, alignItems: 'baseline', flexWrap: 'wrap' }}>
                  <span className="chip" style={{ borderColor: t.label === '乐观' ? 'var(--forest)' : t.label === '保守' ? 'var(--muted)' : 'var(--gold)', color: t.label === '乐观' ? 'var(--forest)' : t.label === '保守' ? 'var(--muted)' : 'var(--gold)' }}>{t.label}</span>
                  <span style={{ fontSize: 13 }}>
                    完播/读完 <b>{t.completionRate}%</b> · 赞 <b>{t.likes.toLocaleString()}</b> · 评 <b>{t.comments.toLocaleString()}</b> · 藏 <b>{t.saves.toLocaleString()}</b> · 涨粉 <b>{t.follows.toLocaleString()}</b>
                  </span>
                </div>
              </div>
            ))}
          </div>
          <p style={{ fontSize: 12, color: 'var(--muted)', marginTop: 10 }}>↳ {result.note}</p>
        </>
      )}
    </div>
  )
}
