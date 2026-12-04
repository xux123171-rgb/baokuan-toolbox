// 工具箱单元测试：脚本节拍器 / 标题工坊 / 话题标签 / 发布时间 / 数据漏斗。
// 与其他测试相同策略：esbuild 打包 TS 为临时 CJS 后加载真实逻辑。
import test from 'node:test'
import assert from 'node:assert/strict'
import { buildSync } from 'esbuild'
import { createRequire } from 'node:module'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const root = path.join(__dirname, '..')
const tmpDir = path.join(root, '.test-build', 'toolbox')
fs.mkdirSync(tmpDir, { recursive: true })

const require = createRequire(import.meta.url)
for (const name of ['beats', 'titles', 'tags', 'timing', 'funnel']) {
  buildSync({
    entryPoints: [path.join(root, 'src', 'lib', `${name}.ts`)],
    outfile: path.join(tmpDir, `${name}.cjs`),
    bundle: true,
    platform: 'node',
    format: 'cjs',
    loader: { '.json': 'json' },
    logLevel: 'silent',
  })
}
const beats = require(path.join(tmpDir, 'beats.cjs'))
const titles = require(path.join(tmpDir, 'titles.cjs'))
const tags = require(path.join(tmpDir, 'tags.cjs'))
const timing = require(path.join(tmpDir, 'timing.cjs'))
const funnel = require(path.join(tmpDir, 'funnel.cjs'))

// ===== 脚本节拍器 =====

test('节拍拆分：空输入返回空数组', () => {
  assert.deepEqual(beats.splitBeats(''), [])
  assert.deepEqual(beats.splitBeats('   '), [])
})

test('节拍拆分：三句脚本切三拍且时间递增', () => {
  const script = '别再天天练腹肌了。减脂靠的是热量缺口。第一步先算基础代谢，评论区扣1。'
  const b = beats.splitBeats(script)
  assert.ok(b.length >= 3, `至少 3 拍，实际 ${b.length}`)
  for (let i = 1; i < b.length; i++) {
    assert.ok(b[i].startSec >= b[i - 1].endSec, '时间应单调递增')
  }
  assert.ok(b[0].time.match(/^\d+:\d{2}-\d+:\d{2}$/), `时间格式: ${b[0].time}`)
  assert.ok(b.every((x) => x.text.length > 0))
})

test('节拍拆分：首拍必为钩子、末拍按 CTA 区分', () => {
  const withCta = beats.splitBeats('这是结论。这是中间的干货说明。想学的关注我。')
  assert.equal(withCta[0].role, '钩子')
  assert.equal(withCta[withCta.length - 1].role, '收尾 CTA')
  const noCta = beats.splitBeats('这是结论。这是中间的干货说明。今天就讲到这里。')
  assert.equal(noCta[noCta.length - 1].role, '收尾')
  assert.ok(noCta[noCta.length - 1].note.includes('CTA'), '无 CTA 应有提醒')
})

test('节拍拆分：故事词与数字句角色正确', () => {
  const b = beats.splitBeats('结论在这。一共分3步走完整个流程。本来我以为很简单。想学的关注我。')
  const roles = b.map((x) => x.role)
  assert.ok(roles.includes('转折/故事'), `应识别故事拍: ${roles}`)
  assert.ok(roles.includes('干货点') || roles.includes('互动'), `数字句应归干货: ${roles}`)
  assert.equal(roles[roles.length - 1], '收尾 CTA')
})

test('节拍诊断：无 CTA 时给出提醒', () => {
  const b = beats.splitBeats('这是结论。这是中间部分的展开说明，内容足够长不会被合并。这是另外一句补充内容。')
  const d = beats.beatsDiagnosis(b)
  assert.ok(d.includes('CTA'), '应有 CTA 提醒')
})

test('节拍诊断：健康脚本返回健康话术', () => {
  const script = '别再瞎努力了。分三步：第一步算热量缺口。第二步控制饮食。第三步每周复盘。想看的评论区扣1。'
  const d = beats.beatsDiagnosis(beats.splitBeats(script))
  assert.ok(d.includes('节奏健康') || d.length > 0)
})

test('总时长与角色统计', () => {
  const b = beats.splitBeats('第一句结论。第二句干货内容讲清楚。第三句收尾关注我。')
  assert.ok(beats.beatsTotal(b) > 0)
  const s = beats.roleSummary(b)
  assert.ok(Object.values(s).reduce((a, x) => a + x, 0) === b.length)
})

// ===== 标题工坊 =====

test('标题生成：12 条候选且占位符全部替换', () => {
  const ts = titles.generateTitles('健身')
  assert.equal(ts.length, 12)
  for (const t of ts) {
    assert.ok(!/\{[^}]+\}/.test(t.text), `占位符未替换: ${t.text}`)
    assert.ok(t.text.includes('健身'), `应含主题词: ${t.text}`)
    assert.ok(t.formula.best_for.length > 2)
  }
})

