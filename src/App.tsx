import { useState, useEffect } from 'react'
import tracks from './data/tracks.json'
import cases from './data/cases.json'
import hooks from './data/hooks.json'
import { POINT_RULES, getLevel, makeInviteCode } from './lib/points'

type User = { name: string; points: number; inviteCode: string; isVip: boolean }
const TABS = ['首页','赛道库','拆解库','拍摄','剪辑','文案','舞蹈','推广','社区','我的'] as const

export default function App(){
  const [tab,setTab] = useState<typeof TABS[number]>('首页')
  const [user,setUser] = useState<User|null>(()=>{ try{ return JSON.parse(localStorage.getItem('baokuan_user')||'null') }catch{ return null } })
  const [showLogin,setShowLogin] = useState(false)
  const [phone,setPhone] = useState(''); const [code,setCode] = useState('')
  const [todos,setTodos] = useState<string[]>(()=>{ try{ return JSON.parse(localStorage.getItem('baokuan_todos')||'[]') }catch{ return [] } })
  const [todoInput,setTodoInput] = useState('')
  const [search,setSearch] = useState('')
  const [faceFilter,setFaceFilter] = useState('全部')
  const [pointsLog,setPointsLog] = useState<string[]>(()=>{ try{ return JSON.parse(localStorage.getItem('baokuan_log')||'[]') }catch{ return [] } })
  const [postInput,setPostInput] = useState('')
  const [posts,setPosts] = useState<string[]>(()=>{ try{ return JSON.parse(localStorage.getItem('baokuan_posts')||'[]') }catch{ return [] } })

  useEffect(()=>{ if(user) localStorage.setItem('baokuan_user', JSON.stringify(user)) },[user])
  useEffect(()=>{ localStorage.setItem('baokuan_todos', JSON.stringify(todos)) },[todos])
  useEffect(()=>{ localStorage.setItem('baokuan_log', JSON.stringify(pointsLog)) },[pointsLog])
  useEffect(()=>{ localStorage.setItem('baokuan_posts', JSON.stringify(posts)) },[posts])

  const addPoints = (n:number, reason:string)=>{
    if(!user){ alert('先登录再领积分'); setShowLogin(true); return }
    setUser({...user, points: user.points+n})
    setPointsLog([`+${n}分 · ${reason} · ${new Date().toLocaleString()}`, ...pointsLog].slice(0,50))
  }
  const login = ()=>{
    if(!phone) return alert('填手机号')
    if(code!=='1234') return alert('验证码演示用 1234')
    setUser({ name: '创作者_'+phone.slice(-4), points: 50, inviteCode: makeInviteCode(), isVip:false })
    setShowLogin(false)
  }
  const filtered = (tracks as any[]).filter(t=> (faceFilter==='全部'||t.face===faceFilter) && (search===''||t.name.includes(search)||t.desc.includes(search)))
  const level = user ? getLevel(user.points) : null

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 bg-[#FAF7F2]/95 border-b px-4 py-3 flex justify-between items-center">
        <div><div className="font-black text-lg">爆款工具箱 · 我的私用手册</div><div className="text-xs text-stone-500">不是AI聊天，是能一直更新的工具箱</div></div>
        {user ? <div className="flex gap-2 items-center"><span className="chip">⭐ {user.points}分 · {level?.cur.name}</span><span className="chip">{user.isVip?'VIP会员':'免费版'}</span><button className="btn-light" onClick={()=>setUser(null)}>退出</button></div>
        : <button className="btn" onClick={()=>setShowLogin(true)}>登录 / 游客体验</button>}
      </header>
      {showLogin && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50"><div className="bg-white rounded-2xl p-5 w-full max-w-sm">
          <h3 className="font-bold text-lg">登录</h3><p className="text-sm text-stone-500 mt-1">手机号 + 验证码演示：验证码统一填 1234。微信 / GitHub / 邮箱在 Supabase Auth 里配置后即生效。</p>
          <input className="w-full border rounded-xl p-3 mt-4" placeholder="手机号" value={phone} onChange={e=>setPhone(e.target.value)} />
          <div className="flex gap-2 mt-2"><input className="flex-1 border rounded-xl p-3" placeholder="验证码 1234" value={code} onChange={e=>setCode(e.target.value)} /><button className="btn-light" onClick={()=>alert('验证码已发送：1234')}>获取验证码</button></div>
          <button className="btn w-full mt-4" onClick={login}>登录并领 50 分新手礼包</button>
          <button className="w-full text-center text-sm mt-3 text-stone-500" onClick={()=>setShowLogin(false)}>先以游客继续浏览</button>
        </div></div>
      )}
      <nav className="flex gap-2 overflow-x-auto px-4 py-3 sticky top-[64px] bg-[#FAF7F2]">{TABS.map(t=><button key={t} onClick={()=>setTab(t)} className={tab===t?'btn':'btn-light'}>{t}</button>)}</nav>
      <main className="px-4 pb-24 max-w-5xl mx-auto">
        {tab==='首页' && (<>
          <div className="card p-5 mt-2"><h2 className="font-bold text-xl">今日爆款雷达</h2><p className="text-sm text-stone-500 mt-1">AI工具实测、形象改造、美食夜市这周最火。每个赛道都标了生命周期：刚起 / 正火 / 已卷 / 别碰。</p>
            <div className="grid md:grid-cols-3 gap-3 mt-4">{(tracks as any[]).slice(0,3).map(t=><div key={t.id} className="card p-4"><div className="font-bold">{t.name}</div><div className="text-sm mt-1">热度 {t.heat} · {t.life}</div><div className="text-sm text-stone-500 mt-1">{t.desc}</div></div>)}</div>
            <div className="flex gap-2 mt-4"><button className="btn" onClick={()=>addPoints(POINT_RULES.signin,'每日签到')}>今日签到 +5分</button><button className="btn-light" onClick={()=>setTab('赛道库')}>去选赛道 →</button></div>
          </div>
          <div className="card p-5 mt-4"><h3 className="font-bold">选赛道测试（4道题）</h3><p className="text-sm text-stone-500 mt-1">露脸？每天时间？预算？内向还是外向？答完会推荐主赛道 + 副赛道并存到你的账号。</p><button className="btn mt-3" onClick={()=>setTab('赛道库')}>开始选赛道</button></div>
        </>)}
        {tab==='赛道库' && (<>
          <div className="flex gap-2 mt-2 flex-wrap"><input className="border rounded-full px-4 py-2 flex-1 min-w-[200px]" placeholder="搜赛道：手势舞、美食、AI..." value={search} onChange={e=>setSearch(e.target.value)} />
          {['全部','露脸','不露脸','可露可不露'].map(f=><button key={f} onClick={()=>setFaceFilter(f)} className={faceFilter===f?'btn':'btn-light'}>{f}</button>)}</div>
          <div className="grid md:grid-cols-2 gap-3 mt-4">{filtered.map(t=><div key={t.id} className="card p-4"><div className="flex justify-between"><b>{t.name}</b><span className="chip">{t.life} · {t.heat}</span></div><p className="text-sm text-stone-500 mt-1">{t.desc}</p><p className="text-sm mt-2">平台：{t.platforms.join(' / ')} · 露脸：{t.face} · 难度：{t.difficulty}</p><p className="text-sm">变现：{t.monetize}</p><button className="btn-light mt-3" onClick={()=>addPoints(POINT_RULES.favorite,'收藏赛道')}>收藏 +2分</button></div>)}</div>
        </>)}
        {tab==='拆解库' && (<div className="grid gap-3 mt-2">{(cases as any[]).map(c=><div key={c.id} className="card p-5"><b>{c.title}</b><p className="text-sm mt-2"><b>钩子：</b>{c.hook}</p><p className="text-sm"><b>结构：</b>{c.structure}</p><p className="text-sm"><b>封面：</b>{c.cover} · <b>BGM：</b>{c.bgm}</p><p className="text-sm"><b>运镜：</b>{c.camera} · <b>剪辑：</b>{c.edit}</p><p className="text-sm"><b>文案：</b>{c.copy}</p><p className="text-sm mt-2"><b>改编：</b>{c.adapt.join('；')}</p><button className="btn-light mt-3" onClick={()=>addPoints(POINT_RULES.viewCase,'看完拆解')}>看完 +3分</button></div>)}</div>)}
        {tab==='拍摄' && (<div className="card p-5 mt-2"><h3 className="font-bold">拍摄库 · 运镜 8 种</h3><p className="text-sm mt-2">推：慢慢靠近强调重点，宁慢勿快。拉：慢慢远离展现环境，结尾留3秒。摇：定点转视角。移：跟主体一起移动。跟：保持主体位置不变。甩：快速甩镜做转场。升：上摇展现高大。降：下摇收尾。景别：远景 → 全景 → 中景 → 近景 → 特写。</p></div>)}
        {tab==='剪辑' && (<div className="card p-5 mt-2"><h3 className="font-bold">剪辑库 · 剪映</h3><p className="text-sm mt-2">粗剪 → 精剪 → 字幕 → 声音 → 导出。必练5项：分割、变速1.2-1.5倍、识别字幕校对、音乐压到20%、封面。转场硬切为主。特效：镜像转场、克隆、关键帧缩放、叠画、J-cut。</p></div>)}
        {tab==='文案' && (<div className="card p-5 mt-2"><h3 className="font-bold">文案库 · 钩子</h3>{(hooks as string[]).map((h,i)=><p key={i} className="text-sm mt-1">· {h}</p>)}<p className="text-sm mt-3">标题公式：数字型 / 疑问型 / 悬念型 / 对比型 / 冲突型。结构：HHCE - Hook 0-3秒、Highlight 3-15秒、Core 15-45秒、End CTA 最后3-5秒。</p></div>)}
        {tab==='舞蹈' && (<div className="card p-5 mt-2"><h3 className="font-bold">舞蹈专区 · 7 种舞</h3><p className="text-sm mt-2">韩舞：刀群舞、副歌记忆点前置。宅舞：ACGN文化、自娱低门槛。手势舞：胸口平齐半身、0.5倍速镜像跟手。变装舞：换装卡点。抽象舞：靠梗和表情。街舞：靠律动。国风舞：靠服装和氛围。</p></div>)}
        {tab==='推广' && (<div className="card p-5 mt-2"><h3 className="font-bold">推广 / 裂变</h3>{user ? <><p className="text-sm mt-2">你的邀请码：<b>{user.inviteCode}</b> · 邀请好友注册 + 完成签到，你得 50 分，好友得 20 分。</p><button className="btn mt-3" onClick={()=>addPoints(POINT_RULES.share,'分享推广')}>分享 +10分</button></> : <p className="text-sm mt-2">先登录才能领邀请码。</p>}<p className="text-sm mt-4">推广攻略：SEO长尾词、抖音15-30秒模板、小红书图文模板、视频号完整拆解、私域朋友圈文案。详细见 docs/PROMOTION.md</p></div>)}
        {tab==='社区' && (<div className="card p-5 mt-2"><h3 className="font-bold">社区 / 投稿</h3><div className="flex gap-2 mt-3"><input className="border rounded-xl p-3 flex-1" placeholder="投稿一个爆款：标题 + 为什么火" value={postInput} onChange={e=>setPostInput(e.target.value)} /><button className="btn" onClick={()=>{ if(!postInput) return; setPosts([postInput,...posts]); setPostInput(''); addPoints(5,'投稿') }}>投稿</button></div>{posts.map((p,i)=><div key={i} className="border-t mt-3 pt-3 text-sm">{p}</div>)}<p className="text-xs text-stone-500 mt-3">投稿经审核通过后 +100 分。完整表见 supabase/schema.sql</p></div>)}
        {tab==='我的' && (<div className="grid gap-3 mt-2">
          <div className="card p-5"><h3 className="font-bold">我的积分</h3>{user ? <><p className="text-2xl font-black mt-2">{user.points} 分 · {level?.cur.name}</p><p className="text-sm text-stone-500">{level?.next ? `再差 ${level.next.min - user.points} 分升 ${level.next.name}` : '已是最高等级'}</p><div className="flex gap-2 mt-3 flex-wrap"><button className="btn" onClick={()=>addPoints(5,'每日签到')}>签到 +5</button><button className="btn-light" onClick={()=>addPoints(20,'完善资料')}>完善资料 +20</button><button className="btn-light" onClick={()=>setUser({...user, isVip:true})}>兑换 7 天会员（演示）</button></div><div className="mt-4">{pointsLog.slice(0,10).map((l,i)=><p key={i} className="text-xs text-stone-500">{l}</p>)}</div></> : <p className="text-sm mt-2">先登录才能看积分。</p>}</div>
          <div className="card p-5"><h3 className="font-bold">待拍清单</h3><div className="flex gap-2 mt-3"><input className="border rounded-xl p-3 flex-1" placeholder="加一个待拍：比如 手势舞" value={todoInput} onChange={e=>setTodoInput(e.target.value)} /><button className="btn" onClick={()=>{ if(!todoInput) return; setTodos([...todos, todoInput]); setTodoInput('') }}>新增</button></div>{todos.map((t,i)=><div key={i} className="flex justify-between text-sm mt-2"><span>□ {t}</span><button className="text-red-500" onClick={()=>{ setTodos(todos.filter((_,j)=>j!==i)); addPoints(10,'完成待拍') }}>完成 +10</button></div>)}<p className="text-xs text-stone-500 mt-3">待拍、复盘、收藏在 Supabase 表 todos / reviews / favorites 里，换设备同步。</p></div>
          <div className="card p-5"><h3 className="font-bold">我的后台（CMS演示）</h3><p className="text-sm mt-2">真实项目里这里是管理后台：新增赛道、审核投稿、看数据统计。完整 SQL 在 supabase/schema.sql</p></div>
        </div>)}
      </main>
    </div>
  )
}
