import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import InventoryCollection from '@/components/inventory/InventoryCollection'
import { resolveFacetLabelBySlug, toSlug } from '@/lib/inventory'
import { getPublicInventory } from '@/lib/public-inventory'
import { TAXONOMY_INDEX_THRESHOLDS } from '@/lib/seo'
import { BRAND_BASE_PATH, siteConfig } from '@/lib/site'

export const revalidate = 3600

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const resolvedParams = await params
  const brandOptions = await getPublicInventory()

  const brandName = resolveFacetLabelBySlug((brandOptions ?? []).map((item) => item.brand), resolvedParams.slug)

  if (!brandName) {
    return {
      title: 'Brand Not Found | VapeStockHub',
      robots: {
        index: false,
        follow: false,
      },
    }
  }

  const count = brandOptions.filter((item) => toSlug(item.brand) === resolvedParams.slug).length

  return {
    title: `${brandName} Wholesale Vapes | VapeStockHub`,
    description: `Wholesale ${brandName} disposable vapes. Check available units, specs, MOQ, and warehouse locations, or inquire on Telegram and WhatsApp.`,
    alternates: {
      canonical: `${siteConfig.url}${BRAND_BASE_PATH}/${resolvedParams.slug}`,
    },
    robots: {
      index: (count ?? 0) >= TAXONOMY_INDEX_THRESHOLDS.brand,
      follow: true,
    },
  }
}

export default async function BrandPage({ params }: { params: Promise<{ slug: string }> }) {
  const resolvedParams = await params
  const brandOptions = await getPublicInventory()

  const brandName = resolveFacetLabelBySlug((brandOptions ?? []).map((item) => item.brand), resolvedParams.slug)

  if (!brandName) {
    notFound()
  }

  const items = brandOptions.filter((item) => toSlug(item.brand) === resolvedParams.slug)

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-[1160px] flex-col gap-8 px-4 py-10 sm:px-6 lg:px-8">
      <div className="rounded-2xl border border-border bg-surface/40 p-6 text-left sm:p-8">
        <h1 className="text-3xl font-semibold tracking-tight text-foreground md:text-4xl">
          <span className="text-teal-DEFAULT">{brandName}</span> Wholesale Vapes
        </h1>
        <p className="mt-3 max-w-2xl text-base leading-7 text-muted">
          Available and sold-out {brandName} wholesale listings across global warehouses.
        </p>
      </div>

      <InventoryCollection
        items={items}
        sourcePageType="brand"
        sourcePageSlug={resolvedParams.slug}
        sourcingContext={`${brandName} wholesale vapes`}
      />

      <section className="border-t border-border pt-8">
        <h2 className="mb-6 text-2xl font-bold">{brandName} Wholesale FAQ</h2>
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          <div className="rounded-xl border border-border bg-surface p-6">
            <h3 className="mb-2 text-lg font-bold">Can I buy {brandName} disposable vapes in bulk?</h3>
            <p className="text-sm text-muted">
              Yes. Review active {brandName} listings on this page and confirm quantity, pricing, and warehouse dispatch via Telegram or WhatsApp.
            </p>
          </div>
          <div className="rounded-xl border border-border bg-surface p-6">
            <h3 className="mb-2 text-lg font-bold">What is the MOQ for {brandName} wholesale orders?</h3>
            <p className="text-sm text-muted">
              MOQ varies by product and warehouse. Open any {brandName} product page to check the minimum order quantity or request volume pricing.
            </p>
          </div>
          <div className="rounded-xl border border-border bg-surface p-6">
            <h3 className="mb-2 text-lg font-bold">Are there {brandName} clearance or discount deals?</h3>
            <p className="text-sm text-muted">
              Check visible clearance prices and the Clearance page for under-$3 and urgent {brandName} markdowns.
            </p>
          </div>
        </div>
      </section>
    </main>
  )
}
