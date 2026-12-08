import type { Metadata } from 'next'
import Link from 'next/link'

import LiveStockBoard from '@/components/inventory/LiveStockBoard'
import {
  buildInventoryFacets,
  InventoryRecord,
  resolveFacetLabelBySlug,
} from '@/lib/inventory'
import { inventoryAvailabilityRank, isAvailableStock, isStockOnRequest } from '@/lib/inventory-lifecycle'
import {
  inventoryTargetsFeaturedMarket,
  resolveFeaturedMarketLabelBySlug,
} from '@/lib/inventory-markets'
import { getPublicInventory } from '@/lib/public-inventory'
import { getTrackedContactHref, siteConfig } from '@/lib/site'

type InventorySearchParams = {
  [key: string]: string | string[] | undefined
}

function getSingleParam(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value
}

function normalizeSearchQuery(value: string | string[] | undefined) {
  return getSingleParam(value)?.trim().replace(/\s+/g, ' ').slice(0, 80) ?? ''
}

function buildInventoryHref({
  q,
  brand,
  warehouse,
  sort,
}: {
  q?: string
  brand?: string
  warehouse?: string
  sort?: string
}) {
  const searchParams = new URLSearchParams()

  if (q) searchParams.set('q', q)
  if (brand) searchParams.set('brand', brand)
  if (warehouse) searchParams.set('warehouse', warehouse)
  if (sort && sort !== 'newest') searchParams.set('sort', sort)

  const query = searchParams.toString()
  return query ? `/inventory?${query}` : '/inventory'
}

function inventoryMatchesSearchQuery(item: InventoryRecord, searchQuery: string) {
  if (!searchQuery) return true

  const queryTokens = searchQuery
    .toLowerCase()
    .split(' ')
    .map((token) => token.trim())
    .filter(Boolean)

  if (queryTokens.length === 0) return true

  const haystack = [
    item.title,
    item.brand,
    item.model_name,
    item.product_type,
    item.flavor,
    item.warehouse_location,
    item.pricing_note,
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase()

  return queryTokens.every((token) => haystack.includes(token))
}

function FacetList({
  title,
  items,
  activeSlug,
  buildHref,
  emptyLabel,
}: {
  title: string
  items: Array<{ label: string; slug: string; count: number }>
  activeSlug?: string
  buildHref: (slug: string) => string
  emptyLabel: string
}) {
  if (items.length === 0) {
    return (
      <div>
        <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted">{title}</h3>
        <p className="text-sm text-muted">{emptyLabel}</p>
      </div>
    )
  }

  const primaryItems = items.slice(0, 8)
  const secondaryItems = items.slice(8)

  const renderFacetLinks = (facets: Array<{ label: string; slug: string; count: number }>) => (
    <ul className="space-y-2">
      {facets.map((facet) => (
        <li key={facet.slug}>
          <Link
            href={buildHref(facet.slug)}
            className={`text-sm transition-colors hover:text-teal-DEFAULT ${activeSlug === facet.slug ? 'font-bold text-teal-DEFAULT' : 'text-foreground/85'}`}
          >
            {facet.label} <span className="tabular-nums text-xs text-muted">({facet.count})</span>
          </Link>
        </li>
      ))}
    </ul>
  )

  return (
    <div>
      <div className="mb-3 flex items-center justify-between gap-3">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-muted">{title}</h3>
        <span className="text-[11px] tabular-nums text-muted">{items.length}</span>
      </div>
      {renderFacetLinks(primaryItems)}
      {secondaryItems.length > 0 ? (
        <details className="mt-3">
          <summary className="cursor-pointer list-none rounded-lg border border-border bg-surface px-3 py-2 text-xs font-medium text-teal-DEFAULT hover:border-teal-DEFAULT/40 hover:text-teal-hover">
            View all {title.toLowerCase()} ({items.length})
          </summary>
          <div className="mt-3 border-t border-border pt-3">{renderFacetLinks(secondaryItems)}</div>
        </details>
      ) : null}
    </div>
  )
}

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<InventorySearchParams>
}): Promise<Metadata> {
  const params = await searchParams
  const hasQueryModifiers = Boolean(
    normalizeSearchQuery(params.q) ||
      getSingleParam(params.brand) ||
      getSingleParam(params.market) ||
      getSingleParam(params.warehouse) ||
      getSingleParam(params.sort) ||
      getSingleParam(params.page)
  )

  return {
    title: 'Wholesale Disposable Vapes in Bulk | VapeStockHub',
    description:
      'Live B2B clearance inventory board for wholesale disposable vapes. Filter active lots by warehouse, brand, and price band, or switch to Stock Sheet view.',
    alternates: {
      canonical: `${siteConfig.url}/inventory`,
    },
    robots: {
      index: !hasQueryModifiers,
      follow: true,
    },
  }
}

