'use client'

import { useId, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { ArrowUpRight, Flame, LayoutGrid, Lock, MapPin, Table2 } from 'lucide-react'

import InventoryCard from '@/components/inventory/InventoryCard'
import {
  buildInventoryFacets,
  getInventoryImageSrc,
  isStudioPackshotImage,
  toSlug,
  type PublicInventoryRecord,
} from '@/lib/inventory'
import { hasPublicPrice, isAvailableStock, isSoldOut, isStockOnRequest } from '@/lib/inventory-lifecycle'
import { publicMoq } from '@/lib/inventory-public-fields'

type BoardTab = 'available' | 'on_request' | 'sold'
type ViewMode = 'cards' | 'sheet'
type QuickFilter = 'all' | 'under3' | 'direct' | `wh:${string}` | `brand:${string}`

type LiveStockBoardProps = {
  items: PublicInventoryRecord[]
  telegramHref: string
  whatsappHref: string
  showQuickFilters?: boolean
  maxItemsPerTab?: number
  viewAllHref?: string
  defaultTab?: BoardTab
}

export default function LiveStockBoard({
  items,
  telegramHref,
  whatsappHref,
  showQuickFilters = true,
  maxItemsPerTab,
  viewAllHref,
  defaultTab,
}: LiveStockBoardProps) {
  const availableAll = useMemo(() => items.filter(isAvailableStock), [items])
  const onRequestAll = useMemo(() => items.filter(isStockOnRequest), [items])
  const soldAll = useMemo(() => items.filter(isSoldOut), [items])

  const initialTab: BoardTab = defaultTab ?? (
    availableAll.length > 0
      ? 'available'
      : onRequestAll.length > 0
        ? 'on_request'
        : soldAll.length > 0
          ? 'sold'
          : 'available'
  )

  const boardId = useId()
  const tabRefs = useRef<Partial<Record<BoardTab, HTMLButtonElement | null>>>({})
  const [tab, setTab] = useState<BoardTab>(initialTab)
  const [viewMode, setViewMode] = useState<ViewMode>('cards')
  const [quickFilter, setQuickFilter] = useState<QuickFilter>('all')

  const visibleTabs = useMemo<BoardTab[]>(() => {
    const list: BoardTab[] = ['available']
    if (onRequestAll.length > 0) list.push('on_request')
    if (soldAll.length > 0) list.push('sold')
    return list
  }, [onRequestAll.length, soldAll.length])

  const handleTabKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const currentIndex = visibleTabs.indexOf(tab)
    if (currentIndex === -1) return
    let nextIndex: number | null = null
    if (event.key === 'ArrowRight') nextIndex = (currentIndex + 1) % visibleTabs.length
    else if (event.key === 'ArrowLeft') nextIndex = (currentIndex - 1 + visibleTabs.length) % visibleTabs.length
    else if (event.key === 'Home') nextIndex = 0
    else if (event.key === 'End') nextIndex = visibleTabs.length - 1
    if (nextIndex === null) return
    event.preventDefault()
    const nextTab = visibleTabs[nextIndex]
    setTab(nextTab)
    tabRefs.current[nextTab]?.focus()
  }

  // Build top warehouses & brands from live lots (detailed + on_request) first, falling back to all items only when no live lots exist
  const liveAll = useMemo(() => [...availableAll, ...onRequestAll], [availableAll, onRequestAll])
  const facetSource = liveAll.length > 0 ? liveAll : items
  const topWarehouses = useMemo(
    () => buildInventoryFacets(facetSource.map((item) => item.warehouse_location)).slice(0, 4),
    [facetSource]
  )

  const topBrands = useMemo(
    () => buildInventoryFacets(facetSource.map((item) => item.brand)).slice(0, 4),
    [facetSource]
  )

  const tabItems = useMemo(() => {
    const base = tab === 'available' ? availableAll : tab === 'on_request' ? onRequestAll : soldAll
    const filtered = base.filter((item) => {
      if (quickFilter === 'all') return true
      if (quickFilter === 'under3') return hasPublicPrice(item) && item.price! < 3
      if (quickFilter === 'direct') return !isSoldOut(item) && !isStockOnRequest(item) && !hasPublicPrice(item)
      if (quickFilter.startsWith('wh:')) return toSlug(item.warehouse_location) === quickFilter.slice(3)
      if (quickFilter.startsWith('brand:')) return toSlug(item.brand) === quickFilter.slice(6)
      return true
    })
    return maxItemsPerTab ? filtered.slice(0, maxItemsPerTab) : filtered
  }, [tab, availableAll, onRequestAll, soldAll, quickFilter, maxItemsPerTab])

  const handleQuickFilter = (next: QuickFilter) => {
    setQuickFilter(next)
    if (tab === 'sold' && next !== 'all') {
      if (availableAll.length > 0) {
        setTab('available')
      } else if (onRequestAll.length > 0) {
        setTab('on_request')
      }
    }
  }

  return (
    <div className="space-y-5">
      {/* Quick Filter Pills — Warehouse, Under $3, Direct Lots, Brands (No Market) */}
      {showQuickFilters && (
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => handleQuickFilter('all')}
            className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
              quickFilter === 'all'
                ? 'border-teal-DEFAULT bg-teal-DEFAULT/15 text-teal-DEFAULT'
                : 'border-border bg-surface text-foreground/80 hover:border-teal-DEFAULT/50 hover:text-foreground'
            }`}
          >
            All Lots
          </button>

          <button
            type="button"
            onClick={() => handleQuickFilter('under3')}
            className={`inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
              quickFilter === 'under3'
                ? 'border-rose-400 bg-rose-500/20 text-white'
                : 'border-rose-500/40 bg-rose-500/10 text-rose-200 hover:border-rose-400'
            }`}
          >
            <Flame className="size-3" aria-hidden="true" />
            Under $3 Clearance
          </button>

          <button
            type="button"
            onClick={() => handleQuickFilter('direct')}
            className={`inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
              quickFilter === 'direct'
                ? 'border-amber-400 bg-amber-400/20 text-white'
                : 'border-amber-400/40 bg-amber-400/10 text-amber-200 hover:border-amber-400'
            }`}
          >
            <Lock className="size-3" aria-hidden="true" />
            Direct Controlled Lots
          </button>

          {topWarehouses.map((wh) => {
            const key = `wh:${wh.slug}` as const
            return (
              <button
                key={key}
                type="button"
                onClick={() => handleQuickFilter(key)}
                className={`inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
                  quickFilter === key
                    ? 'border-teal-DEFAULT bg-teal-DEFAULT/15 text-teal-DEFAULT'
                    : 'border-border bg-surface text-muted hover:border-teal-DEFAULT/50 hover:text-foreground'
                }`}
              >
                <MapPin className="size-3" aria-hidden="true" />
                {wh.label}
              </button>
            )
          })}

          {topBrands.map((brand) => {
            const key = `brand:${brand.slug}` as const
            return (
              <button
                key={key}
                type="button"
                onClick={() => handleQuickFilter(key)}
                className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
                  quickFilter === key
                    ? 'border-teal-DEFAULT bg-teal-DEFAULT/15 text-teal-DEFAULT'
                    : 'border-border bg-surface text-muted hover:border-teal-DEFAULT/50 hover:text-foreground'
                }`}
              >
                {brand.label}
              </button>
            )
          })}
        </div>
      )}

      {/* Status Tabs + Cards / B2B Stock Sheet Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
        <div
          role="tablist"
          aria-label="Inventory status"
          onKeyDown={handleTabKeyDown}
          className="flex flex-wrap gap-2"
        >
          <button
            ref={(el) => { tabRefs.current.available = el }}
            id={`${boardId}-tab-available`}
            type="button"
            role="tab"
            aria-selected={tab === 'available'}
            aria-controls={`${boardId}-panel`}
            tabIndex={tab === 'available' ? 0 : -1}
            onClick={() => setTab('available')}
            className={`rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors sm:text-sm ${
              tab === 'available'
                ? 'border-teal-DEFAULT bg-teal-DEFAULT/15 text-teal-DEFAULT'
                : 'border-border bg-surface text-muted hover:text-foreground'
            }`}
          >
            Available Now <span className="tabular-nums opacity-80">({availableAll.length})</span>
          </button>

          {onRequestAll.length > 0 && (
            <button
              ref={(el) => { tabRefs.current.on_request = el }}
              id={`${boardId}-tab-on_request`}
              type="button"
              role="tab"
              aria-selected={tab === 'on_request'}
              aria-controls={`${boardId}-panel`}
              tabIndex={tab === 'on_request' ? 0 : -1}
              onClick={() => setTab('on_request')}
              className={`rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors sm:text-sm ${
                tab === 'on_request'
                  ? 'border-sky-400 bg-sky-400/15 text-sky-300'
                  : 'border-border bg-surface text-muted hover:text-foreground'
              }`}
            >
              On Request <span className="tabular-nums opacity-80">({onRequestAll.length})</span>
            </button>
          )}

          {soldAll.length > 0 && (
            <button
              ref={(el) => { tabRefs.current.sold = el }}
              id={`${boardId}-tab-sold`}
              type="button"
              role="tab"
              aria-selected={tab === 'sold'}
              aria-controls={`${boardId}-panel`}
              tabIndex={tab === 'sold' ? 0 : -1}
              onClick={() => setTab('sold')}
              className={`rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors sm:text-sm ${
                tab === 'sold'
                  ? 'border-white/25 bg-white/10 text-foreground'
                  : 'border-border bg-surface text-muted hover:text-foreground'
              }`}
            >
              Past Deals · Sold Out <span className="tabular-nums opacity-80">({soldAll.length})</span>
            </button>
          )}
        </div>

        <div className="flex items-center gap-3">
          <span className="hidden text-xs tabular-nums text-muted sm:inline">
            {tabItems.length} {tabItems.length === 1 ? 'lot' : 'lots'}
          </span>
          <div className="inline-flex rounded-lg border border-border bg-surface p-0.5">
            <button
              type="button"
              onClick={() => setViewMode('cards')}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                viewMode === 'cards' ? 'bg-teal-DEFAULT text-background' : 'text-muted hover:text-foreground'
              }`}
            >
              <LayoutGrid className="size-3.5" aria-hidden="true" />
              Cards
            </button>
            <button
              type="button"
              onClick={() => setViewMode('sheet')}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                viewMode === 'sheet' ? 'bg-teal-DEFAULT text-background' : 'text-muted hover:text-foreground'
              }`}
            >
              <Table2 className="size-3.5" aria-hidden="true" />
              Stock Sheet
            </button>
          </div>
        </div>
      </div>

      {/* Content Area */}
      <div
        id={`${boardId}-panel`}
        role="tabpanel"
        aria-labelledby={`${boardId}-tab-${tab}`}
      >
      {tabItems.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-surface/50 px-6 py-10 text-center">
          <p className="text-base font-semibold text-foreground">
            {quickFilter !== 'all'
              ? 'No lots match this quick filter right now.'
              : tab === 'available'
                ? 'Fresh clearance lots are being verified now.'
                : 'No listings in this tab yet.'}
          </p>
          <p className="mx-auto mt-2 max-w-lg text-sm text-muted">
            {quickFilter !== 'all'
              ? 'Reset filters to see all lots, or message our desk for incoming warehouse stock.'
              : 'Send your target brand, puff range, quantity, and warehouse preference to receive our live sheet first.'}
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
            {quickFilter !== 'all' && (
              <button
                type="button"
                onClick={() => setQuickFilter('all')}
                className="rounded-lg border border-border bg-background px-4 py-2.5 text-xs font-semibold text-foreground hover:border-teal-DEFAULT"
              >
                Reset Quick Filters
              </button>
            )}
            <a
              href={telegramHref}
              className="rounded-lg bg-teal-DEFAULT px-5 py-2.5 text-xs font-bold text-background transition-colors hover:bg-teal-hover"
            >
              Request Stock Sheet on Telegram
            </a>
            <a
              href={whatsappHref}
              className="rounded-lg border border-border bg-surface px-5 py-2.5 text-xs font-semibold text-foreground transition-colors hover:bg-background"
            >
              WhatsApp Desk
            </a>
            {tab === 'available' && soldAll.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setQuickFilter('all')
                  setTab('sold')
                }}
                className="rounded-lg border border-border bg-background px-4 py-2.5 text-xs font-semibold text-muted hover:text-foreground"
              >
                Browse Past Deals ({soldAll.length}) →
              </button>
            )}
          </div>
        </div>
      ) : viewMode === 'cards' ? (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {tabItems.map((item) => (
            <InventoryCard key={item.id} item={item} />
          ))}
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-border bg-surface">
          <table className="w-full min-w-[640px] border-collapse text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-border bg-[#0D131C] text-[11px] uppercase tracking-wider text-muted">
                <th className="px-3.5 py-3 font-semibold">Product / Specs</th>
                <th className="px-3 py-3 font-semibold">Stock</th>
                <th className="px-3 py-3 font-semibold">Price / Mode</th>
                <th className="px-3 py-3 font-semibold">Warehouse</th>
                <th className="px-3.5 py-3 text-right font-semibold">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/70">
              {tabItems.map((item) => {
                const sold = isSoldOut(item)
                const req = isStockOnRequest(item)
                const pubPrice = hasPublicPrice(item)
                const moq = publicMoq(item)
                const specs = [
                  item.puff && item.puff > 0 ? `${item.puff.toLocaleString('en-US')} puffs` : null,
                  item.nicotine || null,
                ]
                  .filter(Boolean)
                  .join(' · ')

                return (
                  <tr key={item.id} className="transition-colors hover:bg-teal-DEFAULT/[0.04]">
                    <td className="px-4 py-3">
                      <Link href={`/inventory/${item.slug}`} className="flex items-center gap-3 group">
                        {(() => {
                          const thumbSrc = getInventoryImageSrc(item.images)
                          const studioThumb = isStudioPackshotImage(thumbSrc)
                          return (
                            <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-lg border border-border bg-[#0B111A]">
                              <Image
                                unoptimized
                                src={thumbSrc}
                                alt={item.title}
                                fill
                                sizes="44px"
                                className={studioThumb ? 'object-cover' : 'object-contain p-1'}
                              />
                            </div>
                          )
                        })()}
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-foreground group-hover:text-teal-DEFAULT">
                            {item.title}
                          </p>
                          <p className="text-[11px] text-muted">
                            {item.brand}
                            {specs ? ` · ${specs}` : ''}
                          </p>
                        </div>
                      </Link>
                    </td>
                    <td className="px-4 py-3 tabular-nums">
                      {req ? (
                        <span className="font-medium text-sky-300">Confirm live</span>
                      ) : sold ? (
                        <span className="text-muted">Sold out</span>
                      ) : (
                        <div>
                          <span className="font-bold text-foreground">
                            {(item.quantity ?? 0).toLocaleString('en-US')} pcs
                          </span>
                          {moq && <p className="text-[11px] text-muted">MOQ {moq.toLocaleString('en-US')}</p>}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3 tabular-nums">
                      {sold ? (
                        <span className="rounded border border-white/15 bg-white/5 px-2 py-0.5 text-[11px] text-muted">
                          Cleared
                        </span>
                      ) : req ? (
                        <span className="rounded border border-sky-400/35 bg-sky-400/10 px-2 py-0.5 text-[11px] font-semibold text-sky-300">
                          On Request
                        </span>
                      ) : pubPrice ? (
                        <span className="text-base font-extrabold text-teal-DEFAULT">
                          ${item.price!.toFixed(2)}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded border border-amber-400/35 bg-amber-400/10 px-2 py-0.5 text-[11px] font-bold text-amber-200">
                          <Lock className="size-3" aria-hidden="true" />
                          Direct Inquiry
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 font-medium text-foreground/90">
                      {item.warehouse_location || 'On inquiry'}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Link
                        href={`/inventory/${item.slug}`}
                        className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${
                          sold
                            ? 'border border-border bg-background text-foreground hover:border-teal-DEFAULT'
                            : 'bg-teal-DEFAULT text-background hover:bg-teal-hover'
                        }`}
                      >
                        {sold ? 'Alternatives' : req ? 'Details' : 'Lock Stock'}
                        <ArrowUpRight className="size-3.5" aria-hidden="true" />
                      </Link>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
      </div>

      {viewAllHref && (
        <div className="flex justify-center pt-2">
          <Link
            href={viewAllHref}
            className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-surface px-5 py-2.5 text-xs font-semibold text-foreground transition-colors hover:border-teal-DEFAULT hover:text-teal-DEFAULT"
          >
            Open Full Live Clearance Board
            <ArrowUpRight className="size-4" aria-hidden="true" />
          </Link>
        </div>
      )}
    </div>
  )
}
