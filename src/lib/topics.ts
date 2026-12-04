// ===== 选题灵感生成器 =====
// 解决「今天拍什么」：赛道落点词 × 选题公式，本地批量生成选题方向。
// 纯函数、零依赖。rand 可注入以便测试确定性。

export interface TopicIdea {
  text: string        // 选题方向（可直接当标题骨架）
  angle: string       // 选题公式名
  note: string        // 为什么值得拍 / 执行提示
}

/** 通用选题公式：{落点} 由赛道词典填充 */
const ANGLES: Array<{ name: string; template: string; note: string }> = [
  { name: '避坑清单', template: '{落点}最常见的{N}个坑，第{N2}个几乎人人都中', note: '踩坑类天然高收藏，结尾引导「你中过哪个」' },
  { name: '反常识', template: '别再{落点}了，{落点}根本不用这么累', note: '开头必须立刻给出新答案，否则像标题党' },
  { name: '亲测对比', template: '我试了{N}种{落点}方法，只有这种坚持下来了', note: '过程可拍成对比画面，翻车片段别剪掉，真实感就是流量' },
  { name: '时间挑战', template: '从零开始{落点}，第{N}天记录：变化比我预期的大', note: '系列选题：能连更就是完播与关注双引擎' },
  { name: '新手vs老手', template: '{落点}新手和老手，差的就是这一步', note: '用画面对比呈现，比口述更有说服力' },
  { name: '内幕揭秘', template: '{落点}这行不会主动告诉你的{N}件事', note: '信息差选题，注意内容可验证，别瞎编内幕' },
  { name: '预算约束', template: '{预算}{落点}到底行不行？结果出乎意料', note: '预算数字越具体越抓人（10 元/3 天/100 块）' },
  { name: '身份吐槽', template: '只有{落点}过的人才懂：这{N}个瞬间', note: '共鸣选题，评论区会自己长出来' },
  { name: '流程拆解', template: '{落点}一次搞定的完整流程，跟着做就行', note: '干货类基本盘，记得分步骤上屏幕文字' },
  { name: '决策对比', template: '{落点}到底选 A 还是 B？一条视频讲清楚', note: '先立判断标准再给结论，比直接卖答案可信' },
]

/** 各赛道落点词典：越具体越好拍 */
const TRACK_SUBJECTS: Record<string, string[]> = {
  口播干货: ['日更计划', '选题库搭建', '口播开头', '脚本拆解', '涨粉复盘', '完播率优化'],
  变装卡点: ['换装转场', '卡点节奏', '一对多分饰', '低价变装', '团建变装'],
  剧情反转: ['办公室剧情', '家庭日常', '闺蜜日常', '反向套路', '身份错位'],
  测评开箱: ['网红产品', '百元好物', '平替产品', '新品首发', '智商税产品'],
  街访采访: ['上班族问题', '情感街访', '消费观念', '职场话题', '留学生话题'],
  AI工具演示: ['AI 写作', 'AI 做图', 'AI 剪辑', '效率工作流', 'AI 副业'],
  生活Vlog: ['独居日常', '租房改造', '一人食', '周末记录', '下班后的生活'],
  知识科普: ['冷知识', '历史细节', '心理效应', '经济常识', '健康误区'],
  运动健身: ['居家训练', '减脂计划', '体态改善', '新手入门', '一个月蜕变'],
  美食探店: ['苍蝇馆子', '连锁新品', '夜市小吃', '人均对比', '外卖测评'],
  数码测评: ['千元机', '效率软件', '平板学习', '耳机横评', '桌面好物'],
  职场日常: ['求职简历', '面试复盘', '裸辞决定', '副业尝试', '汇报技巧'],
}

const BUDGETS = ['10 块钱', '100 块', '50 块', '一顿饭钱']

function fill(template: string, subject: string, rand: () => number): string {
  return template.replace(/\{([^}]+)\}/g, (_m, slot: string) => {
    if (slot === 'N') return String([3, 5, 7][Math.floor(rand() * 3)])
    if (slot === 'N2') return String([1, 2, 3][Math.floor(rand() * 3)])
    if (slot === '预算') return BUDGETS[Math.floor(rand() * BUDGETS.length)]
    return subject
  })
}

/** 模糊匹配赛道：精确 → 前缀包含 */
export function topicSubjects(track: string): string[] {
  if (TRACK_SUBJECTS[track]) return TRACK_SUBJECTS[track]
  const key = Object.keys(TRACK_SUBJECTS).find(
    (k) => k.startsWith(track) || track.startsWith(k)
  )
  return key ? TRACK_SUBJECTS[key] : TRACK_SUBJECTS['口播干货']
}

/** 生成选题灵感（默认 8 条，去重，rand 可注入） */
export function generateTopics(track: string, count = 8, rand: () => number = Math.random): TopicIdea[] {
  const subjects = topicSubjects(track)
  if (!subjects.length) return []
  const out: TopicIdea[] = []
  const seen = new Set<string>()
  // 每条用不同公式 × 轮换落点词，保证多样性
  for (let i = 0; i < ANGLES.length * 2 && out.length < Math.min(count, ANGLES.length); i++) {
    const angle = ANGLES[i % ANGLES.length]
    const subject = subjects[Math.floor(rand() * subjects.length) % subjects.length]
    const text = fill(angle.template, subject, rand)
    if (seen.has(text)) continue
    seen.add(text)
    out.push({ text, angle: angle.name, note: angle.note })
  }
  return out
}

export const TOPIC_ANGLES: string[] = ANGLES.map((a) => a.name)
