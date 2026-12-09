import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import InventoryCollection from '@/components/inventory/InventoryCollection'
import { getPriceTierItems, PRICE_TIER_SLUGS } from '@/lib/inventory-price'
import { getPublicInventory } from '@/lib/public-inventory'
import { TAXONOMY_INDEX_THRESHOLDS } from '@/lib/seo'
import { CLEARANCE_PATH, PRICE_BASE_PATH, siteConfig } from '@/lib/site'

export const revalidate = 3600

const priceTierCopy: Record<
  string,
  {
    h1: string
    title: string
    description: string
    intro: string
  }
> = {
  'under-3': {
    h1: 'Cheap Disposable Vapes for Wholesale Clearance',
    title: 'Cheap Disposable Vapes Under $3 Wholesale | VapeStockHub',
    description:
      'Browse cheap disposable vapes under $3 wholesale. Compare clearance unit price, MOQ, warehouse location, and live availability.',
    intro: 'Public wholesale and clearance prices under $3.00. Sold-out items show previous unit prices.',
  },
  '3-to-5': {
    h1: 'Wholesale Disposable Vapes from $3 to $5',
    title: 'Wholesale Disposable Vapes ($3 to $5) | VapeStockHub',
    description:
      'Browse wholesale disposable vapes from $3 to $5 by MOQ, warehouse location, and live availability.',
    intro: 'Public wholesale prices from $3.00 to $5.00. Sold-out items show previous unit prices.',
  },
  '5-to-8': {
    h1: 'Wholesale Disposable Vapes from $5 to $8',
    title: 'Wholesale Disposable Vapes ($5 to $8) | VapeStockHub',
    description:
      'Browse wholesale disposable vapes priced from $5 to $8 by MOQ, warehouse location, and availability.',
    intro: 'Public wholesale prices from $5.00 to $8.00. Sold-out items show previous unit prices.',
  },
  'over-8': {
    h1: 'Wholesale Vapes Over $8',
    title: 'Wholesale Disposable Vapes Over $8 | VapeStockHub',
    description:
      'Browse wholesale vape devices and kits priced over $8 by MOQ, warehouse location, and availability.',
    intro: 'Public wholesale prices above $8.00. Sold-out items show previous unit prices.',
  },
}

function isSupportedPriceTierSlug(slug: string) {
  return PRICE_TIER_SLUGS.some((value) => value === slug)
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const resolvedParams = await params

  if (!isSupportedPriceTierSlug(resolvedParams.slug)) {
    return {
      title: 'Price Range Not Found | VapeStockHub',
      robots: {
        index: false,
        follow: false,
      },
    }
  }

  const count = getPriceTierItems(await getPublicInventory(), resolvedParams.slug).length
  const tierCopy = priceTierCopy[resolvedParams.slug]

  return {
    title: tierCopy.title,
    description: tierCopy.description,
    alternates: {
      canonical: `${siteConfig.url}${PRICE_BASE_PATH}/${resolvedParams.slug}`,
    },
    robots: {
      index: (count ?? 0) >= TAXONOMY_INDEX_THRESHOLDS.price,
      follow: true,
    },
  }
}

export default async function PricePage({ params }: { params: Promise<{ slug: string }> }) {
  const resolvedParams = await params

  if (!isSupportedPriceTierSlug(resolvedParams.slug)) {
    notFound()
  }

  const items = getPriceTierItems(await getPublicInventory(), resolvedParams.slug)
  const tierCopy = priceTierCopy[resolvedParams.slug]

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-[1160px] flex-col gap-8 px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4 rounded-2xl border border-border bg-surface/40 p-6 text-left sm:p-8">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight text-foreground md:text-4xl">
            {tierCopy.h1}
          </h1>
          <p className="mt-3 max-w-2xl text-base leading-7 text-muted">
            {tierCopy.intro}
          </p>
        </div>
        {resolvedParams.slug === 'under-3' && (
          <Link
            href={CLEARANCE_PATH}
            className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-4 py-2 text-xs font-semibold text-rose-200 transition-colors hover:border-rose-400"
          >
            All Clearance Deals →
          </Link>
        )}
      </div>

      <InventoryCollection
        items={items}
        sourcePageType="price"
        sourcePageSlug={resolvedParams.slug}
        sourcingContext={tierCopy.h1.toLowerCase()}
      />

      {resolvedParams.slug === 'under-3' && (
        <section className="border-t border-border pt-12">
          <h2 className="mb-8 text-2xl font-bold">Cheap Disposable Vapes FAQ</h2>
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            <div className="rounded-xl border border-border bg-surface p-6">
              <h3 className="mb-2 text-lg font-bold">Where can I buy cheap disposable vapes in bulk?</h3>
              <p className="text-sm text-muted">
                Active listings show current unit prices under $3. Sold-out pages keep previous pricing for reference. Confirm live availability on Telegram or WhatsApp.
              </p>
            </div>
            <div className="rounded-xl border border-border bg-surface p-6">
              <h3 className="mb-2 text-lg font-bold">Are clearance disposable vapes ready to ship?</h3>
              <p className="text-sm text-muted">
                Warehouse location and dispatch options vary by product. Message Telegram or WhatsApp to confirm local warehouse availability.
              </p>
            </div>
            <div className="rounded-xl border border-border bg-surface p-6">
              <h3 className="mb-2 text-lg font-bold">Can I mix flavors in a budget wholesale order?</h3>
              <p className="text-sm text-muted">
                Flavor mixes depend on remaining quantity and MOQ. Send your target quantity and preferred flavors on inquiry.
              </p>
            </div>
          </div>
        </section>
      )}
    </main>
  )
}
