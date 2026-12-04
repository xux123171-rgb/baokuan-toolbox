// v1.5.0 单元测试：选题灵感生成器、口播化改写器。
import test from 'node:test'
import assert from 'node:assert/strict'
import { buildSync } from 'esbuild'
import { createRequire } from 'node:module'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const root = path.join(__dirname, '..')
const tmpDir = path.join(root, '.test-build', 'v15')
fs.mkdirSync(tmpDir, { recursive: true })

const require = createRequire(import.meta.url)
for (const name of ['topics', 'colloquial']) {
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
const topics = require(path.join(tmpDir, 'topics.cjs'))
const colloquial = require(path.join(tmpDir, 'colloquial.cjs'))

// ===== 选题灵感生成器 =====

test('选题生成：默认 8 条且占位符全部替换', () => {
  const ideas = topics.generateTopics('美食探店')
  assert.equal(ideas.length, 8)
  for (const idea of ideas) {
    assert.ok(!/\{[^}]+\}/.test(idea.text), `占位符未替换: ${idea.text}`)
    assert.ok(idea.angle.length > 1)
    assert.ok(idea.note.length > 5)
  }
})

test('选题生成：命中赛道落点词', () => {
  const ideas = topics.generateTopics('数码测评', 10, () => 0)
  assert.ok(ideas.length > 0)
  // rand 恒 0 → 固定取第一个落点词「千元机」
  assert.ok(ideas.every((i) => i.text.includes('千元机')), '落点词应来自赛道词典')
})

test('选题生成：结果去重', () => {
  const ideas = topics.generateTopics('健身', 10, () => 0)
  const texts = ideas.map((i) => i.text)
  assert.equal(new Set(texts).size, texts.length, '不应有重复选题')
})

test('选题生成：赛道名变体兼容', () => {
  const a = topics.generateTopics('职场日常', 8, () => 0)
  const b = topics.generateTopics('职场', 8, () => 0)
  assert.deepEqual(a.map((i) => i.text), b.map((i) => i.text))
})

test('选题生成：未知赛道回退口播干货', () => {
  const ideas = topics.generateTopics('不存在赛道', 8, () => 0)
  assert.ok(ideas.length > 0)
})

test('选题公式清单导出', () => {
  assert.equal(topics.TOPIC_ANGLES.length, 10)
})

// ===== 口播化改写器 =====

test('口播改写：书面词被替换且计数正确', () => {
  const r = colloquial.toSpoken('因此，我们立即开始。因此，不要再犹豫。')
  assert.ok(r.replacements.some((x) => x.from === '因此' && x.count === 2), '「因此」应替换 2 处')
  assert.ok(r.replacements.some((x) => x.from === '立即'))
  assert.ok(r.rewritten.includes('所以'), '替换结果应包含口语词')
})

test('口播改写：长词优先不被短词误伤', () => {
  const r = colloquial.toSpoken('我们应该如何进行训练？')
  // 「应该如何」先替换成「该怎么」，剩余文本不再残留「如何」→「怎么」的重复替换
  assert.ok(r.replacements.some((x) => x.from === '应该如何'))
  assert.ok(r.rewritten.includes('该怎么'))
})

test('口播改写：长句检出', () => {
  const long = '今天我们要讲的是一个非常非常重要的话题，它关于你每天都会遇到但从来没认真想过的注意力管理问题。'
  const r = colloquial.toSpoken(long)
  assert.ok(r.longSentences.length > 0, '24 字以上应检出长句')
  assert.ok(r.tips.some((t) => t.includes('拆分') || t.includes('断句')))
})

test('口播改写：无对话感给出建议', () => {
  const r = colloquial.toSpoken('这个方法十分简单。目前效果非常好。')
  assert.ok(r.tips.some((t) => t.includes('对话感')))
})

test('口播改写：口语化评分在 0-100 之间且书面稿低于口语稿', () => {
  const written = '综上所述，然而此举并未奏效。基于上述原因，届时需要重新评估。'
  const spoken = '所以这一招没用。所以到时候咱们重新看看。你觉得呢？'
  const a = colloquial.toSpoken(written).spokenness
  const b = colloquial.toSpoken(spoken).spokenness
  assert.ok(a >= 0 && a <= 100 && b >= 0 && b <= 100)
  assert.ok(b > a, `口语稿评分应更高: 书面=${a} 口语=${b}`)
})

test('口播改写：短文本安全', () => {
  const r = colloquial.toSpoken('')
  assert.equal(r.rewritten, '')
  assert.equal(r.spokenness, 100)
})
