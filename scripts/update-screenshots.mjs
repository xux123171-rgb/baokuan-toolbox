// 更新 docs/screenshots：工作台（含发布体检）与工具箱实拍图。
import { chromium } from 'playwright'

const BASE = 'http://localhost:4173'
const browser = await chromium.launch({ args: ['--no-proxy-server', '--no-sandbox'] })
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } })
await page.route(/^https?:\/\/(?!localhost|127\.)/, (r) => r.abort())

await page.goto(BASE, { waitUntil: 'domcontentloaded', timeout: 60000 })
await page.waitForTimeout(800)

// 1. 工作台：填示例 → 拆解 → 等待 Toast 消失 → 整页截图
await page.fill('textarea', '别再天天练腹肌了，真相是减脂根本不靠卷腹。30天从0到10万粉，方法就三步。你是不是也遇到过这种情况？评论区聊聊。')
await page.click('button:has-text("开始拆解")')
await page.waitForTimeout(3000)
await page.screenshot({ path: 'docs/screenshots/workbench.png', fullPage: true })
console.log('✓ workbench.png')

// 2. 工具箱：选题灵感页
await page.click('text=工具箱')
await page.click('button:has-text("选题灵感")')
await page.waitForTimeout(500)
await page.screenshot({ path: 'docs/screenshots/toolbox.png', fullPage: true })
console.log('✓ toolbox.png')

await browser.close()
console.log('done')
