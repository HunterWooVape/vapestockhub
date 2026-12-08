import type { Metadata } from 'next'
import Link from 'next/link'
import { Flame, Search, Send, Zap } from 'lucide-react'

import InventoryCard from '@/components/inventory/InventoryCard'
import LiveStockBoard from '@/components/inventory/LiveStockBoard'
import LiveStockTicker from '@/components/inventory/LiveStockTicker'
import { isAvailableStock, isSoldOut, isStockOnRequest } from '@/lib/inventory-lifecycle'
import { getPublicInventory } from '@/lib/public-inventory'
import { getTrackedContactHref } from '@/lib/site'

export const metadata: Metadata = {
  title: 'Wholesale Disposable Vapes & Clearance Stock | VapeStockHub',
  description:
    'Live B2B vape clearance and closeout inventory desk. Track wholesale disposable vape stock by warehouse, brand, and price band, or lock lots directly via Telegram or WhatsApp.',
}

export default async function Home() {
  const inventory = await getPublicInventory()
  const activeItems = inventory.filter(isAvailableStock)
  const onRequestItems = inventory.filter(isStockOnRequest)
  const soldItems = inventory.filter(isSoldOut)

  // Priority elongated row cards: featured or urgent clearance first, falling back to newest active lots (max 5, stacked vertically — no carousel)
  const priorityPool = activeItems.filter((item) => item.is_featured || item.is_urgent_clearance)
  const priorityItems = (priorityPool.length > 0 ? priorityPool : activeItems)
    .sort((left, right) => {
      const urgentDiff = Number(Boolean(right.is_urgent_clearance)) - Number(Boolean(left.is_urgent_clearance))
      if (urgentDiff) return urgentDiff
      const featuredDiff = Number(Boolean(right.is_featured)) - Number(Boolean(left.is_featured))
      if (featuredDiff) return featuredDiff
      return right.created_at.localeCompare(left.created_at)
    })
    .slice(0, 5)

  const totalUnits = activeItems.reduce((sum, item) => sum + (item.quantity ?? 0), 0)
  const warehouseCount = new Set(
    (activeItems.length > 0 ? activeItems : inventory)
      .map((item) => item.warehouse_location?.trim())
      .filter(Boolean)
  ).size

  const telegramDeskHref = getTrackedContactHref({
    channel: 'telegram',
    sourcePageType: 'home',
    sourcePageSlug: 'clearance-desk',
    message: "Hi VapeStockHub, I'm sourcing wholesale vape clearance stock. Please send your latest live stock sheet.",
  })
  const whatsappDeskHref = getTrackedContactHref({
    channel: 'whatsapp',
    sourcePageType: 'home',
    sourcePageSlug: 'clearance-desk',
    message: "Hi VapeStockHub, I'm sourcing wholesale vape clearance stock. Please send your latest live stock sheet.",
  })

  return (
    <main className="flex flex-1 flex-col items-center">
      {/* Real-time Stock Ticker */}
      <LiveStockTicker items={inventory} />

      {/* Compact Terminal Hero (Option A Style) */}
      <section className="w-full border-b border-border bg-[radial-gradient(circle_at_50%_-20%,rgba(34,199,169,0.14),transparent_58%),#0E141E] px-4 py-10 sm:px-6 sm:py-12">
        <div className="mx-auto max-w-[960px] text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-teal-DEFAULT/35 bg-teal-DEFAULT/10 px-3.5 py-1 text-[11px] font-bold uppercase tracking-[0.1em] text-teal-DEFAULT">
            <span className="relative flex size-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-teal-DEFAULT opacity-60 motion-reduce:animate-none" />
              <span className="relative inline-flex size-2 rounded-full bg-teal-DEFAULT" />
            </span>
            Live Vape Clearance &amp; Closeout Stock Desk
          </div>

          <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-foreground sm:text-5xl">
            Wholesale Disposable Vapes &amp; <span className="text-teal-DEFAULT">Clearance Stock</span>
          </h1>

          <p className="mx-auto mt-3 max-w-2xl text-sm leading-6 text-muted sm:text-base">
            Real-time closeout and overstock lots across global warehouses. First-come, first-served — check live quantities, clearance prices, and direct controlled lots before locking via Telegram or WhatsApp.
          </p>

          {/* Live Desk Metrics Strip */}
          <div className="mx-auto mt-5 inline-flex flex-wrap items-center justify-center gap-x-6 gap-y-2 rounded-xl border border-border bg-background/75 px-5 py-2.5 text-xs tabular-nums">
            <div>
              <strong className="mr-1.5 text-sm font-bold text-teal-DEFAULT">
                {activeItems.length + onRequestItems.length}
              </strong>
              <span className="text-muted">Active &amp; Source Lots</span>
            </div>
            {totalUnits > 0 && (
              <div>
                <strong className="mr-1.5 text-sm font-bold text-foreground">
                  {totalUnits.toLocaleString('en-US')}+
                </strong>
                <span className="text-muted">Ready Units</span>
              </div>
            )}
            <div>
              <strong className="mr-1.5 text-sm font-bold text-foreground">{warehouseCount}</strong>
              <span className="text-muted">Warehouses</span>
            </div>
            <div>
              <strong className="mr-1.5 text-sm font-bold text-rose-300">{soldItems.length}</strong>
              <span className="text-muted">Past Lots Cleared</span>
            </div>
          </div>

          {/* Instant Search Bar */}
          <form action="/inventory" method="get" className="mx-auto mt-5 flex max-w-2xl flex-col gap-2.5 sm:flex-row">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden="true" />
              <input
                type="text"
                name="q"
                placeholder="Search brand, model, flavor, or warehouse (e.g. Lost Angel, Geek Bar, USA)..."
                className="w-full rounded-xl border border-border bg-background py-3 pl-10 pr-4 text-sm text-foreground outline-none transition-colors placeholder:text-muted focus:border-teal-DEFAULT"
              />
            </div>
            <button
              type="submit"
              className="rounded-xl bg-teal-DEFAULT px-6 py-3 text-sm font-bold text-background transition-colors hover:bg-teal-hover"
            >
              Find Stock
            </button>
          </form>

          {/* Direct Action Row */}
          <div className="mt-4 flex flex-wrap items-center justify-center gap-3 text-xs">
            <Link
              href="/price/under-3"
              className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/40 bg-rose-500/10 px-3.5 py-2 font-semibold text-rose-200 transition-colors hover:border-rose-400 hover:bg-rose-500/20"
            >
              <Flame className="size-3.5" aria-hidden="true" />
              Clearance Under $3
            </Link>
            <a
              href={telegramDeskHref}
              className="inline-flex items-center gap-1.5 rounded-lg border border-teal-DEFAULT/35 bg-teal-DEFAULT/10 px-3.5 py-2 font-semibold text-teal-DEFAULT transition-colors hover:bg-teal-DEFAULT/20"
            >
              <Send className="size-3.5" aria-hidden="true" />
              Join Daily TG Stock Alerts
            </a>
            <a
              href={whatsappDeskHref}
              className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-3.5 py-2 font-semibold text-foreground transition-colors hover:border-teal-DEFAULT/50"
            >
              WhatsApp Desk
            </a>
          </div>
        </div>
      </section>

      {/* Centered Elongated Priority Clearance Stack (Option A Large Images + Vertical List, No Carousel) */}
      <section aria-labelledby="priority-clearance-heading" className="mx-auto w-full max-w-[1040px] px-4 pt-9 sm:px-6 lg:px-8">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 id="priority-clearance-heading" className="flex items-center gap-2 text-xl font-extrabold tracking-tight sm:text-2xl">
              <Zap className="size-5 text-rose-400" aria-hidden="true" />
              Priority Clearance Lots
            </h2>
            <p className="mt-1 text-xs text-muted sm:text-sm">
              Fast-moving closeouts and direct controlled wholesale lots — first-come, first-served.
            </p>
          </div>
          <Link href="/inventory" className="text-xs font-semibold text-teal-DEFAULT hover:text-teal-hover sm:text-sm">
            View Full Board →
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
                <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-teal-DEFAULT">
                  Incoming Batch Queue
                </p>
                <h3 className="mt-1.5 text-xl font-bold text-foreground">
                  New clearance stock sheets drop directly to Telegram &amp; WhatsApp first
                </h3>
                <p className="mt-2 text-sm leading-6 text-muted">
                  Recent public lots have cleared out. Send your target brands, puff range, quantity, and preferred warehouse to lock incoming closeout batches early.
                </p>
              </div>
              <div className="flex flex-wrap gap-3 shrink-0">
                <a
                  href={telegramDeskHref}
                  className="rounded-xl bg-teal-DEFAULT px-5 py-3 text-sm font-bold text-background transition-colors hover:bg-teal-hover"
                >
                  Request via Telegram
                </a>
                <a
                  href={whatsappDeskHref}
                  className="rounded-xl border border-border bg-background px-5 py-3 text-sm font-semibold text-foreground transition-colors hover:bg-surface"
                >
                  Request via WhatsApp
                </a>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Live Clearance Stock Board (Cards <-> B2B Stock Sheet + Quick Filters + Past Deals Tab) */}
      <section aria-labelledby="live-board-heading" className="mx-auto w-full max-w-[1200px] px-4 py-10 sm:px-6 lg:px-8">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 id="live-board-heading" className="text-xl font-extrabold tracking-tight sm:text-2xl">
              Live Clearance Stock Board
            </h2>
            <p className="mt-1 text-xs text-muted sm:text-sm">
              Filter by clearance band, direct controlled lots, warehouse, or brand — switch to Stock Sheet for rapid B2B scanning.
            </p>
          </div>
          <Link href="/brand" className="text-xs font-semibold text-muted hover:text-teal-DEFAULT sm:text-sm">
            Browse All Brands →
          </Link>
        </div>

        <LiveStockBoard
          items={inventory}
          telegramHref={telegramDeskHref}
          whatsappHref={whatsappDeskHref}
          maxItemsPerTab={9}
          viewAllHref="/inventory"
        />

        {/* Private Clearance Broadcast Banner */}
        <div className="mt-10 flex flex-col justify-between gap-5 rounded-2xl border border-teal-DEFAULT/35 bg-[linear-gradient(135deg,rgba(34,199,169,0.12),#111827)] p-6 sm:p-8 md:flex-row md:items-center">
          <div>
            <p className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-teal-DEFAULT">
              Private Clearance Broadcast
            </p>
            <h2 className="mt-1.5 text-xl font-bold text-foreground sm:text-2xl">
              Clearance lots move in hours — get the Daily Stock Sheet first
            </h2>
            <p className="mt-2 max-w-2xl text-sm text-muted">
              Connect with our wholesale sourcing desk on Telegram or WhatsApp to receive fresh under-$3 closeout lists and direct controlled lots before public inventory sells out.
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap gap-3">
            <a
              href={telegramDeskHref}
              className="rounded-xl bg-teal-DEFAULT px-5 py-3 text-sm font-bold text-background transition-colors hover:bg-teal-hover"
            >
              Join Telegram Alerts
            </a>
            <a
              href={whatsappDeskHref}
              className="rounded-xl border border-border bg-background px-5 py-3 text-sm font-semibold text-foreground transition-colors hover:bg-surface"
            >
              WhatsApp Alerts
            </a>
          </div>
        </div>
      </section>

      {/* Compact How It Works */}
      <section className="w-full border-y border-border bg-surface/60 px-4 py-12 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-[1100px]">
          <div className="mb-8 text-center">
            <h2 className="text-2xl font-bold">How VapeStockHub Works</h2>
            <p className="mx-auto mt-2 max-w-2xl text-sm text-muted">
              A streamlined B2B workflow built for buyers moving quickly from live clearance discovery to direct stock locking.
            </p>
          </div>
          <div className="grid grid-cols-1 gap-6 text-center md:grid-cols-3">
            <div className="rounded-xl border border-border bg-background/60 p-5">
              <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-teal-DEFAULT/15 text-base font-extrabold text-teal-DEFAULT">1</div>
              <h3 className="text-base font-bold">Scan Live Clearance Lots</h3>
              <p className="mt-1.5 text-xs leading-6 text-muted">
                Filter active stock by warehouse hub, brand, under-$3 clearance band, or direct controlled inquiry lots.
              </p>
            </div>
            <div className="rounded-xl border border-border bg-background/60 p-5">
              <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-teal-DEFAULT/15 text-base font-extrabold text-teal-DEFAULT">2</div>
              <h3 className="text-base font-bold">Review Real Lot Specs</h3>
              <p className="mt-1.5 text-xs leading-6 text-muted">
                Inspect flavor breakdowns, ready unit counts, warehouse location, MOQ, and pricing mode on each lot page.
              </p>
            </div>
            <div className="rounded-xl border border-border bg-background/60 p-5">
              <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-teal-DEFAULT/15 text-base font-extrabold text-teal-DEFAULT">3</div>
              <h3 className="text-base font-bold">Lock Directly via TG / WA</h3>
              <p className="mt-1.5 text-xs leading-6 text-muted">
                Open Telegram or WhatsApp with pre-filled lot context to confirm live remaining quantities and final terms.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* SEO FAQ Section */}
      <section className="mx-auto w-full max-w-4xl px-4 py-12 sm:px-6">
        <div className="mb-8 text-center">
          <h2 className="text-2xl font-bold">Frequently Asked Questions</h2>
          <p className="mt-2 text-sm text-muted">
            Key details for B2B buyers sourcing wholesale clearance vape stock on VapeStockHub.
          </p>
        </div>
        <div className="space-y-4">
          <div className="rounded-xl border border-border bg-surface p-5">
            <h3 className="text-base font-bold">Where can I find cheap disposable vapes in bulk?</h3>
            <p className="mt-1.5 text-sm leading-6 text-muted">
              Start from our <Link href="/price/under-3" className="text-teal-DEFAULT hover:text-teal-hover">Under $3 clearance price band</Link>, then confirm live remaining quantity, flavor split, and warehouse dispatch terms directly.
            </p>
          </div>
          <div className="rounded-xl border border-border bg-surface p-5">
            <h3 className="text-base font-bold">Why do some lots show a public price while others show Direct Lot Inquiry Price?</h3>
            <p className="mt-1.5 text-sm leading-6 text-muted">
              Fast-moving clearance offers often publish a transparent reference unit price, while larger direct controlled lots use inquiry pricing so volume tiers and full-lot takeovers can be negotiated privately.
            </p>
          </div>
          <div className="rounded-xl border border-border bg-surface p-5">
            <h3 className="text-base font-bold">Why do listings highlight warehouse location across USA, EU, UAE, and Shenzhen?</h3>
            <p className="mt-1.5 text-sm leading-6 text-muted">
              Clearance buyers frequently source across regions. Knowing the exact physical warehouse helps you estimate freight time, pickup options, and landed unit margin before sending an inquiry.
            </p>
          </div>
          <div className="rounded-xl border border-border bg-surface p-5">
            <h3 className="text-base font-bold">Are these listings for retail checkout?</h3>
            <p className="mt-1.5 text-sm leading-6 text-muted">
              No. VapeStockHub is strictly a B2B wholesale clearance discovery and inquiry-routing desk, not a retail cart or consumer checkout store.
            </p>
          </div>
        </div>
      </section>
    </main>
  )
}
