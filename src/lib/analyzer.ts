// 拆解引擎：把一段文案变成结构化报告
// 两条路径：本地规则引擎（永远可用） + AI 增强（可选 key）
import type { GeneratedBreakdown, HookFormula, ScoreResult, Settings } from '../types'
import hooksData from '../data/hooks.json'
import breakdownsData from '../data/breakdowns.json'

const hooks = hooksData as HookFormula[]
const breakdowns = breakdownsData as any[]

/** 从文案里抽取关键词：优先用浏览器内置中文分词，降级为正则 */
function extractKeywords(text: string): string[] {
  const stop = new Set(['这个','一个','什么','怎么','我们','你们','他们','可以','就是','不是','没有','还是','已经','因为','所以','如果','但是','这条','这条能','一下','真的','其实','知道','自己','大家','大家看看','一个','没有','而且','然后','这样','那样','很多','一些','方法','视频'])
  const counts = new Map<string, number>()
  const Segmenter = (Intl as any).Segmenter
  if (Segmenter) {
    // 内置中文分词器：按语义边界切词，不会把词拦腰截断
    const seg = new Segmenter('zh', { granularity: 'word' })
    for (const part of seg.segment(text)) {
      const w = (part as any).segment.trim()
      if ((part as any).isWordLike && w.length >= 2 && !stop.has(w)) {
        counts.set(w, (counts.get(w) || 0) + 1)
      }
    }
  }
  // 数字/英文词条单独补充
  for (const m of text.match(/\d+[个天周月元%倍万]?|[A-Za-z]{2,}/g) || []) {
    counts.set(m, (counts.get(m) || 0) + 1)
  }
  if (counts.size === 0) {
    for (const w of text.match(/[\u4e00-\u9fa5]{2,4}/g) || []) {
      if (!stop.has(w)) counts.set(w, (counts.get(w) || 0) + 1)
    }
  }
  return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6).map(([w]) => w)
}

/** 本地规则引擎：基于命中的钩子公式 + 文案特征生成拆解 */
export function localAnalyze(input: string, score: ScoreResult, track: string): GeneratedBreakdown {
  const text = input.trim()
  const matched: HookFormula[] = score.matched_hooks
  const keywords = extractKeywords(text)
  const firstLine = text.split(/[。！？\n]/)[0].slice(0, 40) || text.slice(0, 40)

  // 钩子诊断
  const hookDesc = matched.length
    ? `开头使用了「${matched[0].name}」结构：${matched[0].template}。${matched[0].trap ? '注意：' + matched[0].trap : ''}`
    : `开头是「${firstLine}」。目前缺少明确的爆款钩子公式，建议套用：${hooks[0].template}`

  // 结构拆解
  const structure: string[] = []
  structure.push(`【0-3s 钩子】${text.slice(0, Math.min(30, text.length))}…——${matched[0] ? '命中' + matched[0].name : '建议抛出反常识结论或具体数字'}`)
  structure.push('【3-20s 展开】给出证据、步骤或转折，让观众获得可带走的价值')
  structure.push('【20-30s 收尾】总结核心观点 + 抛开放式问题引导评论')

  // 屏幕文字
  const on_screen: string[] = []
  if (matched[0]) on_screen.push(matched[0].on_screen)
  on_screen.push('关键词高亮：' + keywords.slice(0, 3).join(' / '))
  on_screen.push('结尾定格：评论区聊聊你的看法')

  // 改编脚本：套用最强公式
  const best = matched[0] || hooks[0]
  const rewrite = `【改编脚本 · ${best.name}】\n${best.template.replace(/\{[^}]+\}/g, (ph) => {
    const slot: Record<string, string> = {
      '常见做法': '每天盲目发视频', '反转结论': '先做对选题再发', '时间': '30天', '惊人结果': '涨粉10万',
      '目标人群': '新手', '具体痛点': '发了20条没人看', '特定身份': '新手博主', '具体收益': '少走半年弯路',
      '东西': '副业方向', 'X': '3', '转折事件': '把标题改了3次', '核心道理': '封面决定点击',
      '损失': '少赚一套房', '场景': '做账号', '差距结果': '他起量你凉凉',
      '关键点': '选题维度', '权威来源': '大厂运营', '方法': '选题法', '争议话题': '努力能不能改命',
      '主题': '剪辑技巧', 'N': '5', '人群': '30岁还没存款的人', '扎心但真实的一句话': '你不是不努力，是没选对赛道',
      '技能': '手机剪辑', '结果': '出大片', '错误行为': '急着交定金', '证据': '3条视频', '常见观点': '涨粉要靠日更',
    }
    const key = ph.replace(/[{}]/g, '')
    return slot[key] || ph.replace(/[{}]/g, '…')
  })}`

  // A/B 变体
  const variants = [
    `变体A（反常识版 · ${track}）：别再${keywords[0] || '盲目跟风'}了，真相藏在第 2 步`,
    `变体B（数字版 · ${track}）：3 分钟讲清「${keywords[1] || keywords[0] || '这件事'}」，新手也能上手`,
    `变体C（悬念版 · ${track}）：我${keywords[0] || '试错'}了 30 天才发现，问题根本不在你以为的地方`,
  ]

  return {
    hook: hookDesc,
    structure,
    keywords,
    rewrite,
    variants,
    on_screen,
    reminder: best.trap || '避免标题党：钩子承诺的内容，正文必须兑现。',
  }
}

