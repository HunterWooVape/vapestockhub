import Link from 'next/link'

import { buildFeaturedMarketFacetsFromInventory, inventoryTargetsFeaturedMarket } from '@/lib/inventory-markets'
import { isAvailableStock } from '@/lib/inventory-lifecycle'
import { getPublicInventory } from '@/lib/public-inventory'
import { siteConfig } from '@/lib/site'

export const metadata = {
  title: 'Wholesale Disposable Vapes by Region | VapeStockHub',
  alternates: { canonical: `${siteConfig.url}/market` },
  robots: {
    index: false,
    follow: true,
  },
  description: 'Browse wholesale disposable vapes by region. Review available and sold-out listings by brand, MOQ, and warehouse.',
}

export default async function MarketIndexPage() {
  const inventory = await getPublicInventory()

  const markets = buildFeaturedMarketFacetsFromInventory(inventory ?? [])

  return (
    <main className="min-h-screen py-12 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto flex flex-col gap-8">
      <div className="bg-surface border border-border rounded-2xl p-8 sm:p-12 text-center">
        <h1 className="text-3xl md:text-5xl font-bold text-foreground mb-4">
          Wholesale Disposable Vapes by <span className="text-teal-DEFAULT">Region</span>
        </h1>
        <p className="text-lg text-muted max-w-2xl mx-auto">
          Select a region to review available and sold-out wholesale listings.
        </p>
      </div>

      {markets.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {markets.map((market) => (
            <Link
              key={market.slug}
              href={`/market/${market.slug}`}
              className="p-8 rounded-xl border border-border bg-surface hover:border-teal-DEFAULT/50 group transition-all"
            >
              <div className="mb-3 flex items-center justify-between gap-3">
                <h2 className="text-2xl font-bold group-hover:text-teal-DEFAULT transition-colors">
                  {market.label}
                </h2>
                <span className="rounded-full border border-border bg-background px-3 py-1 text-xs font-medium text-muted">
                  {inventory.filter((item) => inventoryTargetsFeaturedMarket(item, market.label) && isAvailableStock(item)).length} available · {inventory.filter((item) => inventoryTargetsFeaturedMarket(item, market.label) && item.status === 'sold').length} sold out
                </span>
              </div>
              <p className="text-muted">
                Wholesale disposable vapes for {market.label} buyers. Compare warehouse locations and confirm requirements on inquiry.
              </p>
            </Link>
          ))}
        </div>
      ) : (
        <div className="rounded-xl border border-border bg-surface p-8 text-center">
          <h2 className="text-2xl font-bold text-foreground">No regional pages listed</h2>
          <p className="mx-auto mt-3 max-w-2xl text-muted">
            Browse all wholesale disposable vapes by warehouse and brand instead.
          </p>
        </div>
      )}
    </main>
  )
}
