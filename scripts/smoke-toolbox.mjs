// 工具箱冒烟测试：浏览器里逐个工具真实操作一遍。
// 用法：node scripts/smoke-toolbox.mjs（需先 npm run build && npm run preview）
import { chromium } from 'playwright'

const BASE = process.env.BASE_URL || 'http://localhost:4173'
let failures = 0

function check(name, cond, extra = '') {
  if (cond) console.log(`  ✓ ${name}`)
  else { failures++; console.log(`  ✗ ${name} ${extra}`) }
}

const browser = await chromium.launch({ args: ['--no-proxy-server', '--no-sandbox'] })
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } })
const errors = []
page.on('pageerror', (e) => errors.push(String(e)))

console.log('== 工具箱冒烟测试 ==')
// 拦截外部请求（字体等），沙箱网络下会挂起导致 load 超时
await page.route(/^https?:\/\/(?!localhost|127\.)/, (route) => route.abort())
await page.goto(BASE, { waitUntil: 'domcontentloaded', timeout: 60000 })
await page.click('text=工具箱')
await page.waitForTimeout(400)

// 1. 脚本节拍器
console.log('[脚本节拍器]')
const beatsBox = page.locator('textarea').first()
await beatsBox.fill('别再天天练腹肌了，真相是减脂根本不靠卷腹。30天从0到10万粉，方法就三步。第一步先算热量缺口。第二步控制饮食结构。第三步每周复盘一次数据。觉得有用的话，评论区扣1。')
await page.waitForTimeout(300)
check('节拍条目出现', await page.locator('text=钩子').first().isVisible())
check('节奏诊断出现', await page.locator('h4:has-text("节奏诊断")').isVisible())
await page.click('text=复制节拍表').catch(() => {})

// 2. 标题工坊
console.log('[标题工坊]')
await page.click('button:has-text("标题工坊")')
await page.fill('input[type="text"]', '健身')
await page.waitForTimeout(300)
check('标题候选出现', await page.locator('text=数字清单').first().isVisible())
check('长度体检出现', await page.locator('text=合规').first().isVisible())

// 3. 话题标签推荐
console.log('[话题标签推荐]')
await page.click('button:has-text("话题标签推荐")')
await page.selectOption('select', { label: '职场日常' })
await page.fill('textarea', '新手求职避坑，面试前一定要查这家公司的背调')
await page.waitForTimeout(300)
check('标签 chip 出现', await page.locator('.chip:has-text("#")').first().isVisible())

// 4. 发布时间参考
console.log('[发布时间参考]')
await page.click('button:has-text("发布时间参考")')
await page.waitForTimeout(300)
check('抖音时段表出现', await page.locator('text=抖音').first().isVisible())
check('下一窗口标记出现', await page.locator('text=下一个窗口').first().isVisible())

// 5. 数据漏斗估算
console.log('[数据漏斗估算]')
await page.click('button:has-text("数据漏斗估算")')
await page.fill('input[type="number"]', '50000')
await page.waitForTimeout(300)
check('三档估算出现', await page.locator('text=乐观').first().isVisible())
check('涨粉估算出现', await page.locator('text=涨粉').first().isVisible())

check('无页面 JS 错误', errors.length === 0, errors.join(' | '))

await page.screenshot({ path: '/tmp/toolbox.png', fullPage: true })
await browser.close()
console.log(failures === 0 ? '\n✅ 工具箱冒烟测试全部通过' : `\n❌ ${failures} 项失败`)
process.exit(failures === 0 ? 0 : 1)
