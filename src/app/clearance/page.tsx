import type { Metadata } from 'next'
import Link from 'next/link'

import LiveStockBoard from '@/components/inventory/LiveStockBoard'
import { getClearanceItems } from '@/lib/inventory-lifecycle'
import { getPublicInventory } from '@/lib/public-inventory'
import {
  CLEARANCE_PATH,
  getTrackedContactHref,
  PRICE_BASE_PATH,
  siteConfig,
  WHOLESALE_BASE_PATH,
} from '@/lib/site'

export const metadata: Metadata = {
  title: 'Clearance Disposable Vapes & Cheap Bulk Vapes | VapeStockHub',
  description:
    'Discount and clearance disposable vapes from global warehouses. Browse cheap disposable vapes under $3 and urgent wholesale clearance deals.',
  alternates: {
    canonical: `${siteConfig.url}${CLEARANCE_PATH}`,
  },
  robots: {
    index: true,
    follow: true,
  },
}

export default async function ClearancePage() {
  const allItems = await getPublicInventory()
  const clearanceItems = getClearanceItems(allItems)

  const inquiryMessage =
    "Hi VapeStockHub, I'm sourcing clearance disposable vapes. Please confirm live quantity, pricing, MOQ, and warehouse availability."

  const telegramHref = getTrackedContactHref({
    channel: 'telegram',
    sourcePageType: 'clearance',
    sourcePageSlug: 'clearance',
    message: inquiryMessage,
  })
  const whatsappHref = getTrackedContactHref({
    channel: 'whatsapp',
    sourcePageType: 'clearance',
    sourcePageSlug: 'clearance',
    message: inquiryMessage,
  })

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-[1200px] flex-col gap-8 px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-6">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
            Clearance Disposable Vapes
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-muted sm:text-base">
            Cheap disposable vapes under $3 and urgent wholesale clearance across global warehouses.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-xs font-semibold">
          <Link
            href={`${PRICE_BASE_PATH}/under-3`}
            className="rounded-lg border border-border bg-surface px-3.5 py-2 text-foreground/90 transition-colors hover:border-teal-DEFAULT hover:text-teal-DEFAULT"
          >
            Under $3 Archive &amp; Live
          </Link>
          <Link
            href={WHOLESALE_BASE_PATH}
            className="rounded-lg border border-border bg-surface px-3.5 py-2 text-foreground/90 transition-colors hover:border-teal-DEFAULT hover:text-teal-DEFAULT"
          >
            All Wholesale →
          </Link>
        </div>
      </div>

      <LiveStockBoard
        items={clearanceItems}
        telegramHref={telegramHref}
        whatsappHref={whatsappHref}
        showQuickFilters={true}
      />

      <section className="border-t border-border pt-10">
        <h2 className="mb-6 text-xl font-bold">Clearance Vapes FAQ</h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="rounded-xl border border-border bg-surface p-5">
            <h3 className="mb-1.5 text-base font-bold">What qualifies for wholesale clearance?</h3>
            <p className="text-xs leading-6 text-muted">
              This page brings together urgent clearance deals and active wholesale disposable vapes priced below $3 per unit, including inquiry-priced clearance releases.
            </p>
          </div>
          <div className="rounded-xl border border-border bg-surface p-5">
            <h3 className="mb-1.5 text-base font-bold">How fast do discount disposable vapes move?</h3>
            <p className="text-xs leading-6 text-muted">
              Clearance quantities are finite and change as orders lock specific flavors. Message Telegram or WhatsApp with your target quantity and warehouse to confirm availability.
            </p>
          </div>
          <div className="rounded-xl border border-border bg-surface p-5">
            <h3 className="mb-1.5 text-base font-bold">Which warehouses ship cheap disposable vapes?</h3>
            <p className="text-xs leading-6 text-muted">
              Clearance stock is listed across regional hubs including USA, EU, UAE, and Shenzhen. Check the warehouse label on each card before inquiring.
            </p>
          </div>
        </div>
      </section>
    </main>
  )
}
