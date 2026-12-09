import type { Metadata } from 'next'
import Link from 'next/link'

import LiveStockBoard from '@/components/inventory/LiveStockBoard'
import {
  buildInventoryFacets,
  InventoryRecord,
  resolveFacetLabelBySlug,
} from '@/lib/inventory'
import { inventoryAvailabilityRank, isAvailableStock, isStockOnRequest } from '@/lib/inventory-lifecycle'
import { getPublicInventory } from '@/lib/public-inventory'
import {
  BRAND_BASE_PATH,
  CLEARANCE_PATH,
  getTrackedContactHref,
  getWholesaleUrl,
  PRICE_BASE_PATH,
  WHOLESALE_BASE_PATH,
} from '@/lib/site'

type WholesaleSearchParams = {
  [key: string]: string | string[] | undefined
}

function getSingleParam(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value
}

function normalizeSearchQuery(value: string | string[] | undefined) {
  return getSingleParam(value)?.trim().replace(/\s+/g, ' ').slice(0, 80) ?? ''
}

function buildWholesaleHref({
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
  return query ? `${WHOLESALE_BASE_PATH}?${query}` : WHOLESALE_BASE_PATH
}

function matchesSearchQuery(item: InventoryRecord, searchQuery: string) {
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
  searchParams: Promise<WholesaleSearchParams>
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
      'Browse wholesale disposable vapes by warehouse, brand, and price range. Compare units ready, MOQ, and flavors, or inquire on Telegram and WhatsApp.',
    alternates: {
      canonical: getWholesaleUrl(),
    },
    robots: {
      index: !hasQueryModifiers,
      follow: true,
    },
  }
}

