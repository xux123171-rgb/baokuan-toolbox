// ===== 发布合规体检 =====
// 本地词库检测文案中的风险表达：广告法极限词、功效夸大、诱导互动、医疗宣称。
// 纯函数、零依赖、离线可用；只提示不阻断，建议替换词由人最终判断。

export type RiskCategory = 'extreme' | 'exaggerate' | 'induce' | 'medical'

export interface ComplianceHit {
  word: string
  category: RiskCategory
  index: number          // 首次出现位置
  suggestion: string     // 建议替换表达
}

export interface ComplianceResult {
  hits: ComplianceHit[]
  level: 'clean' | 'low' | 'medium' | 'high'
  summary: string
}

export const CATEGORY_LABELS: Record<RiskCategory, string> = {
  extreme: '极限用语',
  exaggerate: '功效夸大',
  induce: '诱导互动',
  medical: '医疗宣称',
}

/** 词库：word → [分类, 建议替换] */
const RISK_WORDS: Record<string, [RiskCategory, string]> = {
  // —— 极限用语（广告法第九条禁用的绝对化表达）——
  '最好': ['extreme', '更好'],
  '最佳': ['extreme', '更优'],
  '最优': ['extreme', '更优'],
  '最强': ['extreme', '更强'],
  '最快': ['extreme', '更快'],
  '最高级': ['extreme', '更高级'],
  '第一': ['extreme', '领先'],
  'No.1': ['extreme', '领先'],
  'no.1': ['extreme', '领先'],
  '唯一': ['extreme', '少有的'],
  '首个': ['extreme', '较早的'],
  '独家': ['extreme', '自研'],
  '顶级': ['extreme', '高端'],
  '极致': ['extreme', '讲究'],
  '终极': ['extreme', '进阶'],
  '完美': ['extreme', '出色'],
  '绝无仅有': ['extreme', '不多见'],
  '前所未有': ['extreme', '很少见'],
  '史无前例': ['extreme', '很少见'],
  '史上': ['extreme', '近年来'],
  '全网第一': ['extreme', '热门'],
  '全网最低': ['extreme', '价格友好'],
  '全网最强': ['extreme', '很能打'],
  '销量冠军': ['extreme', '销量靠前'],
  '全球首发': ['extreme', '新品'],
  '绝对': ['extreme', '大概率'],
  '百分百': ['extreme', '大概率'],
  '100%': ['extreme', '大概率'],
  '百分之百': ['extreme', '大概率'],
  '首选': ['extreme', '优先考虑'],
  '王牌': ['extreme', '主打'],
  '国家级': ['extreme', '较高水平'],
  // —— 功效夸大（承诺式结果）——
  '立竿见影': ['exaggerate', '见效较快'],
  '根治': ['exaggerate', '改善'],
  '治愈': ['exaggerate', '缓解'],
  '药到病除': ['exaggerate', '对症护理'],
  '永久': ['exaggerate', '长期'],
  '彻底': ['exaggerate', '有效'],
  '瞬间': ['exaggerate', '很快'],
  '秒杀': ['exaggerate', '优于'],
  '包治': ['exaggerate', '针对性护理'],
  '万能': ['exaggerate', '多用途'],
  '零风险': ['exaggerate', '风险较低'],
  '无副作用': ['exaggerate', '副作用较小'],
  '稳赚': ['exaggerate', '有机会赚'],
  '躺赚': ['exaggerate', '低门槛尝试'],
  '暴富': ['exaggerate', '增收'],
  '保本': ['exaggerate', '相对稳妥'],
  '稳过': ['exaggerate', '把握较大'],
  // —— 诱导互动（平台敏感的引导话术）——
  '不转不是': ['induce', '觉得有用可以转给朋友'],
  '转发领取': ['induce', '评论区聊聊我整理了'],
  '点赞过万': ['induce', '点赞多我就继续更新'],
  '必须转发': ['induce', '建议收藏'],
  '关注领取': ['induce', '关注后看我主页合集'],
  '私信我送': ['induce', '评论区告诉我你的情况'],
  '加微信': ['induce', '主页简介有联系方式'],
  '加V': ['induce', '主页简介有联系方式'],
  '私聊': ['induce', '评论区交流'],
  // —— 医疗宣称（非医疗主体慎用）——
  '治疗': ['medical', '改善'],
  '消炎': ['medical', '舒缓'],
  '杀菌': ['medical', '清洁'],
  '抗炎': ['medical', '舒缓'],
  '降血压': ['medical', '血压友好'],
  '降血糖': ['medical', '血糖友好'],
  '降血脂': ['medical', '血脂友好'],
  '抗癌': ['medical', '健康饮食'],
  '丰胸': ['medical', '塑形'],
  '增高': ['medical', '体态管理'],
  '祛斑': ['medical', '淡纹'],
  '祛疤': ['medical', '淡化痕迹'],
  '生发': ['medical', '养发'],
  '去皱': ['medical', '淡纹'],
  '抗衰': ['medical', '紧致护理'],
}

/** 分类权重：单条命中的风险分 */
const CATEGORY_WEIGHT: Record<RiskCategory, number> = {
  extreme: 3,
  medical: 3,
  exaggerate: 2,
  induce: 1,
}

/** 在文本中查找某词的全部出现位置 */
function findAll(text: string, word: string): number[] {
  const out: number[] = []
  let i = text.indexOf(word)
  while (i !== -1) { out.push(i); i = text.indexOf(word, i + word.length) }
  return out
}

/**
 * 合规体检：返回所有命中（含建议替换）、风险等级与摘要。
 * level：clean=未命中；low≤2 分；medium≤5 分；high>5 分（按词计权）。
 */
export function checkCompliance(text: string): ComplianceResult {
  const hits: ComplianceHit[] = []
  for (const [word, [category, suggestion]] of Object.entries(RISK_WORDS)) {
    const positions = findAll(text, word)
    if (positions.length > 0) hits.push({ word, category, index: positions[0], suggestion })
  }
  hits.sort((a, b) => a.index - b.index)
  const risk = hits.reduce((sum, h) => sum + CATEGORY_WEIGHT[h.category], 0)
  let level: ComplianceResult['level'] = 'clean'
  if (risk > 5) level = 'high'
  else if (risk > 2) level = 'medium'
  else if (risk > 0) level = 'low'
  const summary =
    level === 'clean' ? '未命中风险词库，可放心发布（词库覆盖广告法极限词、夸大功效、诱导互动与医疗宣称）'
      : level === 'low' ? '有轻微风险表达，建议酌情替换'
        : level === 'medium' ? '存在明显风险表达，建议按替换建议改写后再发布'
          : '高风险表达较多，直接发布容易被平台限流或下架，请务必改写'
  return { hits, level, summary }
}

/** 合规等级的展示标签 */
export function complianceLevelLabel(level: ComplianceResult['level']): string {
  return { clean: '✅ 可发布', low: '🟡 轻微风险', medium: '🟠 明显风险', high: '🔴 高风险' }[level]
}
