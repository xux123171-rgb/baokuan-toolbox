// 批量结果 CSV 导出：纯函数，方便单测。BOM 头保证 Excel 打开中文不乱码。

/** CSV 单元格转义：含逗号/引号/换行时用双引号包裹并把内部引号翻倍 */
export function csvCell(v: string | number): string {
  const s = String(v)
  if (/[",\n\r]/.test(s)) return `"${s.replace(/"/g, '""')}"`
  return s
}

export interface CsvRow {
  index: number
  text: string
  total: number
  grade: string
  dims: Array<{ label: string; score: number }>
  /** 可选：口播时长（mm:ss）与合规等级，供二次分析 */
  duration?: string
  compliance?: string
}

/** 把批量拆解结果转成 CSV 字符串（含表头，无 BOM——BOM 由调用方按需添加） */
export function batchToCsv(rows: CsvRow[]): string {
  const dimLabels = rows[0]?.dims.map((d) => d.label) || []
  const extra = rows.some((r) => r.duration || r.compliance) ? ['口播时长', '合规等级'] : []
  const header = ['序号', '总分', '评级', '文案', ...dimLabels.map((l) => `${l}分`), ...extra]
  const lines = [header.map(csvCell).join(',')]
  for (const r of rows) {
    lines.push([
      r.index, r.total, r.grade, r.text,
      ...r.dims.map((d) => d.score),
      ...(extra.length ? [r.duration ?? '', r.compliance ?? ''] : []),
    ].map(csvCell).join(','))
  }
  return lines.join('\r\n')
}

/** 带UTF-8 BOM 的完整 CSV 内容（Excel 友好） */
export function batchToCsvWithBom(rows: CsvRow[]): string {
  return '\uFEFF' + batchToCsv(rows)
}
