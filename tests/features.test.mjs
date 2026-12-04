// 新功能单元测试：钩子工坊、A/B 对比、报告统计、备份校验。
// 与 engine.test.mjs 相同策略：esbuild 打包 TS 为临时 CJS 后加载真实逻辑。
import test from 'node:test'
import assert from 'node:assert/strict'
import { buildSync } from 'esbuild'
import { createRequire } from 'node:module'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const root = path.join(__dirname, '..')
const tmpDir = path.join(root, '.test-build', 'features')
fs.mkdirSync(tmpDir, { recursive: true })

const require = createRequire(import.meta.url)
for (const name of ['hookforge', 'compare', 'stats', 'scoring']) {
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
const hookforge = require(path.join(tmpDir, 'hookforge.cjs'))
const compare = require(path.join(tmpDir, 'compare.cjs'))
const stats = require(path.join(tmpDir, 'stats.cjs'))
const { scoreText } = require(path.join(tmpDir, 'scoring.cjs'))

// storage.ts 依赖 localStorage（浏览器 API），单测里用极简 stub 注入
const store = new Map()
globalThis.localStorage = {
  getItem: (k) => store.get(k) ?? null,
  setItem: (k, v) => store.set(k, String(v)),
  removeItem: (k) => store.delete(k),
}
buildSync({
  entryPoints: [path.join(root, 'src', 'lib', 'storage.ts')],
  outfile: path.join(tmpDir, 'storage.cjs'),
  bundle: true, platform: 'node', format: 'cjs', loader: { '.json': 'json' }, logLevel: 'silent',
})
const storage = require(path.join(tmpDir, 'storage.cjs'))

// ===== 钩子工坊 =====

test('钩子生成：无主题词返回空数组', () => {
  assert.deepEqual(hookforge.generateHooks(''), [])
  assert.deepEqual(hookforge.generateHooks('   '), [])
})

test('钩子生成：填入主题词且替换全部占位符', () => {
  const hooks = hookforge.generateHooks('健身', 39, () => 0)
  assert.equal(hooks.length, 39)
  for (const h of hooks) {
    assert.ok(!/\{[^}]+\}/.test(h.text), `模板占位符未替换干净: ${h.text}`)
    assert.ok(h.text.trim().length >= 8, `生成结果过短: ${h.text}`)
    assert.ok(h.formula.id.startsWith('h'))
  }
  // 部分公式（清单/数据类）天然不含主题词，只要求多数钩子带主题
  const withTopic = hooks.filter((h) => h.text.includes('健身')).length
  assert.ok(withTopic >= hooks.length * 0.7, `含主题词的钩子过少: ${withTopic}/${hooks.length}`)
})

test('钩子生成：随机池让两次生成不同（确定性注入下相同）', () => {
  const a = hookforge.generateHooks('副业', 10, () => 0.1)
  const b = hookforge.generateHooks('副业', 10, () => 0.1)
  assert.deepEqual(a.map((x) => x.text), b.map((x) => x.text)) // 同种子结果一致
  const c = hookforge.generateHooks('副业', 10, () => 0.9)
  assert.notDeepEqual(a.map((x) => x.text), c.map((x) => x.text)) // 不同种子结果不同
})

test('钩子生成：按公式质量分降序取前 N', () => {
  const hooks = hookforge.generateHooks('育儿', 5, () => 0.5)
  for (let i = 1; i < hooks.length; i++) {
    assert.ok(hooks[i - 1].formula.score_base >= hooks[i].formula.score_base)
  }
})

test('钩子公式库：类别列表非空且每条公式结构完整', () => {
  assert.ok(hookforge.HOOK_CATEGORIES.length >= 10)
  for (const f of hookforge.HOOKS) {
    assert.ok(f.template && f.trap && f.on_screen && f.match)
  }
})

// ===== A/B 对比 =====

test('A/B 对比：强文案胜过弱文案', () => {
  const strong = '别再天天练腹肌了，真相是减脂根本不靠卷腹。30天从0到10万粉，方法就三步。你是不是也遇到过？评论区聊聊。'
  const weak = '今天随便聊聊关于减脂和健身的一些事情，大家可以看一看，了解一下相关的内容和知识。'
  const r = compare.compareTexts(strong, weak)
  assert.equal(r.winner, 'a')
  assert.ok(r.delta > 2)
  assert.ok(r.dims.length === 6)
  assert.ok(r.advice.includes('A 版胜出'))
})

test('A/B 对比：完全相同的文案判平手', () => {
  const t = '别再瞎刷题了，真相是面试考的是系统设计。我准备了三个月，最后发现方法只有三步，建议收藏。'
  const r = compare.compareTexts(t, t)
  assert.equal(r.winner, 'tie')
  assert.equal(r.delta, 0)
})