export default async function WholesalePage({
  searchParams,
}: {
  searchParams: Promise<WholesaleSearchParams>
}) {
  const params = await searchParams
  const allItems = await getPublicInventory()

  const searchQuery = normalizeSearchQuery(params.q)
  const brandSlug = getSingleParam(params.brand)
  const warehouseSlug = getSingleParam(params.warehouse)
  const sort = getSingleParam(params.sort)

  const availableBrands = buildInventoryFacets((allItems ?? []).map((item) => item.brand))
  const availableWarehouses = buildInventoryFacets((allItems ?? []).map((item) => item.warehouse_location))

  const brand = brandSlug
    ? resolveFacetLabelBySlug((allItems ?? []).map((item) => item.brand), brandSlug) ?? undefined
    : undefined
  const warehouse = warehouseSlug
    ? resolveFacetLabelBySlug((allItems ?? []).map((item) => item.warehouse_location), warehouseSlug) ?? undefined
    : undefined

  const filteredItems = allItems
    .filter((item) => !brandSlug || (brand && item.brand === brand))
    .filter((item) => !warehouseSlug || (warehouse && item.warehouse_location === warehouse))
    .filter((item) => matchesSearchQuery(item, searchQuery))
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
  const hasUrlFilters = Boolean(searchQuery || brand || warehouse)

  const defaultTab =
    hasUrlFilters && availableCount === 0 && onRequestCount === 0 && filteredItems.length > 0
      ? 'sold'
      : undefined

  const newestHref = buildWholesaleHref({ q: searchQuery, brand: brandSlug, warehouse: warehouseSlug })
  const priceAscHref = buildWholesaleHref({ q: searchQuery, brand: brandSlug, warehouse: warehouseSlug, sort: 'price_asc' })
  const clearFiltersHref = WHOLESALE_BASE_PATH
  const clearBrandHref = buildWholesaleHref({ q: searchQuery, warehouse: warehouseSlug, sort })
  const clearWarehouseHref = buildWholesaleHref({ q: searchQuery, brand: brandSlug, sort })
  const clearSearchHref = buildWholesaleHref({ brand: brandSlug, warehouse: warehouseSlug, sort })

  const inquiryContext = `Hi VapeStockHub, I'm sourcing wholesale disposable vapes${brand ? ` from ${brand}` : ''}${warehouse ? ` in ${warehouse}` : ''}${searchQuery ? ` matching "${searchQuery}"` : ''}. Please confirm available quantity, MOQ and pricing.`
  const telegramHref = getTrackedContactHref({
    channel: 'telegram',
    sourcePageType: 'wholesale',
    sourcePageSlug: 'index',
    message: inquiryContext,
  })
  const whatsappHref = getTrackedContactHref({
    channel: 'whatsapp',
    sourcePageType: 'wholesale',
    sourcePageSlug: 'index',
    message: inquiryContext,
  })

  const filterContent = (
    <div>
      <h2 className="mb-4 text-lg font-bold">Filters</h2>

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
          buildHref={(slug) => buildWholesaleHref({ q: searchQuery, brand: brandSlug, warehouse: slug, sort })}
          emptyLabel="No warehouses listed."
        />

        <FacetList
          title="Brands"
          items={availableBrands}
          activeSlug={brandSlug}
          buildHref={(slug) => buildWholesaleHref({ q: searchQuery, brand: slug, warehouse: warehouseSlug, sort })}
          emptyLabel="No brands listed."
        />

        <div className="border-t border-border pt-5">
          <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted">Price &amp; Clearance</h3>
          <ul className="space-y-2 text-sm">
            <li>
              <Link href={CLEARANCE_PATH} className="font-semibold text-rose-300 hover:text-rose-200">
                Clearance Vapes
              </Link>
            </li>
            <li>
              <Link href={`${PRICE_BASE_PATH}/under-3`} className="text-foreground/85 hover:text-teal-DEFAULT">
                Under $3.00
              </Link>
            </li>
            <li>
              <Link href={`${PRICE_BASE_PATH}/3-to-5`} className="text-foreground/85 hover:text-teal-DEFAULT">
                $3.00 – $5.00
              </Link>
            </li>
            <li>
              <Link href={`${PRICE_BASE_PATH}/5-to-8`} className="text-foreground/85 hover:text-teal-DEFAULT">
                $5.00 – $8.00
              </Link>
            </li>
            <li>
              <Link href={`${PRICE_BASE_PATH}/over-8`} className="text-foreground/85 hover:text-teal-DEFAULT">
                Over $8.00
              </Link>
            </li>
          </ul>
          <div className="mt-4 pt-3 border-t border-border/70">
            <Link href={BRAND_BASE_PATH} className="text-xs font-medium text-teal-DEFAULT hover:text-teal-hover">
              All wholesale brands →
            </Link>
          </div>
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
            <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">Wholesale Disposable Vapes in Bulk</h1>
            <div className="flex items-center gap-2">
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
          <summary className="cursor-pointer px-4 py-3 text-sm font-semibold">Filters</summary>
          <div className="border-t border-border p-4">{filterContent}</div>
        </details>

        {/* Search Bar */}
        <div className="mb-6 rounded-2xl border border-border bg-surface p-4">
          <form action={WHOLESALE_BASE_PATH} method="get" className="flex flex-col gap-3 sm:flex-row sm:items-center">
            {brandSlug ? <input type="hidden" name="brand" value={brandSlug} /> : null}
            {warehouseSlug ? <input type="hidden" name="warehouse" value={warehouseSlug} /> : null}
            {sort && sort !== 'newest' ? <input type="hidden" name="sort" value={sort} /> : null}
            <div className="flex-1">
              <label htmlFor="wholesale-search" className="sr-only">
                Search wholesale disposable vapes
              </label>
              <input
                id="wholesale-search"
                name="q"
                defaultValue={searchQuery}
                placeholder="Search brand, model, flavor, or warehouse..."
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

        <LiveStockBoard
          items={filteredItems}
          telegramHref={telegramHref}
          whatsappHref={whatsappHref}
          showQuickFilters={!hasUrlFilters}
          defaultTab={defaultTab}
        />

        <section className="mt-14 border-t border-border pt-10">
          <h2 className="mb-6 text-xl font-bold">Wholesale Disposable Vapes FAQ</h2>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="rounded-xl border border-border bg-surface p-5">
              <h3 className="mb-1.5 text-base font-bold">What is the MOQ for bulk disposable vapes?</h3>
              <p className="text-xs leading-6 text-muted">
                MOQ varies by product and warehouse. Many wholesale lines start around 300–500 pcs, while deeper clearance discounts apply to larger volume orders.
              </p>
            </div>
            <div className="rounded-xl border border-border bg-surface p-5">
              <h3 className="mb-1.5 text-base font-bold">Where can I find cheap disposable vapes under $3?</h3>
              <p className="text-xs leading-6 text-muted">
                Open the <Link href={CLEARANCE_PATH} className="text-teal-DEFAULT hover:text-teal-hover">Clearance Disposable Vapes</Link> page or the <Link href={`${PRICE_BASE_PATH}/under-3`} className="text-teal-DEFAULT hover:text-teal-hover">Under $3 price range</Link>.
              </p>
            </div>
            <div className="rounded-xl border border-border bg-surface p-5">
              <h3 className="mb-1.5 text-base font-bold">How do I confirm live availability and shipping?</h3>
              <p className="text-xs leading-6 text-muted">
                Open any product page and message Telegram or WhatsApp with your target quantity, flavor split, and destination warehouse.
              </p>
            </div>
          </div>
        </section>
      </div>
    </main>
  )
}
