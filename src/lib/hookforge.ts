// ===== 钩子工坊引擎 =====
// 原则：模板不是"给人看的清单"，而是"可套用的规则"。
// 把用户主题词按槽位词典填入 39 条钩子公式，本地生成、零依赖、可重掷。

import type { HookFormula } from '../types'
import hooksData from '../data/hooks.json'

export const HOOKS: HookFormula[] = hooksData as HookFormula[]

/** 槽位填充函数：接收主题词，返回贴合该公式的短语 */
type SlotFn = (topic: string) => string

/** 中性常量池：与主题无关的槽位每次随机取一个，增加变化 */
const POOL: Record<string, string[]> = {
  时间: ['30 天', '7 天', '21 天', '一个月'],
  短时间: ['10 分钟', '5 分钟', '半小时'],
  长时间: ['一个通宵', '一整天', '一星期'],
  年数: ['5', '8', '10'],
  N: ['3', '5', '7'],
  X: ['2', '4', '6'],
  具体数字: ['5', '7', '9'],
  关键点: ['有没有复盘', '反馈的质量', '方法的颗粒度'],
  核心道理: ['方法比努力重要', '方向错了努力白费', '少即是多'],
}

/** 槽位词典：占位符名 → (主题词) => 短语。覆盖 hooks.json 全部 74 个槽位 */
export const SLOT_DICT: Record<string, SlotFn> = {
  常见做法: (t) => `瞎折腾${t}`,
  反转结论: (t) => `${t}的关键根本不在努力`,
  惊人结果: (t) => `让${t}见效`,
  目标人群: (t) => `搞${t}的人`,
  具体痛点: () => `认真做了却没效果`,
  特定身份: (t) => `${t}新手`,
  具体收益: () => `少走三年弯路`,
  东西: (t) => `${t}方法`,
  转折事件: (t) => `在${t}上白忙了一场`,
  错误行为: (t) => `无脑刷${t}教程`,
  损失: () => `白白浪费时间`,
  场景: (t) => `做${t}`,
  差距结果: () => `有人三个月见效，有人半年没动静`,
  权威来源: () => `专业选手`,
  方法: (t) => `${t}训练法`,
  争议话题: (t) => `学${t}要不要先花钱报班`,
  主题: (t) => `${t}误区`,
  人群: (t) => `正在${t}路上的人`,
  扎心但真实的一句话: () => `你不是没天赋，只是还没找对方法`,
  真实进展: (t) => `${t}终于有点感觉了`,
  意外发现: () => `比计划快了两周`,
  常见观点: (t) => `${t}必须报班才行`,
  证据: () => `自己零基础跑通的完整记录`,
  技能: (t) => `${t}的基本功`,
  结果: () => `上手就能练`,
  努力行为: (t) => `拼命堆时间搞${t}`,
  反直觉结果: () => `越没进步`,
  解释: () => `方法错了`,
  昂贵物品: (t) => `上千块的${t}课程`,
  平替方案: () => `免费公开课`,
  效果: () => `做到八成效果`,
  预期: (t) => `${t}靠坚持就行`,
  反转结果: () => `卡在方法上`,
  高难结果: (t) => `两周跑通${t}`,
  行业: (t) => `${t}这行`,
  内幕: () => `真话`,
  A数据: () => `3 条`,
  结果A: () => `都没火`,
  B数据: () => `1 条`,
  结果B: () => `爆了`,
  很多人: () => `大家`,
  扎心: () => `残酷`,
  '身份/状态': (t) => `${t}天赋型选手`,
  热门产品: (t) => `网红${t}课`,
  '产品/做法': (t) => `${t}课`,
  点: () => `反馈的质量`,
  '放弃/否定': (t) => `放弃${t}`,
  特定人群: (t) => `喜欢${t}的人`,
  挑战行为: (t) => `跟我一起每天练${t}`,
  假设情境: (t) => `给你一个月专心搞${t}`,
  会怎么做: () => `会怎么安排`,
  看似免费的东西: (t) => `${t}免费教程`,
  隐藏成本: () => `贵在时间`,
  工具类型: (t) => `${t}工具`,
  大众认知: (t) => `"${t}靠天赋"`,
  数据结论: () => `练对方法的人赢面更大`,
  '副业/项目': (t) => `${t}`,
  主流建议: (t) => `一上来就猛练${t}`,
  反主流做法: () => `先把基本功拆开练`,
  工具: (t) => `你手机里的${t}工具`,
  功能: () => `省一半时间的用法`,
  时间前: (t) => `刚开始搞${t}时`,
  时间后: () => `现在`,
}

function pick(poolKey: string, rand: () => number): string {
  const pool = POOL[poolKey]
  return pool ? pool[Math.floor(rand() * pool.length) % pool.length] : ''
}

/** 用槽位词典 + 随机池填充一条模板。rand 可注入以便测试确定性 */
export function fillTemplate(template: string, topic: string, rand: () => number = Math.random): string {
  const t = topic.trim()
  return template.replace(/\{([^}]+)\}/g, (_m, slot: string) => {
    if (POOL[slot]) return pick(slot, rand)
    const fn = SLOT_DICT[slot]
    return fn ? fn(t) : t
  })
}

/** 生成的钩子条目 */
export interface GeneratedHook {
  text: string          // 生成的钩子文案
  formula: HookFormula  // 来源公式
}

/** 批量生成：每个公式一条。count 控制数量（按 score_base 降序取前 N 条可保证质量下限） */
export function generateHooks(topic: string, count = 12, rand: () => number = Math.random): GeneratedHook[] {
  const t = topic.trim()
  if (!t) return []
  const all = HOOKS.map((formula) => ({
    text: fillTemplate(formula.template, t, rand),
    formula,
  }))
  // 公式质量分高的排前面，同分保持原始顺序
  all.sort((a, b) => b.formula.score_base - a.formula.score_base)
  return all.slice(0, Math.max(1, Math.min(count, all.length)))
}

/** 钩子公式类别列表（按首条出现顺序） */
export const HOOK_CATEGORIES: string[] = [...new Set(HOOKS.map((h) => h.category))]
