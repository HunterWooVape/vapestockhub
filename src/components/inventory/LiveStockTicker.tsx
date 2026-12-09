import Link from 'next/link'

import type { PublicInventoryRecord } from '@/lib/inventory'
import { hasPublicPrice, isAvailableStock, isSoldOut, isStockOnRequest } from '@/lib/inventory-lifecycle'
import { getWholesalePath } from '@/lib/site'

type TickerEntry = {
  id: string
  href: string
  pillLabel: string
  pillClass: string
  title: string
  meta: string
}

function buildTickerEntries(items: PublicInventoryRecord[]): TickerEntry[] {
  const active = items
    .filter(isAvailableStock)
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .slice(0, 6)

  const onRequest = items
    .filter(isStockOnRequest)
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .slice(0, 2)

  const recentSold = items
    .filter(isSoldOut)
    .sort((a, b) => (b.updated_at || b.created_at).localeCompare(a.updated_at || a.created_at))
    .slice(0, active.length > 0 ? 3 : 6)

  const entries: TickerEntry[] = []

  for (const item of active) {
    const publicPrice = hasPublicPrice(item)
    const isUrgent = Boolean(item.is_urgent_clearance)
    const pillLabel = isUrgent ? 'CLEARANCE' : publicPrice ? 'WHOLESALE' : 'INQUIRY'
    const pillClass = isUrgent
      ? 'border-rose-500/40 bg-rose-500/15 text-rose-300'
      : publicPrice
        ? 'border-teal-DEFAULT/35 bg-teal-DEFAULT/15 text-teal-DEFAULT'
        : 'border-amber-400/40 bg-amber-400/15 text-amber-300'

    const parts = [
      item.quantity ? `${item.quantity.toLocaleString('en-US')} pcs` : null,
      publicPrice ? `$${item.price!.toFixed(2)}` : 'Inquiry Price',
      item.warehouse_location || null,
    ].filter(Boolean)

    entries.push({
      id: item.id,
      href: getWholesalePath(item.slug),
      pillLabel,
      pillClass,
      title: item.title,
      meta: parts.join(' · '),
    })
  }

  for (const item of onRequest) {
    entries.push({
      id: item.id,
      href: getWholesalePath(item.slug),
      pillLabel: 'ON REQUEST',
      pillClass: 'border-sky-400/35 bg-sky-400/15 text-sky-300',
      title: item.title,
      meta: [item.warehouse_location || null, 'Confirm live'].filter(Boolean).join(' · '),
    })
  }

  for (const item of recentSold) {
    entries.push({
      id: item.id,
      href: getWholesalePath(item.slug),
      pillLabel: 'SOLD OUT',
      pillClass: 'border-white/15 bg-white/5 text-muted',
      title: item.title,
      meta: [item.quantity ? `${item.quantity.toLocaleString('en-US')} pcs` : 'Sold out', item.warehouse_location || null]
        .filter(Boolean)
        .join(' · '),
    })
  }

  return entries
}

export default function LiveStockTicker({ items }: { items: PublicInventoryRecord[] }) {
  const entries = buildTickerEntries(items)
  if (entries.length === 0) return null

  const renderGroup = (prefix: string) =>
    entries.map((entry) => (
      <Link
        key={`${prefix}-${entry.id}`}
        href={entry.href}
        className="inline-flex items-center gap-2 text-xs text-foreground/85 transition-colors hover:text-teal-DEFAULT"
      >
        <span className={`rounded border px-1.5 py-0.5 text-[10px] font-bold tracking-wider uppercase ${entry.pillClass}`}>
          {entry.pillLabel}
        </span>
        <strong className="font-semibold text-foreground">{entry.title}</strong>
        {entry.meta && <span className="tabular-nums text-muted">· {entry.meta}</span>}
      </Link>
    ))

  return (
    <div aria-label="Wholesale updates" className="ticker-wrap w-full overflow-hidden border-b border-border bg-[#0D131D]">
      <div className="ticker-track py-2.5">
        <div className="inline-flex items-center gap-7 px-3">{renderGroup('a')}</div>
        <div aria-hidden="true" className="inline-flex items-center gap-7 px-3">{renderGroup('b')}</div>
      </div>
    </div>
  )
}