/** 去掉对象/数组末尾的尾随逗号（"a",] → "a"]），跳过字符串字面量内部，避免误伤正文里的逗号 */
function stripTrailingCommas(s: string): string {
  let out = ''
  let inString = false
  let escaped = false
  for (let i = 0; i < s.length; i++) {
    const ch = s[i]
    if (inString) {
      out += ch
      if (escaped) escaped = false
      else if (ch === '\\') escaped = true
      else if (ch === '"') inString = false
      continue
    }
    if (ch === '"') { inString = true; out += ch; continue }
    if (ch === ',') {
      let j = i + 1
      while (j < s.length && /\s/.test(s[j])) j++
      if (s[j] === '}' || s[j] === ']') continue // 丢弃该逗号
    }
    out += ch
  }
  return out
}

/** 宽松解析模型返回的 JSON：兼容 ```json 代码块、前后解释文字、尾随逗号等常见瑕疵 */
function parseJsonLoose(content: string): any {
  let s = content.trim()
  // 去掉 ```json ... ``` 代码块
  const fence = s.match(/```(?:json)?\s*([\s\S]*?)```/i)
  if (fence) s = fence[1].trim()
  // 截取第一个 { 到最后一个 } 之间的内容（忽略前后解释文字）
  const start = s.indexOf('{')
  const end = s.lastIndexOf('}')
  if (start >= 0 && end > start) s = s.slice(start, end + 1)
  // 模型常在数组/对象最后一项后留尾随逗号，标准 JSON.parse 会报错
  return JSON.parse(stripTrailingCommas(s))
}

/** 只保留非空字符串项，避免模型返回脏数据（数字/对象/null）污染 UI；全无效则回退 */
function stringArray(value: unknown, fallback: string[]): string[] {
  if (!Array.isArray(value)) return fallback
  const cleaned = value.filter((v): v is string => typeof v === 'string' && v.trim().length > 0)
  return cleaned.length ? cleaned : fallback
}

/** AI 增强拆解（可选，走 OpenAI 兼容端点） */
export async function aiAnalyze(
  input: string,
  score: ScoreResult,
  track: string,
  settings: Settings,
): Promise<GeneratedBreakdown> {
  const base = localAnalyze(input, score, track)
  if (!settings.useAI || !settings.aiApiKey) return base

  const prompt = `你是短视频爆款拆解专家。请把下面这段文案拆成可执行报告，用 JSON 返回，字段严格为：
hook(字符串), structure(字符串数组3项), keywords(字符串数组), rewrite(字符串), variants(字符串数组3项), on_screen(字符串数组), reminder(字符串)。

要求：
- hook 指出用了什么钩子技巧，给出改进建议
- structure 按 0-3s / 3-20s / 20-30s 三段拆解
- rewrite 给出一版可直接拍的改编脚本
- variants 给 3 个不同角度的 A/B 变体
- reminder 指出翻车点

只返回 JSON，不要其他文字。

文案：${input}
赛道：${track}
评分维度：${score.dimensions.map(d => d.label + d.score).join(', ')}
命中公式：${score.matched_hooks.map(h => h.name).join('、') || '无'}`

  try {
    // 请求体：智谱推理模型（4.7 / 4.5 / z1）需关闭思考，否则 token 全花在推理上、正文为空
    const model = settings.aiModel.toLowerCase()
    const isReasoning = /4\.7|4\.5|z1|thinking|reasoner|r1|deepseek-r1|o[13]/.test(model)
    const payload: Record<string, any> = {
      model: settings.aiModel,
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.7,
      max_tokens: 1500,
    }
    if (isReasoning) payload.thinking = { type: 'disabled' }

    const url = `${settings.aiBaseUrl.replace(/\/$/, '')}/chat/completions`
    let content = ''
    // 免费模型偶发 429 限流，自动重试（最多 3 次）
    for (let attempt = 0; attempt < 3; attempt++) {
      const resp = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${settings.aiApiKey}`,
        },
        body: JSON.stringify(payload),
      })
      if (resp.status === 429 && attempt < 2) {
        await new Promise((r) => setTimeout(r, 1200 * (attempt + 1)))
        continue
      }
      if (!resp.ok) throw new Error(`AI HTTP ${resp.status}`)
      const data = await resp.json()
      content = data.choices?.[0]?.message?.content || ''
      if (content) break
    }
    if (!content) throw new Error('AI 返回为空')
    const parsed = parseJsonLoose(typeof content === 'string' ? content : JSON.stringify(content))
    return {
      hook: typeof parsed.hook === 'string' && parsed.hook.trim() ? parsed.hook : base.hook,
      structure: stringArray(parsed.structure, base.structure),
      keywords: stringArray(parsed.keywords, base.keywords),
      rewrite: typeof parsed.rewrite === 'string' && parsed.rewrite.trim() ? parsed.rewrite : base.rewrite,
      variants: stringArray(parsed.variants, base.variants),
      on_screen: stringArray(parsed.on_screen, base.on_screen),
      reminder: typeof parsed.reminder === 'string' && parsed.reminder.trim() ? parsed.reminder : base.reminder,
    }
  } catch (err) {
    console.warn('AI 增强失败，降级为本地引擎：', err)
    return { ...base, reminder: `（AI 不可用，已用本地规则引擎）${base.reminder}` }
  }
}

/** 从案例库按赛道取推荐案例 */
export function recommendCases(track: string, limit = 3) {
  return breakdowns.filter((b) => b.track === track).slice(0, limit)
}
