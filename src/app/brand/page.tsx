import Link from 'next/link'

import { buildInventoryFacets, toSlug } from '@/lib/inventory'
import { isAvailableStock } from '@/lib/inventory-lifecycle'
import { getPublicInventory } from '@/lib/public-inventory'
import { BRAND_BASE_PATH, siteConfig } from '@/lib/site'

export const metadata = {
  title: 'Wholesale Vape Brands | VapeStockHub',
  alternates: { canonical: `${siteConfig.url}${BRAND_BASE_PATH}` },
  description: 'Browse wholesale disposable vape brands. Compare available units, MOQ, and warehouse locations.',
}

export default async function BrandIndexPage() {
  const inventoryOptions = await getPublicInventory()
  const brands = buildInventoryFacets((inventoryOptions ?? []).map((item) => item.brand))

  return (
    <main className="mx-auto flex min-h-screen max-w-7xl flex-col gap-8 px-4 py-12 sm:px-6 lg:px-8">
      <div className="rounded-2xl border border-border bg-surface p-8 text-center sm:p-12">
        <h1 className="text-3xl font-bold text-foreground md:text-5xl">
          Wholesale Vape <span className="text-teal-DEFAULT">Brands</span>
        </h1>
        <p className="mx-auto mt-3 max-w-2xl text-base text-muted sm:text-lg">
          Available and sold-out wholesale disposable vapes by brand.
        </p>
      </div>

      {brands.length > 0 ? (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {brands.map((brand) => (
            <Link
              key={brand.slug}
              href={`${BRAND_BASE_PATH}/${brand.slug}`}
              className="group rounded-xl border border-border bg-surface p-8 text-center transition-all hover:border-teal-DEFAULT/50"
            >
              <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full border border-border bg-background text-xl font-bold text-teal-DEFAULT">
                {brand.label.charAt(0)}
              </div>
              <h2 className="mb-2 text-xl font-bold transition-colors group-hover:text-teal-DEFAULT">
                {brand.label}
              </h2>
              <p className="text-sm tabular-nums text-muted">
                {inventoryOptions.filter((item) => toSlug(item.brand) === brand.slug && isAvailableStock(item)).length} available ·{' '}
                {inventoryOptions.filter((item) => toSlug(item.brand) === brand.slug && item.status === 'sold').length} sold out
              </p>
            </Link>
          ))}
        </div>
      ) : (
        <div className="rounded-2xl border border-border bg-surface px-6 py-16 text-center">
          <h2 className="text-xl font-bold text-foreground">No brands listed</h2>
          <p className="mt-2 text-sm text-muted">
            Contact Telegram or WhatsApp with your brand requirements.
          </p>
        </div>
      )}
    </main>
  )
}
