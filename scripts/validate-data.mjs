// 数据校验脚本：确保结构化数据契约完整，防止"给人看的清单"退化。
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const dataDir = path.join(__dirname, '..', 'src', 'data')
const read = (n) => JSON.parse(fs.readFileSync(path.join(dataDir, n), 'utf8'))

let errors = 0
const check = (cond, msg) => { if (!cond) { console.error('✗ ' + msg); errors++ } }

const tracks = read('tracks.json')
const breakdowns = read('breakdowns.json')
const hooks = read('hooks.json')

check(tracks.length >= 10, `赛道数量 ${tracks.length} < 10`)
check(breakdowns.length >= 30, `拆解数量 ${breakdowns.length} < 30`)
check(hooks.length >= 12, `钩子公式数量 ${hooks.length} < 12`)

// 拆解必须有 Viral DNA
const dnaFields = ['hook_point', 'beats', 'keywords', 'emotion_curve', 'conversion']
breakdowns.forEach((b, i) => {
  dnaFields.forEach((f) => check(b.dna && b.dna[f] !== undefined, `拆解[${i}] ${b.id} 缺少 dna.${f}`))
  check(typeof b.score === 'number', `拆解[${i}] 缺少 score`)
})

// 钩子必须有可执行字段
const hookFields = ['template', 'example', 'on_screen', 'trap', 'match', 'pattern_type', 'score_base']
hooks.forEach((h, i) => {
  hookFields.forEach((f) => check(h[f] !== undefined, `钩子[${i}] ${h.id} 缺少 ${f}`))
  try { new RegExp(h.match) } catch { check(false, `钩子[${i}] match 不是合法正则: ${h.match}`) }
})

if (errors) { console.error(`\n校验失败：${errors} 处问题`); process.exit(1) }
console.log(`✓ 数据校验通过：${tracks.length} 赛道 / ${breakdowns.length} 拆解 / ${hooks.length} 钩子公式`)