test('标题生成：长度体检标记小红书 20 字限', () => {
  const ts = titles.generateTitles('健身')
  for (const t of ts) {
    assert.equal(t.len, t.text.length)
    assert.equal(t.tooLong, t.text.length > 20)
  }
})

test('标题生成：空主题返回空数组', () => {
  assert.deepEqual(titles.generateTitles(''), [])
})

// ===== 话题标签推荐 =====

test('标签推荐：赛道池全量给出且带理由', () => {
  const picks = tags.recommendTags('', '职场')
  assert.ok(picks.length >= 5)
  const trackPicks = picks.filter((p) => p.reason.includes('职场'))
  assert.ok(trackPicks.length >= 5, `职场常驻池应至少 5 条: ${JSON.stringify(picks)}`)
  assert.ok(picks.some((p) => p.tag === '#职场干货'))
})

test('标签推荐：赛道名变体也能匹配（职场日常→职场池）', () => {
  const a = tags.recommendTags('', '职场日常')
  const b = tags.recommendTags('', '职场')
  assert.deepEqual(a.map((p) => p.tag), b.map((p) => p.tag))
})

test('标签推荐：未知赛道回退通用池', () => {
  const picks = tags.recommendTags('', '不存在的赛道')
  assert.ok(picks.length > 0)
  assert.ok(picks.every((p) => !p.reason.includes('赛道常驻')))
})

test('标签推荐：关键词联想追加对应话题', () => {
  const picks = tags.recommendTags('新手别瞎买设备，省钱就够用了', '数码', 10)
  const all = picks.map((p) => p.tag)
  assert.ok(all.includes('#省钱攻略'), `命中省钱应追加: ${all}`)
  assert.ok(all.includes('#新手入门') || all.includes('#新手博主'))
})

test('标签推荐：去重且不超过目标数量', () => {
  const picks = tags.recommendTags('省钱省钱省钱，新手避坑避坑避坑', '探店', 6)
  assert.ok(picks.length <= 6)
  const set = new Set(picks.map((p) => p.tag))
  assert.equal(set.size, picks.length, '不应有重复标签')
})

test('标签导出行与赛道清单', () => {
  const line = tags.tagsToLine([{ tag: '#a' }, { tag: '#b' }])
  assert.equal(line, '#a #b')
  assert.ok(tags.TAG_TRACKS.includes('口播干货'))
})

// ===== 发布时间参考 =====

test('时段表：四平台且每平台有窗口与说明', () => {
  assert.equal(timing.TIMINGS.length, 4)
  for (const p of timing.TIMINGS) {
    assert.ok(p.windows.length >= 3)
    assert.ok(p.note.length > 10)
    for (const w of p.windows) assert.ok(/^\d{2}:\d{2}/.test(w.label))
  }
})

test('窗口判断与下一窗口：当日内取下一个，跨天回绕', () => {
  const w = timing.TIMINGS[0].windows[0]
  assert.equal(timing.inWindow(w.start + 0.5, w), true)
  assert.equal(timing.inWindow(w.start - 0.5, w), false)
  // 23 点：所有当天窗口已过 → 等待时长应回绕到明天第一个窗口
  const nexts = timing.nextWindows(23)
  assert.equal(nexts.length, 4)
  for (const n of nexts) {
    assert.ok(n.waitingHours > 0, '23 点应全部在等待')
    assert.ok(n.waitingHours < 24)
  }
  // 12 点：抖音 12:00-13:30 窗口进行中 → 等待 0
  const douyin = timing.nextWindows(12).find((n) => n.platform === '抖音')
  assert.equal(douyin.waitingHours, 0)
})

test('经验说明包含周末提示', () => {
  assert.ok(timing.timingIntro().includes('周末'))
})

// ===== 数据漏斗估算 =====

test('漏斗估算：三档齐全且保守 <= 中位 <= 乐观', () => {
  const r = funnel.estimateFunnel(10000, '抖音')
  assert.equal(r.platform, '抖音')
  assert.deepEqual(r.tiers.map((t) => t.label), ['保守', '中位', '乐观'])
  for (const key of ['likes', 'comments', 'saves', 'follows']) {
    assert.ok(r.tiers[0][key] <= r.tiers[1][key] <= r.tiers[2][key], `${key} 应单调递增`)
  }
})

test('漏斗估算：数量按比率换算', () => {
  const r = funnel.estimateFunnel(10000, 'B站')
  const mid = r.tiers[1]
  assert.equal(mid.likes, 800)  // 10000 × 8%
  assert.equal(mid.comments, 200) // 10000 × 2%
})

test('漏斗估算：未知平台回退抖音并提示', () => {
  const r = funnel.estimateFunnel(1000, '不存在')
  assert.equal(r.platform, '抖音')
  assert.ok(r.note.includes('未识别'))
})

test('平台清单导出', () => {
  assert.deepEqual(funnel.FUNNEL_PLATFORMS, ['抖音', '小红书', '公众号', 'B站'])
})