export default async function InventoryPage({
  searchParams,
}: {
  searchParams: Promise<InventorySearchParams>
}) {
  const params = await searchParams
  const facetOptions = await getPublicInventory()

  const searchQuery = normalizeSearchQuery(params.q)
  const brandSlug = getSingleParam(params.brand)
  const marketSlug = getSingleParam(params.market)
  const warehouseSlug = getSingleParam(params.warehouse)
  const sort = getSingleParam(params.sort)

  const availableBrands = buildInventoryFacets((facetOptions ?? []).map((item) => item.brand))
  const availableWarehouses = buildInventoryFacets((facetOptions ?? []).map((item) => item.warehouse_location))

  const brand = brandSlug
    ? resolveFacetLabelBySlug((facetOptions ?? []).map((item) => item.brand), brandSlug) ?? undefined
    : undefined
  const market = marketSlug
    ? resolveFeaturedMarketLabelBySlug(facetOptions ?? [], marketSlug) ?? undefined
    : undefined
  const warehouse = warehouseSlug
    ? resolveFacetLabelBySlug((facetOptions ?? []).map((item) => item.warehouse_location), warehouseSlug) ?? undefined
    : undefined

  const filteredItems = facetOptions
    .filter((item) => !brandSlug || (brand && item.brand === brand))
    .filter((item) => !warehouseSlug || (warehouse && item.warehouse_location === warehouse))
    .filter((item) => inventoryMatchesSearchQuery(item, searchQuery))
    .filter((item) => !marketSlug || (market && inventoryTargetsFeaturedMarket(item, market)))
    .sort((left, right) => {
      const statusOrder = inventoryAvailabilityRank(left) - inventoryAvailabilityRank(right)
      if (statusOrder) return statusOrder
      if (sort === 'price_asc' || sort === 'price_desc') {
        if (left.price === null || right.price === null) {
          return Number(left.price === null) - Number(right.price === null)
        }
        return sort === 'price_asc' ? left.price - right.price : right.price - left.price
      }

      return right.created_at.localeCompare(left.created_at)
    })

  const availableCount = filteredItems.filter(isAvailableStock).length
  const onRequestCount = filteredItems.filter(isStockOnRequest).length
  const hasUrlFilters = Boolean(searchQuery || brand || warehouse || market)

  // If the user explicitly searched/filtered and only sold-out matches exist, open Past Deals directly so they see their result immediately.
  const defaultTab =
    hasUrlFilters && availableCount === 0 && onRequestCount === 0 && filteredItems.length > 0
      ? 'sold'
      : undefined

  const newestHref = buildInventoryHref({ q: searchQuery, brand: brandSlug, warehouse: warehouseSlug })
  const priceAscHref = buildInventoryHref({ q: searchQuery, brand: brandSlug, warehouse: warehouseSlug, sort: 'price_asc' })
  const clearFiltersHref = '/inventory'
  const clearBrandHref = buildInventoryHref({ q: searchQuery, warehouse: warehouseSlug, sort })
  const clearWarehouseHref = buildInventoryHref({ q: searchQuery, brand: brandSlug, sort })
  const clearSearchHref = buildInventoryHref({ brand: brandSlug, warehouse: warehouseSlug, sort })

  const inquiryContext = `Hi VapeStockHub, I'm sourcing wholesale vape clearance stock${brand ? ` from ${brand}` : ''}${warehouse ? ` in ${warehouse}` : ''}${searchQuery ? ` matching "${searchQuery}"` : ''}. Please confirm available options, quantity, MOQ and pricing.`
  const telegramHref = getTrackedContactHref({
    channel: 'telegram',
    sourcePageType: 'inventory',
    sourcePageSlug: 'index',
    message: inquiryContext,
  })
  const whatsappHref = getTrackedContactHref({
    channel: 'whatsapp',
    sourcePageType: 'inventory',
    sourcePageSlug: 'index',
    message: inquiryContext,
  })

  const filterContent = (
    <div>
      <h2 className="mb-2 text-lg font-bold">Filters</h2>
      <p className="mb-5 text-xs leading-5 text-muted">
        Narrow clearance lots by warehouse hub or brand.
      </p>

      {(searchQuery || brand || warehouse) && (
        <div className="mb-5 flex flex-wrap gap-2">
          {searchQuery && (
            <span className="flex items-center gap-1 rounded-md border border-border bg-surface px-2 py-1 text-xs">
              Search: {searchQuery}
              <Link href={clearSearchHref} className="ml-1 text-muted hover:text-foreground">×</Link>
            </span>
          )}
          {warehouse && (
            <span className="flex items-center gap-1 rounded-md border border-border bg-surface px-2 py-1 text-xs">
              Warehouse: {warehouse}
              <Link href={clearWarehouseHref} className="ml-1 text-muted hover:text-foreground">×</Link>
            </span>
          )}
          {brand && (
            <span className="flex items-center gap-1 rounded-md border border-border bg-surface px-2 py-1 text-xs">
              Brand: {brand}
              <Link href={clearBrandHref} className="ml-1 text-muted hover:text-foreground">×</Link>
            </span>
          )}
          <Link href={clearFiltersHref} className="py-1 text-xs font-semibold text-teal-DEFAULT hover:underline">
            Clear all
          </Link>
        </div>
      )}

      <div className="space-y-6">
        <FacetList
          title="Warehouses"
          items={availableWarehouses}
          activeSlug={warehouseSlug}
          buildHref={(slug) => buildInventoryHref({ q: searchQuery, brand: brandSlug, warehouse: slug, sort })}
          emptyLabel="No warehouse locations available yet."
        />

        <FacetList
          title="Brands"
          items={availableBrands}
          activeSlug={brandSlug}
          buildHref={(slug) => buildInventoryHref({ q: searchQuery, brand: slug, warehouse: warehouseSlug, sort })}
          emptyLabel="No brands available yet."
        />

        <div className="border-t border-border pt-5">
          <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted">Price Bands</h3>
          <ul className="space-y-2 text-sm">
            <li>
              <Link href="/price/under-3" className="font-semibold text-rose-300 hover:text-rose-200">
                🔥 Under $3.00 Clearance
              </Link>
            </li>
            <li>
              <Link href="/price/3-to-5" className="text-foreground/85 hover:text-teal-DEFAULT">
                $3.00 – $5.00
              </Link>
            </li>
            <li>
              <Link href="/price/5-to-8" className="text-foreground/85 hover:text-teal-DEFAULT">
                $5.00 – $8.00
              </Link>
            </li>
          </ul>
        </div>
      </div>
    </div>
  )

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-[1200px] flex-col gap-6 px-4 py-9 sm:px-6 lg:flex-row lg:gap-8 lg:px-8">
      <aside className="hidden w-52 shrink-0 lg:block">{filterContent}</aside>

      <div className="min-w-0 flex-1">
        <div className="mb-6 border-b border-border pb-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">Wholesale Disposable Vapes in Bulk</h1>
              <p className="mt-2 max-w-3xl text-sm text-muted">
                Live clearance and closeout lots by warehouse, brand, and price mode. Switch between Cards and B2B Stock Sheet anytime.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs text-muted">Sort:</span>
              <Link
                href={newestHref}
                className={`rounded-lg border px-3 py-1.5 text-xs font-semibold ${
                  !sort || sort === 'newest'
                    ? 'border-teal-DEFAULT bg-surface text-teal-DEFAULT'
                    : 'border-border text-muted hover:text-foreground'
                }`}
              >
                Newest
              </Link>
              <Link
                href={priceAscHref}
                className={`rounded-lg border px-3 py-1.5 text-xs font-semibold ${
                  sort === 'price_asc'
                    ? 'border-teal-DEFAULT bg-surface text-teal-DEFAULT'
                    : 'border-border text-muted hover:text-foreground'
                }`}
              >
                Price: Low to High
              </Link>
            </div>
          </div>
        </div>

        <details className="mb-5 rounded-xl border border-border bg-surface lg:hidden">
          <summary className="cursor-pointer px-4 py-3 text-sm font-semibold">Filters (Warehouse / Brand / Price)</summary>
          <div className="border-t border-border p-4">{filterContent}</div>
        </details>

        {/* Search Bar */}
        <div className="mb-6 rounded-2xl border border-border bg-surface p-4">
          <form action="/inventory" method="get" className="flex flex-col gap-3 sm:flex-row sm:items-center">
            {brandSlug ? <input type="hidden" name="brand" value={brandSlug} /> : null}
            {warehouseSlug ? <input type="hidden" name="warehouse" value={warehouseSlug} /> : null}
            {sort && sort !== 'newest' ? <input type="hidden" name="sort" value={sort} /> : null}
            <div className="flex-1">
              <label htmlFor="inventory-search" className="sr-only">
                Search wholesale stock
              </label>
              <input
                id="inventory-search"
                name="q"
                defaultValue={searchQuery}
                placeholder="Search by brand, model, flavor, or warehouse (e.g. Lost Angel, USA, Mint)..."
                className="w-full rounded-xl border border-border bg-background px-4 py-2.5 text-sm text-foreground outline-none transition-colors placeholder:text-muted focus:border-teal-DEFAULT"
              />
            </div>
            <div className="flex gap-2.5">
              <button
                type="submit"
                className="rounded-xl bg-teal-DEFAULT px-5 py-2.5 text-sm font-bold text-background transition-colors hover:bg-teal-hover"
              >
                Search
              </button>
              {(searchQuery || brand || warehouse || sort) && (
                <Link
                  href={clearFiltersHref}
                  className="rounded-xl border border-border px-4 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-background"
                >
                  Reset
                </Link>
              )}
            </div>
          </form>
        </div>

        {/* Live Clearance Stock Board */}
        <LiveStockBoard
          items={filteredItems}
          telegramHref={telegramHref}
          whatsappHref={whatsappHref}
          showQuickFilters={!hasUrlFilters}
          defaultTab={defaultTab}
        />

        <section className="mt-14 border-t border-border pt-10">
          <div className="mb-6">
            <h2 className="text-xl font-bold">Wholesale Clearance FAQ</h2>
            <p className="mt-1.5 max-w-3xl text-sm text-muted">
              Key questions from B2B buyers reviewing bulk disposable vape clearance lots before locking stock.
            </p>
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="rounded-xl border border-border bg-surface p-5">
              <h3 className="mb-1.5 text-base font-bold">What is the MOQ for wholesale clearance lots?</h3>
              <p className="text-xs leading-6 text-muted">
                MOQ varies by lot. Some closeout deals allow partial orders starting at 300–500 pcs, while deeply discounted direct lots favor larger takeovers.
              </p>
            </div>
            <div className="rounded-xl border border-border bg-surface p-5">
              <h3 className="mb-1.5 text-base font-bold">Can I find cheap disposable vapes under $3 here?</h3>
              <p className="text-xs leading-6 text-muted">
                Yes. Use the <Link href="/price/under-3" className="text-teal-DEFAULT hover:text-teal-hover">Under $3 clearance price band</Link> or quick filter pill to screen low-cost wholesale lots immediately.
              </p>
            </div>
            <div className="rounded-xl border border-border bg-surface p-5">
              <h3 className="mb-1.5 text-base font-bold">How do I lock fast-moving stock?</h3>
              <p className="text-xs leading-6 text-muted">
                Open any lot and click Telegram or WhatsApp with your target quantity and flavor split to confirm remaining units and dispatch terms.
              </p>
            </div>
          </div>
        </section>
      </div>
    </main>
  )
}
