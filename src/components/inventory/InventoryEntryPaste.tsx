'use client'

import { useState } from 'react'
import { entryPasteFields, readEntryPaste } from '@/lib/inventory-entry-paste'
import { productTypeOptions } from '@/lib/admin-inventory'

type Packet = ReturnType<typeof readEntryPaste>

export default function InventoryEntryPaste({ getConflicts, onApply }: {
  getConflicts: (packet: Packet) => string[]
  onApply: (packet: Packet, replace: boolean) => void
}) {
  const [text, setText] = useState('')
  const [packet, setPacket] = useState<Packet | null>(null)
  const [conflicts, setConflicts] = useState<string[]>([])
  const [replace, setReplace] = useState(false)
  const [message, setMessage] = useState('')
  const button = 'rounded-lg border border-border px-3 py-2 text-sm hover:border-teal-DEFAULT disabled:opacity-50'

  function parse() {
    try {
      const value = readEntryPaste(text)
      const type = value.fields.find(([key]) => key === 'product_type')?.[1]
      if (type && !productTypeOptions.some((option) => option === type)) throw new Error('资料中的产品类型无效，请核对。')
      setConflicts(getConflicts(value))
      setPacket(value)
      setReplace(false)
      setMessage('')
    } catch (error) {
      setPacket(null)
      setMessage(error instanceof SyntaxError ? '资料格式有误，请从资料册重新复制。' : (error as Error).message)
    }
  }

  function apply() {
    if (!packet) return
    const latest = getConflicts(packet)
    if (replace && latest.some((label) => !conflicts.includes(label))) {
      setConflicts(latest)
      setReplace(false)
      return
    }
    onApply(packet, replace)
    setPacket(null)
    setMessage(latest.length && !replace ? '已应用资料，保留了冲突字段的现有内容。' : '已应用到表单。')
  }

  return <details className="rounded-lg border border-border p-4">
    <summary className="cursor-pointer text-sm font-medium">粘贴产品与库存资料</summary>
    <div className="mt-3 space-y-3">
      <textarea aria-label="录入资料" value={text} onChange={(event) => { setText(event.target.value); setPacket(null); setMessage('') }} placeholder="粘贴从资料册复制的内容" className="min-h-24 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm" />
      <button type="button" onClick={parse} disabled={!text.trim()} className={button}>核对资料</button>
      {packet && <div className="space-y-3 border-t border-border pt-3">
        <dl className="grid gap-2 text-sm sm:grid-cols-2">{packet.fields.map(([key, value]) => <div className="min-w-0" key={key}><dt className="text-muted">{entryPasteFields[key][0]}</dt><dd className="max-h-32 overflow-auto whitespace-pre-wrap break-words">{value}</dd></div>)}</dl>
        {packet.parameters.length > 0 && <p className="break-words text-sm">{packet.parameters.map(({ name, value }) => `${name}: ${value}`).join('；')}</p>}
        {packet.stockMode && <p className="text-sm">库存模式 · {packet.stockMode === 'on_request' ? '库存需询问' : '有库存明细'}</p>}
        {packet.rows.length > 0 && <div className="max-h-56 overflow-auto"><p className="mb-2 text-sm">明细 {packet.rows.length} 行 · 合计 {packet.total.toLocaleString()}</p><table className="w-full text-left text-sm"><thead><tr><th>口味</th><th>规格／浓度</th><th className="text-right">数量</th></tr></thead><tbody>{packet.rows.map((row, i) => <tr key={i} className="border-t border-border"><td>{row.flavor}</td><td>{[row.configuration, row.nicotine].filter(Boolean).join(' / ')}</td><td className="text-right tabular-nums">{row.quantity.toLocaleString()}</td></tr>)}</tbody></table></div>}
        {conflicts.length > 0 && <div className="space-y-1 text-sm"><p className="text-amber-300">与已填内容冲突：{conflicts.join('、')}</p><label className="flex items-center gap-2"><input type="checkbox" checked={replace} onChange={(event) => setReplace(event.target.checked)} />用本次资料替换这些字段</label></div>}
        <button type="button" onClick={apply} className={button}>应用到表单</button>
      </div>}
      {message && <p role="status" className="text-sm text-muted">{message}</p>}
    </div>
  </details>
}
