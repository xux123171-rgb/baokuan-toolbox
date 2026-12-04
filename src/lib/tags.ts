// ===== 话题标签推荐器 =====
// 按赛道内置话题标签池 + 文本关键词匹配，输出可直接粘贴的标签列表。
// 纯函数、零依赖。标签为通用热门话题方向，具体热度以平台当日为准。

export interface TagPick {
  tag: string
  reason: string      // 为什么推荐：赛道常驻 / 命中关键词 / 通用流量
}

const TRACK_TAGS: Record<string, string[]> = {
  口播干货: ['#干货分享', '#知识博主', '#自我提升', '#方法论', '#成长日记'],
  探店: ['#探店', '#本地生活', '#宝藏店铺', '#美食探店', '#城市漫游'],
  情感: ['#情感共鸣', '#恋爱脑', '#亲密关系', '#情感语录', '#人间清醒'],
  职场: ['#职场干货', '#打工人', '#求职', '#职场新人', '#面试'],
  母婴: ['#新手妈妈', '#育儿经验', '#母婴好物', '#带娃日常', '#科学育儿'],
  美妆: ['#美妆教程', '#护肤日常', '#化妆新手', '#变美日记', '#平价好物'],
  穿搭: ['#穿搭分享', '#OOTD', '#显瘦穿搭', '#日常穿搭', '#穿搭灵感'],
  健身: ['#健身日常', '#减脂餐', '#居家健身', '#自律生活', '#体态管理'],
  美食: ['#家常菜', '#美食教程', '#下饭菜', '#新手做菜', '#厨房小白'],
  学习: ['#学习方法', '#考研', '#考证', '#学习打卡', '#高效学习'],
  数码: ['#数码好物', '#科技测评', '#效率工具', '#新机体验', '#办公神器'],
  旅行: ['#旅行攻略', '#小众旅行地', '#穷游', '#旅行vlog', '#周末去哪'],
}

/** 通用流量池：任何赛道都能挂的方向 */
const GENERAL_TAGS: string[] = ['#新手博主', '#经验分享', '#避坑指南', '#干货', '#涨粉']

/** 关键词 → 话题的联想映射：文案里出现这些词就追加对应话题 */
const KEYWORD_TAGS: Array<{ match: RegExp; tags: string[]; keyword: string }> = [
  { match: /省钱|便宜|平价|预算/, tags: ['#省钱攻略', '#平价好物'], keyword: '省钱' },
  { match: /新手|小白|零基础|入门/, tags: ['#新手入门'], keyword: '新手' },
  { match: /避坑|踩坑|翻车|后悔/, tags: ['#避坑', '#真实经历'], keyword: '避坑' },
  { match: /副业|兼职|搞钱|变现/, tags: ['#副业', '#搞钱'], keyword: '副业' },
  { match: /减脂|瘦|减肥/, tags: ['#减脂'], keyword: '减脂' },
  { match: /考研|考公|考证|上岸/, tags: ['#上岸经验'], keyword: '考试' },
  { match: /租房|家装|收纳/, tags: ['#家居生活'], keyword: '居家' },
  { match: /涨粉|流量|账号|博主/, tags: ['#自媒体运营'], keyword: '自媒体' },
]

/** 兼容赛道名变体：精确匹配 → 前缀互相包含（如「职场日常」↔「职场」） */
export function trackTagPool(track: string): string[] | undefined {
  if (TRACK_TAGS[track]) return TRACK_TAGS[track]
  const key = Object.keys(TRACK_TAGS).find(
    (k) => k.startsWith(track) || track.startsWith(k)
  )
  return key ? TRACK_TAGS[key] : undefined
}

/**
 * 推荐话题标签：
 * 1. 赛道常驻池（命中赛道时全量给出）
 * 2. 文本关键词联想
 * 3. 通用流量池补位到目标数量
 */
export function recommendTags(text: string, track: string, target = 6): TagPick[] {
  const out: TagPick[] = []
  const seen = new Set<string>()
  const push = (tag: string, reason: string) => {
    if (!seen.has(tag) && out.length < target) { seen.add(tag); out.push({ tag, reason }) }
  }

  const pool = trackTagPool(track)
  if (pool) pool.forEach((t) => push(t, `${track}赛道常驻话题`))

  const body = text.trim()
  if (body) {
    for (const { match, tags, keyword } of KEYWORD_TAGS) {
      if (match.test(body)) tags.forEach((t) => push(t, `文案命中「${keyword}」相关内容`))
    }
  }

  GENERAL_TAGS.forEach((t) => push(t, '通用流量话题'))
  return out
}

/** 导出可直接粘贴的「#标签 空格分隔」字符串 */
export function tagsToLine(picks: TagPick[]): string {
  return picks.map((p) => p.tag).join(' ')
}

/** 全部赛道名（供 UI 下拉） */
export const TAG_TRACKS: string[] = Object.keys(TRACK_TAGS)
