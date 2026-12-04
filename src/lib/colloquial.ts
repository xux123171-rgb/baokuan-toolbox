// ===== 口播化改写器 =====
// 把书面腔改成适合口播的表达：词典替换 + 长句拆分建议 + 口语化评分。
// 纯函数、零依赖。只做保守替换，不确定的改动放进建议而非直接改写。

export interface ColloquialResult {
  rewritten: string                // 替换后的文本（仅做高置信词典替换）
  replacements: Array<{ from: string; to: string; count: number }>
  longSentences: string[]          // 超长句（口播建议拆分）
  tips: string[]                   // 改写建议（不自动执行）
  spokenness: number               // 口语化程度 0-100
}

/** 书面语 → 口语 高置信替换词典（按出现顺序替换） */
export const SPOKEN_DICT: Array<[string, string]> = [
  ['因此', '所以'],
  ['然而', '但是'],
  ['不过尔尔', '也就一般'],
  ['与此同时', '同时'],
  ['此外', '还有'],
  ['例如', '比如'],
  ['诸如', '比如'],
  ['大约', '差不多'],
  ['应该如何', '该怎么'],
  ['如何', '怎么'],
  ['立即', '马上'],
  ['迅速', '很快'],
  ['十分', '非常'],
  ['相当', '挺'],
  ['予以', '给'],
  ['并未', '并没有'],
  ['并非', '并不是'],
  ['尚未', '还没'],
  ['大量', '很多'],
  ['众多', '很多'],
  ['目前', '现在'],
  ['日前', '前几天'],
  ['届时', '到时候'],
  ['从而', '这样就能'],
  ['基于', '根据'],
  ['拥有', '有'],
  ['即可', '就行了'],
  ['而后', '然后'],
  ['首先', '第一'],
  ['其次', '第二'],
  ['再次', '第三'],
  ['综上所述', '总的来说'],
  ['总而言之', '总的来说'],
  ['也就是说，', '也就是'],
  ['众所周知', '大家都知道'],
  ['毋庸置疑', '没跑的'],
  ['与此同时，', '同时'],
]

const LONG_SENTENCE_CHARS = 24   // 超过算口播长句（约 6 秒一口气）
const WRITTEN_MARKER_CHARS = 3   // 口语化扣分：每命中 3 个书面词记一档

function countOccurrences(text: string, word: string): number {
  let n = 0
  let i = text.indexOf(word)
  while (i !== -1) { n++; i = text.indexOf(word, i + word.length) }
  return n
}

/**
 * 口播化改写：
 * 1. 按 SPOKEN_DICT 做高置信替换（长词优先，避免「如何」吃掉「应该如何」）
 * 2. 检出超过 24 字的句子建议拆分
 * 3. 输出口语化程度评分（0-100，越高越口语）
 */
export function toSpoken(text: string): ColloquialResult {
  let working = text
  const replacements: ColloquialResult['replacements'] = []
  // 长词优先替换，防止短词误伤
  const dict = [...SPOKEN_DICT].sort((a, b) => b[0].length - a[0].length)
  let writtenHits = 0
  for (const [from, to] of dict) {
    const n = countOccurrences(working, from)
    if (n > 0) {
      working = working.split(from).join(to)
      replacements.push({ from, to, count: n })
      writtenHits += n
    }
  }

  const sentences = working
    .split(/(?<=[。！？；!?;\n])/g)
    .map((s) => s.trim())
    .filter(Boolean)
  const longSentences = sentences.filter((s) => s.replace(/[，、,]/g, '').length > LONG_SENTENCE_CHARS)

  const tips: string[] = []
  if (longSentences.length > 0) {
    tips.push(`有 ${longSentences.length} 句超过 ${LONG_SENTENCE_CHARS} 字，一口气说不完——在逗号处断句，改成短句连发`)
  }
  const commas = (working.match(/[，、,]/g) || []).length
  if (commas > sentences.length + 2) {
    tips.push('单句内逗号偏多：口播一句话只装一个信息点，长句拆成两句，中间留停顿')
  }
  if (/[之乎者也其矣]/.test(working)) {
    tips.push('出现文言虚词（之/乎/者/也），口播里听起来生硬，换成白话')
  }
  if (!/(你|你呢|咱们|大家)/.test(working)) {
    tips.push('全程没有对话感：补一两句「你有没有发现」「咱们直接说结论」，完播会更好')
  }
  if (tips.length === 0) tips.push('已经很口语了，可以进棚')

  const spokenness = Math.max(0, Math.min(100, Math.round(100 - (writtenHits / WRITTEN_MARKER_CHARS) * 20 - longSentences.length * 8)))
  return { rewritten: working, replacements, longSentences, tips, spokenness }
}