test('A/B 对比：维度差值与 better 标注一致', () => {
  const strong = '新手妈妈注意了，这条能帮你省下三千块。我踩过坑，千万别急着交定金。建议收藏，评论区说说你的经历。'
  const weak = '说一下关于新手妈妈买奶粉的一些事情，大家看看，了解一下，希望对你们有一点帮助，就这样。'
  const r = compare.compareTexts(strong, weak)
  for (const d of r.dims) {
    assert.equal(d.diff, d.aScore - d.bScore)
    assert.equal(d.better, d.diff > 0 ? 'a' : d.diff < 0 ? 'b' : 'tie')
  }
})

// ===== 报告统计 =====

function makeReport(total, grade, track, aiEnhanced, createdAt) {
  const score = scoreText('别再天天练腹肌了，真相是减脂根本不靠卷腹。30天从0到10万粉，方法就三步，评论区聊聊。')
  // 用真实评分结构，只覆盖 total/grade 以便测试统计口径
  score.total = total
  score.grade = grade
  return { id: `r-${createdAt}`, createdAt, input: '测试文案', track, score, breakdown: { hook: '', structure: [], keywords: [], rewrite: '', variants: [], on_screen: [], reminder: '' }, aiEnhanced }
}

test('报告统计：计数/均分/最高分/AI 占比', () => {
  const reports = [
    makeReport(90, 'S', '健身', true, 1000),
    makeReport(70, 'B', '健身', false, 2000),
    makeReport(80, 'A', '育儿', false, 3000),
  ]
  const s = stats.reportStats(reports)
  assert.equal(s.count, 3)
  assert.equal(s.avg, 80)
  assert.equal(s.best, 90)
  assert.equal(s.aiRatio, 33)
  assert.deepEqual(s.gradeDist, { S: 1, A: 1, B: 1, C: 0, D: 0 })
})

test('报告统计：趋势按时间升序、空报告返回零值', () => {
  const reports = [
    makeReport(70, 'B', '健身', false, 2000),
    makeReport(90, 'S', '育儿', false, 1000), // 存储顺序为旧→新打乱
  ]
  const s = stats.reportStats(reports)
  assert.deepEqual(s.trend, [90, 70]) // 旧(1000)在前
  const empty = stats.reportStats([])
  assert.equal(empty.count, 0)
  assert.equal(empty.avg, 0)
  assert.deepEqual(empty.trend, [])
})

test('迷你趋势图：点位数与数据一致、单值也有输出', () => {
  const pts = stats.sparklinePoints([50, 80, 65])
  assert.equal(pts.split(' ').length, 3)
  for (const p of pts.split(' ')) {
    const [x, y] = p.split(',').map(Number)
    assert.ok(x >= 0 && x <= 160 && y >= 0 && y <= 40)
  }
  assert.equal(stats.sparklinePoints([]), '')
  assert.ok(stats.sparklinePoints([88]).includes(','))
})

test('评级分布列表：固定 S→D 顺序且百分比正确', () => {
  const list = stats.gradeDistList({ S: 1, A: 3, B: 0, C: 0, D: 0 })
  assert.deepEqual(list.map((g) => g.grade), ['S', 'A', 'B', 'C', 'D'])
  assert.equal(list[0].pct, 25)
  assert.equal(list[1].pct, 75)
})

test('赛道排行：按次数降序', () => {
  const top = stats.topTracks({ 健身: 2, 育儿: 5, 副业: 1 })
  assert.deepEqual(top.map((t) => t.track), ['育儿', '健身', '副业'])
})

// ===== 备份导出 / 导入 =====

test('备份导出：包含报告与设置，但绝不包含 API Key', () => {
  const report = makeReport(85, 'A', '健身', false, Date.now())
  const settings = { aiBaseUrl: 'https://x/v1', aiApiKey: 'sk-secret-should-not-export', aiModel: 'test', useAI: true, weights: { specificity: 0.2 } }
  const json = storage.exportBackup([report], settings)
  assert.ok(!json.includes('sk-secret-should-not-export'), 'API Key 泄漏进备份文件')
  const d = JSON.parse(json)
  assert.equal(d.app, 'baokuan-toolbox')
  assert.equal(d.version, 1)
  assert.equal(d.reports.length, 1)
  assert.equal(d.settings.aiBaseUrl, 'https://x/v1')
})

test('备份导入：合法文件可恢复，非法文件返回 null', () => {
  const report = makeReport(85, 'A', '健身', false, Date.now())
  const good = storage.exportBackup([report], { aiBaseUrl: 'u', aiApiKey: 'k', aiModel: 'm', useAI: false, weights: {} })
  const parsed = storage.parseBackup(good)
  assert.ok(parsed)
  assert.equal(parsed.reports.length, 1)

  for (const bad of ['', 'not json', '{}', '{"app":"wrong"}', '{"app":"baokuan-toolbox","version":2}', '{"app":"baokuan-toolbox","version":1}']) {
    assert.equal(storage.parseBackup(bad), null, `应拒绝: ${bad || '(空)'}`)
  }
})

