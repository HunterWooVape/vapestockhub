import type { Metadata } from 'next'
import Link from 'next/link'
import { Flame, Search, Send, Zap } from 'lucide-react'

import InventoryCard from '@/components/inventory/InventoryCard'
import LiveStockBoard from '@/components/inventory/LiveStockBoard'
import LiveStockTicker from '@/components/inventory/LiveStockTicker'
import { toSlug } from '@/lib/inventory'
import { isAvailableStock, isSoldOut, isStockOnRequest, selectPriorityClearanceItems } from '@/lib/inventory-lifecycle'
import { getPublicInventory } from '@/lib/public-inventory'
import {
  BRAND_BASE_PATH,
  CLEARANCE_PATH,
  getTrackedContactHref,
  WHOLESALE_BASE_PATH,
} from '@/lib/site'

export const metadata: Metadata = {
  title: 'Wholesale Disposable Vapes & Clearance | VapeStockHub',
  description:
    'Wholesale disposable vapes, bulk warehouse stock, and clearance deals under $3. Compare live units, MOQ, and pricing via Telegram or WhatsApp.',
}

export default async function Home() {
  const inventory = await getPublicInventory()
  const activeItems = inventory.filter(isAvailableStock)
  const onRequestItems = inventory.filter(isStockOnRequest)
  const liveItems = [...activeItems, ...onRequestItems]
  const soldItems = inventory.filter(isSoldOut)

  const priorityItems = selectPriorityClearanceItems(inventory, 5)

  const totalUnits = activeItems.reduce((sum, item) => sum + (item.quantity ?? 0), 0)
  const warehouseCount = new Set(
    (liveItems.length > 0 ? liveItems : inventory)
      .map((item) => toSlug(item.warehouse_location ?? ''))
      .filter(Boolean)
  ).size

  const telegramDeskHref = getTrackedContactHref({
    channel: 'telegram',
    sourcePageType: 'home',
    sourcePageSlug: 'wholesale-desk',
    message: "Hi VapeStockHub, I'm sourcing wholesale disposable vapes. Please send your latest live sheet.",
  })
  const whatsappDeskHref = getTrackedContactHref({
    channel: 'whatsapp',
    sourcePageType: 'home',
    sourcePageSlug: 'wholesale-desk',
    message: "Hi VapeStockHub, I'm sourcing wholesale disposable vapes. Please send your latest live sheet.",
  })

  return (
    <main className="flex flex-1 flex-col items-center">
      <LiveStockTicker items={inventory} />

      <section className="w-full border-b border-border bg-[radial-gradient(circle_at_50%_-20%,rgba(34,199,169,0.14),transparent_58%),#0E141E] px-4 py-10 sm:px-6 sm:py-12">
        <div className="mx-auto max-w-[960px] text-center">
          <h1 className="text-3xl font-extrabold tracking-tight text-foreground sm:text-5xl">
            Wholesale Disposable Vapes &amp; <span className="text-teal-DEFAULT">Clearance</span>
          </h1>

          {/* Live Metrics */}
          <div className="mx-auto mt-5 inline-flex flex-wrap items-center justify-center gap-x-6 gap-y-2 rounded-xl border border-border bg-background/75 px-5 py-2.5 text-xs tabular-nums">
            <div>
              <strong className="mr-1.5 text-sm font-bold text-teal-DEFAULT">
                {activeItems.length + onRequestItems.length}
              </strong>
              <span className="text-muted">Active</span>
            </div>
            {totalUnits > 0 && (
              <div>
                <strong className="mr-1.5 text-sm font-bold text-foreground">
                  {totalUnits.toLocaleString('en-US')}+
                </strong>
                <span className="text-muted">Units Ready</span>
              </div>
            )}
            <div>
              <strong className="mr-1.5 text-sm font-bold text-foreground">{warehouseCount}</strong>
              <span className="text-muted">Warehouses</span>
            </div>
            <div>
              <strong className="mr-1.5 text-sm font-bold text-rose-300">{soldItems.length}</strong>
              <span className="text-muted">Sold Out</span>
            </div>
          </div>

          {/* Search */}
          <form action={WHOLESALE_BASE_PATH} method="get" className="mx-auto mt-5 flex max-w-2xl flex-col gap-2.5 sm:flex-row">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden="true" />
              <input
                type="text"
                name="q"
                placeholder="Search brand, model, flavor, or warehouse..."
                className="w-full rounded-xl border border-border bg-background py-3 pl-10 pr-4 text-sm text-foreground outline-none transition-colors placeholder:text-muted focus:border-teal-DEFAULT"
              />
            </div>
            <button
              type="submit"
              className="rounded-xl bg-teal-DEFAULT px-6 py-3 text-sm font-bold text-background transition-colors hover:bg-teal-hover"
            >
              Search
            </button>
          </form>

          {/* Direct Actions */}
          <div className="mt-4 flex flex-wrap items-center justify-center gap-3 text-xs">
            <Link
              href={CLEARANCE_PATH}
              className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/40 bg-rose-500/10 px-3.5 py-2 font-semibold text-rose-200 transition-colors hover:border-rose-400 hover:bg-rose-500/20"
            >
              <Flame className="size-3.5" aria-hidden="true" />
              Clearance Vapes
            </Link>
            <a
              href={telegramDeskHref}
              className="inline-flex items-center gap-1.5 rounded-lg border border-teal-DEFAULT/35 bg-teal-DEFAULT/10 px-3.5 py-2 font-semibold text-teal-DEFAULT transition-colors hover:bg-teal-DEFAULT/20"
            >
              <Send className="size-3.5" aria-hidden="true" />
              Telegram
            </a>
            <a
              href={whatsappDeskHref}
              className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-3.5 py-2 font-semibold text-foreground transition-colors hover:border-teal-DEFAULT/50"
            >
              WhatsApp
            </a>
          </div>
        </div>
      </section>

      {/* Priority Clearance */}
      <section aria-labelledby="priority-clearance-heading" className="mx-auto w-full max-w-[1040px] px-4 pt-9 sm:px-6 lg:px-8">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 id="priority-clearance-heading" className="flex items-center gap-2 text-xl font-extrabold tracking-tight sm:text-2xl">
            <Zap className="size-5 text-rose-400" aria-hidden="true" />
            Clearance &amp; Featured
          </h2>
          <Link href={WHOLESALE_BASE_PATH} className="text-xs font-semibold text-teal-DEFAULT hover:text-teal-hover sm:text-sm">
            All wholesale →
          </Link>
        </div>

        {priorityItems.length > 0 ? (
          <div data-home-featured className="flex flex-col gap-3.5">
            {priorityItems.map((item) => (
              <InventoryCard key={item.id} item={item} layout="row" />
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-teal-DEFAULT/30 bg-[linear-gradient(135deg,rgba(34,199,169,0.09),rgba(17,24,39,0.92))] p-6 sm:p-8">
            <div className="flex flex-col justify-between gap-5 md:flex-row md:items-center">
              <div className="max-w-xl">
                <h3 className="text-xl font-bold text-foreground">
                  New wholesale sheets drop on Telegram &amp; WhatsApp first
                </h3>
                <p className="mt-2 text-sm leading-6 text-muted">
                  Send your target brand, puff range, quantity, and preferred warehouse to confirm incoming supply.
                </p>
              </div>
              <div className="flex flex-wrap gap-3 shrink-0">
                <a
                  href={telegramDeskHref}
                  className="rounded-xl bg-teal-DEFAULT px-5 py-3 text-sm font-bold text-background transition-colors hover:bg-teal-hover"
                >
                  Telegram
                </a>
                <a
                  href={whatsappDeskHref}
                  className="rounded-xl border border-border bg-background px-5 py-3 text-sm font-semibold text-foreground transition-colors hover:bg-surface"
                >
                  WhatsApp
                </a>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Live Wholesale Board */}
      <section aria-labelledby="live-board-heading" className="mx-auto w-full max-w-[1200px] px-4 py-10 sm:px-6 lg:px-8">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <h2 id="live-board-heading" className="text-xl font-extrabold tracking-tight sm:text-2xl">
            Wholesale Disposable Vapes
          </h2>
          <Link href={BRAND_BASE_PATH} className="text-xs font-semibold text-muted hover:text-teal-DEFAULT sm:text-sm">
            All brands →
          </Link>
        </div>

        <LiveStockBoard
          items={inventory}
          telegramHref={telegramDeskHref}
          whatsappHref={whatsappDeskHref}
          maxItemsPerTab={9}
          viewAllHref={WHOLESALE_BASE_PATH}
        />
      </section>

      {/* SEO FAQ */}
      <section className="mx-auto w-full max-w-4xl border-t border-border px-4 py-12 sm:px-6">
        <h2 className="mb-8 text-center text-2xl font-bold">Wholesale Disposable Vapes FAQ</h2>
        <div className="space-y-4">
          <div className="rounded-xl border border-border bg-surface p-5">
            <h3 className="text-base font-bold">Where can I buy cheap disposable vapes wholesale?</h3>
            <p className="mt-1.5 text-sm leading-6 text-muted">
              Browse <Link href={CLEARANCE_PATH} className="text-teal-DEFAULT hover:text-teal-hover">Clearance Disposable Vapes</Link> for active under-$3 and urgent clearance deals, then confirm remaining quantity and warehouse dispatch on inquiry.
            </p>
          </div>
          <div className="rounded-xl border border-border bg-surface p-5">
            <h3 className="text-base font-bold">Why do some products show a unit price while others show Inquiry Price?</h3>
            <p className="mt-1.5 text-sm leading-6 text-muted">
              Clearance listings often show a public unit price, while volume-tiered wholesale allocations use inquiry pricing for direct negotiation.
            </p>
          </div>
          <div className="rounded-xl border border-border bg-surface p-5">
            <h3 className="text-base font-bold">Which warehouses ship bulk disposable vapes?</h3>
            <p className="mt-1.5 text-sm leading-6 text-muted">
              Listings include regional hubs across USA, EU, UAE, and Shenzhen so wholesale buyers can match freight speed and landed cost.
            </p>
          </div>
          <div className="rounded-xl border border-border bg-surface p-5">
            <h3 className="text-base font-bold">Is VapeStockHub a B2B vape supplier desk or a retail store?</h3>
            <p className="mt-1.5 text-sm leading-6 text-muted">
              VapeStockHub is strictly a B2B wholesale discovery and inquiry desk with no retail cart or consumer checkout.
            </p>
          </div>
        </div>
      </section>
    </main>
  )
}
