import LiveStockBoard from '@/components/inventory/LiveStockBoard'
import type { PublicInventoryRecord } from '@/lib/inventory'
import { sortInventoryByAvailability } from '@/lib/inventory-lifecycle'
import { getTrackedContactHref, type TrackedSourcePageType } from '@/lib/site'

export default function InventoryCollection({
  items,
  sourcePageType,
  sourcePageSlug,
  sourcingContext,
}: {
  items: PublicInventoryRecord[]
  sourcePageType: TrackedSourcePageType
  sourcePageSlug: string
  sourcingContext: string
}) {
  const ordered = sortInventoryByAvailability(items)
  const message = `Hi VapeStockHub, I'm sourcing ${sourcingContext}. Please confirm available quantity, pricing, MOQ and warehouse options.`

  const telegramHref = getTrackedContactHref({
    channel: 'telegram',
    sourcePageType,
    sourcePageSlug,
    message,
  })
  const whatsappHref = getTrackedContactHref({
    channel: 'whatsapp',
    sourcePageType,
    sourcePageSlug,
    message,
  })

  return (
    <LiveStockBoard
      items={ordered}
      telegramHref={telegramHref}
      whatsappHref={whatsappHref}
      showQuickFilters={false}
    />
  )
}