test('备份导入：报告逐条校验，脏数据整条丢弃', () => {
  const good = makeReport(85, 'A', '健身', false, Date.now())
  const bad = { id: 123 } // 缺关键字段
  const raw = JSON.stringify({ app: 'baokuan-toolbox', version: 1, exportedAt: 0, reports: [good, bad], settings: { useAI: false } })
  const parsed = storage.parseBackup(raw)
  assert.ok(parsed)
  assert.equal(parsed.reports.length, 1, '应只保留合法的 1 条')
})

test('备份导入：应用备份时保留本机 API Key', () => {
  const report = makeReport(85, 'A', '健身', false, Date.now())
  const good = storage.exportBackup([report], { aiBaseUrl: 'u', aiApiKey: 'k', aiModel: 'm', useAI: false, weights: {} })
  const parsed = storage.parseBackup(good)
  const current = { aiBaseUrl: 'old', aiApiKey: 'local-key-keep-me', aiModel: 'old-model', useAI: true, weights: { specificity: 0.3 } }
  const applied = storage.applyBackup(parsed, current)
  assert.equal(applied.settings.aiApiKey, 'local-key-keep-me')
  assert.equal(applied.reports.length, 1)
  // 写入 localStorage 生效
  assert.equal(JSON.parse(store.get('baokuan_reports_v1')).length, 1)
})

// ===== 收藏 =====

test('收藏：切换与持久化', () => {
  assert.deepEqual(storage.loadFavorites(), [])
  let favs = storage.toggleFavorite('b01')
  assert.deepEqual(favs, ['b01'])
  assert.deepEqual(storage.loadFavorites(), ['b01'])
  favs = storage.toggleFavorite('b01')
  assert.deepEqual(favs, [])
  assert.deepEqual(storage.loadFavorites(), [])
})

// ===== 主题解析（theme.ts） =====
buildSync({
  entryPoints: [path.join(root, 'src', 'lib', 'theme.ts')],
  outfile: path.join(tmpDir, 'theme.cjs'),
  bundle: true, platform: 'node', format: 'cjs', logLevel: 'silent',
})
const theme = require(path.join(tmpDir, 'theme.cjs'))

test('主题：跟随系统时按系统暗色偏好决定', () => {
  assert.equal(theme.resolveTheme('system', true), 'dark')
  assert.equal(theme.resolveTheme('system', false), 'light')
  assert.equal(theme.resolveTheme('dark', false), 'dark')
  assert.equal(theme.resolveTheme('light', true), 'light')
})

test('主题：切换循环 system → light → dark → system', () => {
  assert.equal(theme.nextThemePref('system'), 'light')
  assert.equal(theme.nextThemePref('light'), 'dark')
  assert.equal(theme.nextThemePref('dark'), 'system')
})

// ===== CSV 导出（csv.ts） =====
buildSync({
  entryPoints: [path.join(root, 'src', 'lib', 'csv.ts')],
  outfile: path.join(tmpDir, 'csv.cjs'),
  bundle: true, platform: 'node', format: 'cjs', logLevel: 'silent',
})
const csv = require(path.join(tmpDir, 'csv.cjs'))

test('CSV：单元格转义覆盖逗号/引号/换行', () => {
  assert.equal(csv.csvCell('普通'), '普通')
  assert.equal(csv.csvCell('有,逗号'), '"有,逗号"')
  assert.equal(csv.csvCell('有"引号'), '"有""引号"')
  assert.equal(csv.csvCell('有\n换行'), '"有\n换行"')
  assert.equal(csv.csvCell(88), '88')
})

test('CSV：批量导出含表头、逐行对齐、BOM 存在', () => {
  const rows = [
    { index: 1, text: '第一条,文案', total: 82, grade: 'A', dims: [{ label: '具体性', score: 80 }, { label: '反差感', score: 90 }] },
    { index: 2, text: '第二条文案', total: 65, grade: 'B', dims: [{ label: '具体性', score: 60 }, { label: '反差感', score: 70 }] },
  ]
  const out = csv.batchToCsv(rows)
  const lines = out.split('\r\n')
  assert.equal(lines.length, 3)
  assert.ok(lines[0].startsWith('序号,总分,评级,文案'))
  assert.ok(lines[0].includes('具体性分'))
  assert.ok(lines[1].includes('"第一条,文案"'))
  const bom = csv.batchToCsvWithBom(rows)
  assert.ok(bom.startsWith('\uFEFF'), 'BOM 头必须存在（Excel 中文兼容）')
})
