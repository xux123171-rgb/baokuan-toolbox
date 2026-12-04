// 引擎单元测试：用 Node 内置 test runner，零新增依赖。
// 通过 esbuild 把 TS 源码打包成临时 CJS 后加载，直接测试真实评分/拆解逻辑。
import test from 'node:test'
import assert from 'node:assert/strict'
import { buildSync } from 'esbuild'
import { createRequire } from 'node:module'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const root = path.join(__dirname, '..')
const tmpDir = path.join(root, '.test-build', 'engine')

// 把两个引擎模块打包成 CJS（含 JSON 数据）
fs.mkdirSync(tmpDir, { recursive: true })
for (const name of ['scoring', 'analyzer']) {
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

const require = createRequire(import.meta.url)
const { scoreText, matchHooks } = require(path.join(tmpDir, 'scoring.cjs'))
const { localAnalyze, aiAnalyze } = require(path.join(tmpDir, 'analyzer.cjs'))
const { API_PRESETS } = (() => {
  buildSync({
    entryPoints: [path.join(root, 'src', 'lib', 'presets.ts')],
    outfile: path.join(tmpDir, 'presets.cjs'),
    bundle: true, platform: 'node', format: 'cjs', logLevel: 'silent',
  })
  return require(path.join(tmpDir, 'presets.cjs'))
})()

// ---------- 评分引擎 ----------
test('评分：好文案得分显著高于平淡文案', () => {
  const good = scoreText('别再天天练腹肌了，真相是减脂根本不靠卷腹。30天从0到10万粉，你是不是也遇到过？评论区聊聊。')
  const weak = scoreText('分享几个好用的方法，大家可以看看')
  assert.ok(good.total > weak.total + 15, `好文案应明显更高分，实际 ${good.total} vs ${weak.total}`)
  assert.ok(good.total >= 60 && good.total <= 100)
})

test('评分：6 个维度齐全且权重和为 1', () => {
  const r = scoreText('任意一段测试文案，讲清三个方法，建议你收藏')
  assert.equal(r.dimensions.length, 6)
  const sum = r.dimensions.reduce((s, d) => s + d.weight, 0)
  assert.ok(Math.abs(sum - 1) < 1e-6, `权重和应为 1，实际 ${sum}`)
})

test('评分：自定义权重被归一化到总和 1', () => {
  const r = scoreText('任意文案', { specificity: 40, contrast: 30, emotion: 20, curiosity: 10, value: 0, cta: 0 })
  const sum = r.dimensions.reduce((s, d) => s + d.weight, 0)
  assert.ok(Math.abs(sum - 1) < 1e-6, `自定义权重应归一化为 1，实际 ${sum}`)
  assert.equal(r.dimensions.find((d) => d.key === 'specificity').weight, 0.4)
})

test('评分：权重改变会影响总分（偏向不同维度）', () => {
  const text = '评论区聊聊你的看法'  // CTA 强、其他维度弱
  const ctaHeavy = scoreText(text, { specificity: 0, contrast: 0, emotion: 0, curiosity: 0, value: 0, cta: 100 })
  const specHeavy = scoreText(text, { specificity: 100, contrast: 0, emotion: 0, curiosity: 0, value: 0, cta: 0 })
  assert.ok(ctaHeavy.total > specHeavy.total, `偏重 CTA 应更高：${ctaHeavy.total} vs ${specHeavy.total}`)
})

test('评分：每个维度都有证据和改进建议', () => {
  const r = scoreText('新手妈妈注意了，这条能帮你省下三千块')
  for (const d of r.dimensions) {
    assert.ok(Array.isArray(d.evidence) && d.evidence.length > 0, `${d.label} 缺少证据`)
    assert.ok(typeof d.tip === 'string' && d.tip.length > 0, `${d.label} 缺少建议`)
    assert.ok(d.score >= 0 && d.score <= 100)
  }
})

test('评分：中文数字被识别（三千块）', () => {
  const withCN = scoreText('这条能帮你省下三千块，千万别乱花')
  const noNum = scoreText('这条能帮你省下一笔钱，千万别乱花')
  const specificityCN = withCN.dimensions.find((d) => d.key === 'specificity').score
  const specificityNone = noNum.dimensions.find((d) => d.key === 'specificity').score
  assert.ok(specificityCN > specificityNone, `中文数字应提升具体性：${specificityCN} vs ${specificityNone}`)
})

test('评分：评级与总分对应', () => {
  const r = scoreText('30天涨粉10万，方法就三步，新手也能学会，评论区见')
  const expected = r.total >= 90 ? 'S' : r.total >= 80 ? 'A' : r.total >= 68 ? 'B' : r.total >= 55 ? 'C' : 'D'
  assert.equal(r.grade, expected)
})

// ---------- 公式匹配 ----------
test('匹配：反常识文案命中"反常识颠覆"公式', () => {
  const hits = matchHooks('别再盲目跟风了，真相是选题才是关键')
  assert.ok(hits.some((h) => h.name === '反常识颠覆'), `应命中反常识颠覆，实际 ${hits.map((h) => h.name)}`)
})

test('匹配：无特征文案不误报', () => {
  const hits = matchHooks('今天天气不错')
  assert.equal(hits.length, 0)
})

// ---------- 拆解引擎 ----------
test('拆解：输出所有必需字段', () => {
  const score = scoreText('别再乱买东西了，真相是这些才是刚需。评论区聊聊你的看法。')
  const bd = localAnalyze('别再乱买东西了，真相是这些才是刚需。评论区聊聊你的看法。', score, '测评开箱')
  for (const key of ['hook', 'structure', 'keywords', 'rewrite', 'variants', 'on_screen', 'reminder']) {
    assert.ok(bd[key] !== undefined, `缺少字段 ${key}`)
  }
  assert.ok(bd.structure.length >= 3)
  assert.equal(bd.variants.length, 3)
  assert.ok(bd.rewrite.includes('改编脚本'))
})

test('拆解：关键词按语义切分，不拦腰截断', () => {
  const score = scoreText('别再天天练腹肌了，真相是减脂根本不靠卷腹')
  const bd = localAnalyze('别再天天练腹肌了，真相是减脂根本不靠卷腹', score, '运动健身')
  assert.ok(bd.keywords.includes('腹肌'), `关键词应含完整词"腹肌"，实际 ${bd.keywords}`)
  assert.ok(!bd.keywords.some((k) => k === '练腹' || k === '肌了'), `不应出现截断词：${bd.keywords}`)
})

test('拆解：变体带赛道标注', () => {
  const score = scoreText('新手妈妈注意了，这条能帮你省下三千块')
  const bd = localAnalyze('新手妈妈注意了，这条能帮你省下三千块', score, '生活Vlog')
  assert.ok(bd.variants.every((v) => v.includes('生活Vlog')), `变体应带赛道标注：${bd.variants}`)
})

test('批量拆解：多条产出完整且可按分数降序排序', () => {
  const lines = [
    '谁说涨粉要靠日更？我用3条视频推翻它。直到赔了两万，我才明白合同里那行字的分量。',
    '别再天天练腹肌了，真相是减脂根本不靠卷腹。30天从0到10万粉，方法就三步。',
    '新手妈妈注意了，这条能帮你省下三千块。我踩过坑，千万别急着交定金。',
    '30岁还没存款的人，不是不努力，是没选对赛道。看完这条，少走五年弯路。',
  ]
  const results = lines.map((text) => {
    const score = scoreText(text)
    return { text, score, breakdown: localAnalyze(text, score, '口播干货') }
  }).sort((a, b) => b.score.total - a.score.total)
  assert.equal(results.length, 4)
  for (const r of results) {
    assert.ok(r.breakdown.hook && r.breakdown.rewrite && r.breakdown.variants.length === 3, '每条都应有完整拆解')
  }
  assert.ok(results.every((r, i) => i === 0 || results[i - 1].score.total >= r.score.total), '应按总分降序')
})

// ---------- 数据契约 ----------
test('数据：结构化钩子库字段完整、正则合法', () => {
  const hooks = require(path.join(root, 'src', 'data', 'hooks.json'))
  assert.ok(hooks.length >= 30)
  for (const h of hooks) {
    for (const k of ['template', 'example', 'on_screen', 'trap', 'match', 'score_base', 'pattern_type']) {
      assert.ok(h[k] !== undefined, `钩子 ${h.id} 缺少 ${k}`)
    }
    assert.doesNotThrow(() => new RegExp(h.match), `钩子 ${h.id} 正则非法`)
  }
})

test('数据：拆解案例带 Viral DNA', () => {
  const d = require(path.join(root, 'src', 'data', 'breakdowns.json'))
  assert.ok(d.length >= 30)
  for (const b of d) {
    assert.ok(b.dna && b.dna.hook_point && Array.isArray(b.dna.beats) && Array.isArray(b.dna.keywords), `案例 ${b.id} 缺少 DNA`)
    assert.ok(typeof b.score === 'number')
  }
})

// ---------- AI 通道（mock fetch，无需真实 key）----------
const AI_SETTINGS = {
  aiBaseUrl: 'https://open.bigmodel.cn/api/paas/v4',
  aiApiKey: 'test-key',
  aiModel: 'glm-4.7-flash',
  useAI: true,
  weights: {},
}
const AI_JSON = {
  hook: 'AI 版钩子诊断',
  structure: ['0-3s', '3-20s', '20-30s'],
  keywords: ['选题', '涨粉'],
  rewrite: 'AI 版改编脚本',
  variants: ['A', 'B', 'C'],
  on_screen: ['字幕1'],
  reminder: 'AI 版提醒',
}

test('预设：智谱配置正确（国内直连 + 免费模型）', () => {
  const zhipu = API_PRESETS.find((p) => p.id === 'zhipu')
  assert.ok(zhipu, '应有智谱预设')
  assert.equal(zhipu.baseUrl, 'https://open.bigmodel.cn/api/paas/v4')
  // 默认推荐非推理模型，输出干净 JSON，最适合结构化拆解
  assert.equal(zhipu.model, 'glm-4-flash-250414')
  assert.ok(zhipu.signupUrl.startsWith('https://'))
  // 4.7 推理模型作为备选仍应保留
  assert.ok(API_PRESETS.some((p) => p.model === 'glm-4.7-flash'), '应保留 4.7 备选')
  for (const p of API_PRESETS) {
    assert.ok(p.baseUrl.startsWith('https://') && p.model && p.name && p.signupUrl, `预设 ${p.id} 字段不全`)
  }
})

test('AI 通道：纯 JSON 返回被正确解析', async () => {
  const originalFetch = globalThis.fetch
  globalThis.fetch = async () => ({
    ok: true,
    json: async () => ({ choices: [{ message: { content: JSON.stringify(AI_JSON) } }] }),
  })
  try {
    const score = scoreText('别再乱买东西了，真相是刚需。评论区聊聊。')
    const bd = await aiAnalyze('别再乱买东西了，真相是刚需。评论区聊聊。', score, '测评开箱', AI_SETTINGS)
    assert.equal(bd.hook, 'AI 版钩子诊断')
    assert.equal(bd.rewrite, 'AI 版改编脚本')
    assert.deepEqual(bd.variants, ['A', 'B', 'C'])
  } finally {
    globalThis.fetch = originalFetch
  }
})

test('AI 通道：```json 代码块包裹也能解析', async () => {
  const originalFetch = globalThis.fetch
  const wrapped = '好的，这是拆解结果：\n```json\n' + JSON.stringify(AI_JSON) + '\n```\n希望有帮助。'
  globalThis.fetch = async () => ({
    ok: true,
    json: async () => ({ choices: [{ message: { content: wrapped } }] }),
  })
  try {
    const score = scoreText('别再乱买东西了，真相是刚需。评论区聊聊。')
    const bd = await aiAnalyze('别再乱买东西了，真相是刚需。评论区聊聊。', score, '测评开箱', AI_SETTINGS)
    assert.equal(bd.hook, 'AI 版钩子诊断')
    assert.ok(!bd.reminder.includes('AI 不可用'), '不应降级')
  } finally {
    globalThis.fetch = originalFetch
  }
})

test('AI 通道：尾随逗号（数组/对象）能被容错解析，不降级', async () => {
  const originalFetch = globalThis.fetch
  // 真实模型常见瑕疵：数组/对象最后一项后带逗号，且字符串正文本身含逗号
  const raw = `好的：\n{"hook":"开头用反差,制造冲突，","structure":["0-3s","3-20s","20-30s",],"keywords":["选题","涨粉",],"rewrite":"脚本","variants":["A","B","C",],"on_screen":["字幕"],"reminder":"提醒"}`
  globalThis.fetch = async () => ({
    ok: true,
    json: async () => ({ choices: [{ message: { content: raw } }] }),
  })
  try {
    const text = '别再乱买东西了，真相是刚需。评论区聊聊。'
    const score = scoreText(text)
    const bd = await aiAnalyze(text, score, '测评开箱', AI_SETTINGS)
    assert.equal(bd.hook, '开头用反差,制造冲突，', '字符串内的逗号应保留')
    assert.deepEqual(bd.variants, ['A', 'B', 'C'], '尾随逗号应被清理')
    assert.ok(!bd.reminder.includes('AI 不可用'), '不应降级')
  } finally {
    globalThis.fetch = originalFetch
  }
})

test('AI 通道：返回脏数组元素时按字段回退本地值', async () => {
  const originalFetch = globalThis.fetch
  const dirty = {
    ...AI_JSON,
    structure: ['0-3s', 42, null, '20-30s'],   // 混入数字与 null
    variants: [{ bad: 1 }, 'B'],                // 混入对象
    keywords: [],                               // 空数组应回退
  }
  globalThis.fetch = async () => ({
    ok: true,
    json: async () => ({ choices: [{ message: { content: JSON.stringify(dirty) } }] }),
  })
  try {
    const text = '别再乱买东西了，真相是刚需。评论区聊聊。'
    const score = scoreText(text)
    const local = localAnalyze(text, score, '测评开箱')
    const bd = await aiAnalyze(text, score, '测评开箱', AI_SETTINGS)
    assert.deepEqual(bd.structure, ['0-3s', '20-30s'], '脏元素应被过滤')
    assert.deepEqual(bd.variants, ['B'], '对象元素应被过滤')
    assert.deepEqual(bd.keywords, local.keywords, '空数组应回退本地关键词')
    assert.ok(!bd.reminder.includes('AI 不可用'), '仅字段回退，整体不算降级')
  } finally {
    globalThis.fetch = originalFetch
  }
})

test('AI 通道：请求失败自动降级为本地引擎', async () => {
  const originalFetch = globalThis.fetch
  globalThis.fetch = async () => ({ ok: false, status: 500 })
  try {
    const text = '别再乱买东西了，真相是刚需。评论区聊聊。'
    const score = scoreText(text)
    const bd = await aiAnalyze(text, score, '测评开箱', AI_SETTINGS)
    assert.ok(bd.reminder.includes('AI 不可用'), '应标记为降级')
    assert.ok(bd.hook, '降级仍应有本地钩子诊断')
  } finally {
    globalThis.fetch = originalFetch
  }
})

test('AI 通道：未启用 AI 时直接走本地引擎', async () => {
  const originalFetch = globalThis.fetch
  let called = false
  globalThis.fetch = async () => { called = true; throw new Error('不应调用') }
  try {
    const text = '别再乱买东西了，真相是刚需。评论区聊聊。'
    const score = scoreText(text)
    const bd = await aiAnalyze(text, score, '测评开箱', { ...AI_SETTINGS, useAI: false })
    assert.equal(called, false)
    assert.ok(!bd.reminder.includes('AI 不可用'))
  } finally {
    globalThis.fetch = originalFetch
  }
})

// 清理临时目录
test.after(() => {
  fs.rmSync(tmpDir, { recursive: true, force: true })
})
