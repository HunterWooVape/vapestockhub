import { readProductParameters, readStockRows, stockInteger, stockTotal } from './stock-entry'

export const entryPasteFields = {
  title: ['标题', 250],
  brand: ['品牌', 150],
  model_name: ['型号', 150],
  product_type: ['产品类型', 100],
  puff: ['口数', 10],
  nicotine: ['尼古丁', 100],
  e_liquid: ['烟油容量', 100],
  stock_notes: ['公开库存说明', 30000],
} as const

export type EntryPasteField = keyof typeof entryPasteFields

export function readEntryPaste(text: string) {
  if (text.length > 550000) throw new Error('资料过长，请分开整理。')
  const packet = JSON.parse(text.trim())
  if (!packet || typeof packet !== 'object' || Array.isArray(packet) || packet.format !== 'inventory-entry-v1') {
    throw new Error('请粘贴从资料册复制的录入资料。')
  }
  const fields: [EntryPasteField, string][] = []
  for (const key of Object.keys(entryPasteFields) as EntryPasteField[]) {
    const value = packet[key]
    if (value == null || value === '') continue
    const [label, max] = entryPasteFields[key]
    if (key === 'puff') {
      const count = (typeof value === 'string' || typeof value === 'number') ? stockInteger(String(value)) : null
      if (count === null) throw new Error('口数须为非负整数。')
      fields.push([key, String(count)])
    } else {
      if (typeof value !== 'string' || value.trim().length > max) throw new Error(`${label}格式无效或过长。`)
      if (value.trim()) fields.push([key, value.trim()])
    }
  }
  const rows = packet.stock_rows === undefined ? [] : readStockRows(packet.stock_rows)
  const parameters = packet.product_parameters === undefined ? [] : readProductParameters(packet.product_parameters)
  const stockMode = packet.stock_mode
  if (stockMode !== undefined && stockMode !== 'detailed' && stockMode !== 'on_request') throw new Error('库存模式无效。')
  if (!fields.length && !rows.length && !parameters.length) throw new Error('没有可应用的字段。')
  return { fields, rows, parameters, stockMode: stockMode as 'detailed' | 'on_request' | undefined, total: stockTotal(rows) }
}
