// v1.3.0 功能单元测试：发布合规体检、口播时长估算、平台适配、CSV 扩展列。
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
const tmpDir = path.join(root, '.test-build', 'health')
fs.mkdirSync(tmpDir, { recursive: true })

const require = createRequire(import.meta.url)
for (const name of ['compliance', 'platform', 'csv']) {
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
const compliance = require(path.join(tmpDir, 'compliance.cjs'))
const platform = require(path.join(tmpDir, 'platform.cjs'))
const csv = require(path.join(tmpDir, 'csv.cjs'))

// ===== 合规体检 =====

test('合规体检：干净文案返回 clean', () => {
  const r = compliance.checkCompliance('减脂期三餐这样安排，饱腹感强还掉秤，评论区说说你的搭配。')
  assert.equal(r.level, 'clean')
  assert.equal(r.hits.length, 0)
  assert.ok(r.summary.length > 5)
})

test('合规体检：命中极限词并给出替换建议', () => {
  const r = compliance.checkCompliance('这是全网第一的减肥方法，效果最好。')
  assert.equal(r.level, 'high')
  const words = r.hits.map((h) => h.word)
  assert.ok(words.includes('第一'), '应命中「第一」')
  assert.ok(words.includes('最好'), '应命中「最好」')
  const first = r.hits.find((h) => h.word === '第一')
  assert.ok(first.suggestion && first.suggestion !== '第一', '应有替换建议')
  assert.equal(first.category, 'extreme')
})

test('合规体检：夸大功效与医疗宣称分类正确', () => {
  const r = compliance.checkCompliance('坚持喝能根治失眠，还能降血压。')
  const cats = new Set(r.hits.map((h) => h.category))
  assert.ok(cats.has('exaggerate'), '应命中夸大类')
  assert.ok(cats.has('medical'), '应命中医疗类')
})

test('合规体检：诱导互动属于低权重', () => {
  const r = compliance.checkCompliance('点赞过万我更新下一期，记得关注领取合集。')
  assert.equal(r.level, 'low')
  assert.ok(r.hits.every((h) => h.category === 'induce'))
})

test('合规体检：命中列表按出现位置排序', () => {
  const r = compliance.checkCompliance('最好用的工具，让你彻底告别加班，秒杀同行。')
  assert.ok(r.hits.length >= 3)
  const indices = r.hits.map((h) => h.index)
  const sorted = [...indices].sort((a, b) => a - b)
  assert.deepEqual(indices, sorted, '应按 index 升序')
})

test('合规体检：空字符串安全', () => {
  const r = compliance.checkCompliance('')
  assert.equal(r.level, 'clean')
  assert.deepEqual(r.hits, [])
})

test('合规等级标签与等级对应', () => {
  assert.ok(compliance.complianceLevelLabel('clean').includes('可发布'))
  assert.ok(compliance.complianceLevelLabel('high').includes('高风险'))
})

// ===== 口播时长估算 =====

test('字数统计：中文 1 字、英文数字折半', () => {
  assert.equal(platform.countChars('你好世界'), 4)
  assert.equal(platform.countChars('ABC123'), 3)   // 6 个半角 → 3
  assert.equal(platform.countChars(''), 0)
})

test('时长估算：量级合理且含停顿修正', () => {
  const short = platform.estimateDuration('大家好，今天讲三个方法。')
  assert.ok(short.seconds >= 2 && short.seconds <= 8, `短句应在 2-8 秒，实际 ${short.seconds}`)
  assert.ok(/^\d+:\d{2}$/.test(short.mmss), 'mm:ss 格式')

  // 同量文本，标点多的版本：字数计入停顿、不计入口播 → 净时长应明显增加
  const a = platform.estimateDuration('这个方法很简单这个方法很简单这个方法很简单')
  const b = platform.estimateDuration('这个方法。很简单！很简单？很简单；这个方法。很简单！很简单？很简单；')
  assert.ok(b.seconds > a.seconds, `标点停顿应增加时长：a=${a.seconds} b=${b.seconds}`)
})

test('时长估算：约 120 字为 25-45 秒', () => {
  const text = Array(12).fill('涨粉方法分享给大家。').join('')
  const d = platform.estimateDuration(text)
  assert.ok(d.seconds >= 25 && d.seconds <= 45, `约 120 字应为 25-45 秒，实际 ${d.seconds}`)
})

test('秒转 mm:ss：补零且进位正确', () => {
  assert.equal(platform.secondsToMmss(65), '1:05')
  assert.equal(platform.secondsToMmss(0), '0:00')
})

// ===== 平台适配 =====

test('平台适配：四个平台全覆盖且状态合法', () => {
  const fits = platform.platformFit('这是一段普通的口播文案，讲讲新手怎么入门，大概一两百字的内容，讲清楚一个小方法就够了，不需要太长。')
  assert.equal(fits.length, 4)
  const names = fits.map((f) => f.platform).join('|')
  for (const p of ['抖音', '小红书', '公众号', 'B站']) assert.ok(names.includes(p), `应包含 ${p}`)
  for (const f of fits) {
    assert.ok(['fit', 'warn', 'over'].includes(f.status))
    assert.ok(f.advice.length > 8)
    assert.ok(f.statusLabel.length > 0)
  }
})

test('平台适配：小红书舒适区文案命中适配', () => {
  // 约 300 字
  const text = Array(24).fill('新手入门的方法其实不复杂，关键是把第一步做对，慢慢来就好。').join('')
  const fit = platform.platformFit(text).find((f) => f.platform.includes('小红书'))
  assert.equal(fit.status, 'fit', `约 ${platform.countChars(text)} 字应在小红书舒适区`)
})

test('平台适配：超长文案公众号适配而抖音超限', () => {
  const text = Array(60).fill('这一段讲的是一个完整的案例拆解过程，从钩子到结构到转化逻辑都有。').join('')
  const douyin = platform.platformFit(text).find((f) => f.platform.includes('抖音'))
  const gzh = platform.platformFit(text).find((f) => f.platform.includes('公众号'))
  assert.equal(douyin.status, 'over', '千字长文对抖音应超限')
  assert.equal(gzh.status, 'fit', '千字长文对公众号应适配')
})

test('平台适配：过短文案判定为太短', () => {
  const fit = platform.platformFit('关注我涨粉快。').find((f) => f.platform.includes('公众号'))
  assert.equal(fit.status, 'over')
  assert.equal(fit.statusLabel, '太短')
})

test('状态样式类映射', () => {
  assert.equal(platform.platformStatusClass('fit'), 'ok')
  assert.equal(platform.platformStatusClass('warn'), 'warn')
  assert.equal(platform.platformStatusClass('over'), 'bad')
})

// ===== CSV 扩展列 =====

test('CSV：传入时长与合规列时表头追加两列', () => {
  const rows = [
    { index: 1, text: '文案一', total: 70, grade: 'A', dims: [{ label: '悬念', score: 80 }], duration: '0:24', compliance: '✅ 可发布' },
    { index: 2, text: '文案二', total: 60, grade: 'B', dims: [{ label: '悬念', score: 55 }], duration: '0:12', compliance: '🟡 轻微风险' },
  ]
  const out = csv.batchToCsv(rows)
  assert.ok(out.includes('口播时长'), '表头应含口播时长')
  assert.ok(out.includes('合规等级'), '表头应含合规等级')
  assert.ok(out.includes('0:24'))
  assert.ok(out.split('\r\n').length === 3, '表头 + 2 行')
})

test('CSV：不传可选列时保持原格式兼容', () => {
  const rows = [
    { index: 1, text: '文案一', total: 70, grade: 'A', dims: [{ label: '悬念', score: 80 }] },
  ]
  const out = csv.batchToCsv(rows)
  assert.ok(!out.includes('口播时长'), '旧格式不应出现新表头')
  assert.ok(out.includes('文案一'))
})
