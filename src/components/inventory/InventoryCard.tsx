import Image from 'next/image'
import Link from 'next/link'
import { ArrowUpRight, Lock, MapPin, Zap } from 'lucide-react'

import {
  buildInventoryImageAlt,
  getInventoryImageSrc,
  hasRealInventoryImage,
  isStudioPackshotImage,
  type InventoryRecord,
} from '@/lib/inventory'
import { hasPublicPrice, isSoldOut, isStockOnRequest, needsAvailabilityConfirmation } from '@/lib/inventory-lifecycle'
import { publicMoq } from '@/lib/inventory-public-fields'
import { getWholesalePath } from '@/lib/site'

export interface InventoryItem {
  id: string
  slug: string
  title: string
  brand: string
  market: string
  product_type: string
  flavor: string | null
  nicotine: string | null
  puff: number | null
  e_liquid?: string | null
  pricing_mode: 'exact_price' | 'inquiry_only'
  pricing_note: string | null
  price: number | null
  quantity: number | null
  stock_mode?: InventoryRecord['stock_mode']
  moq: number | null
  moq_public?: boolean
  warehouse_location: string
  images: string[] | null
  featured_markets?: string[] | null
  contact_visibility: 'public' | 'contact_required'
  is_urgent_clearance: boolean | null
  is_featured?: boolean | null
  status: InventoryRecord['status']
  last_verified_at?: string | null
  created_at?: string
}

function getFreshnessBadge(item: InventoryItem, soldOut: boolean, onRequest: boolean): string | null {
  if (soldOut) return null
  const dateSource = item.last_verified_at || item.created_at
  if (!dateSource) return onRequest ? 'New' : null
  const parsed = Date.parse(dateSource)
  if (Number.isNaN(parsed)) return null
  const diffDays = Math.floor((Date.now() - parsed) / 86_400_000)
  if (diffDays <= 0) return 'Today'
  if (diffDays === 1) return '1d ago'
  if (diffDays <= 7) return `${diffDays}d ago`
  return null
}

function buildSpecLine(item: InventoryItem) {
  return [
    item.puff && item.puff > 0 ? `${item.puff.toLocaleString('en-US')} Puffs` : null,
    item.nicotine || null,
    item.e_liquid || null,
  ]
    .filter(Boolean)
    .join(' · ')
}

function buildFlavorPreview(flavor: string | null) {
  if (!flavor) return ''
  const list = [...new Set(flavor.split(',').map((part) => part.trim()).filter(Boolean))]
  if (list.length === 0) return ''
  const shown = list.slice(0, 3).join(', ')
  return list.length > 3 ? `${shown} +${list.length - 3} more` : shown
}

export default function InventoryCard({ item, layout = 'grid' }: { item: InventoryItem; layout?: 'grid' | 'row' }) {
  const soldOut = isSoldOut(item)
  const onRequest = isStockOnRequest(item)
  const reconfirm = needsAvailabilityConfirmation({ ...item, last_verified_at: item.last_verified_at ?? null })
  const publicPrice = hasPublicPrice(item)
  const isDirectControlled = !soldOut && !onRequest && !publicPrice
  const moq = publicMoq(item)
  const imageSrc = getInventoryImageSrc(item.images)
  const hasRealImage = hasRealInventoryImage(item.images)
  const studioImage = hasRealImage && isStudioPackshotImage(imageSrc)
  const imageAlt = buildInventoryImageAlt({ title: item.title, brand: item.brand, productType: item.product_type, hasRealImage })
  const specLine = buildSpecLine(item)
  const flavorPreview = buildFlavorPreview(item.flavor)
  const freshness = getFreshnessBadge(item, soldOut, onRequest)
  const stockLabel = soldOut ? 'Sold out' : `${(item.quantity ?? 0).toLocaleString('en-US')} pcs`
  const detailHref = getWholesalePath(item.slug)

  const badge = soldOut ? (
    <span className="rounded-md border border-white/15 bg-background/95 px-2.5 py-1 text-[10px] font-bold tracking-wider uppercase text-muted">
      Sold out
    </span>
  ) : item.is_urgent_clearance ? (
    <span className="inline-flex items-center gap-1 rounded-md border border-rose-500/45 bg-rose-500/20 px-2.5 py-1 text-[10px] font-bold tracking-wider uppercase text-rose-200 backdrop-blur-sm">
      <Zap className="size-3" aria-hidden="true" />
      Clearance
    </span>
  ) : onRequest ? (
    <span className="rounded-md border border-sky-400/35 bg-background/95 px-2.5 py-1 text-[10px] font-bold tracking-wider uppercase text-sky-300">
      On Request
    </span>
  ) : reconfirm ? (
    <span className="rounded-md border border-amber-400/35 bg-background/95 px-2.5 py-1 text-[10px] font-bold tracking-wider uppercase text-amber-200">
      Recheck
    </span>
  ) : null

  if (layout === 'row') {
    const rowAccent = item.is_urgent_clearance && !soldOut
      ? 'border-l-rose-400/80 hover:border-rose-400/50'
      : isDirectControlled
        ? 'border-l-amber-400/80 hover:border-amber-400/60'
        : 'border-l-teal-DEFAULT/75 hover:border-teal-DEFAULT/60'

    return (
      <article
        data-card-layout="row"
        data-inventory-id={item.id}
        className={`group overflow-hidden rounded-2xl border border-border border-l-[3px] bg-surface transition-all hover:bg-surface/90 focus-within:ring-2 focus-within:ring-teal-DEFAULT motion-reduce:transition-none ${rowAccent}`}
      >
        <Link
          href={detailHref}
          className="grid h-full grid-cols-1 outline-none md:grid-cols-[220px_minmax(0,1fr)_225px]"
        >
          <div
            className={`relative flex items-center justify-center overflow-hidden border-b border-border bg-[#0B111A] md:min-h-[220px] md:border-b-0 md:border-r ${
              studioImage ? 'aspect-square md:aspect-auto' : 'min-h-[190px] p-4'
            }`}
          >
            <Image
              unoptimized
              src={imageSrc}
              alt={imageAlt}
              fill
              sizes="(max-width: 767px) 100vw, 220px"
              className={`${
                studioImage ? 'object-cover' : 'object-contain p-3'
              } transition-transform duration-200 group-hover:scale-[1.03] motion-reduce:transition-none motion-reduce:group-hover:scale-100`}
            />
            {freshness && (
              <span className="absolute right-2.5 top-2.5 rounded-md border border-white/10 bg-background/90 px-2 py-0.5 text-[10px] font-semibold text-foreground/85">
                {freshness}
              </span>
            )}
          </div>

          <div className="flex min-w-0 flex-col justify-center gap-2.5 px-5 py-5 sm:px-6">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-teal-DEFAULT">{item.brand}</span>
              {badge}
            </div>

            <h3 className="line-clamp-2 text-xl font-bold leading-snug tracking-tight text-foreground group-hover:text-teal-DEFAULT sm:text-[22px]">
              {item.title}
            </h3>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-foreground/85 tabular-nums">
              {!onRequest && (
                <span className="font-semibold">
                  {soldOut ? 'Sold out' : `${(item.quantity ?? 0).toLocaleString('en-US')} pcs`}
                </span>
              )}
              <span className="inline-flex items-center gap-1 text-muted">
                <MapPin className="size-3.5 shrink-0 text-teal-DEFAULT/80" aria-hidden="true" />
                <strong className="font-medium text-foreground">{item.warehouse_location || 'Warehouse on inquiry'}</strong>
              </span>
              {specLine && <span className="text-muted">{specLine}</span>}
            </div>

            {flavorPreview && (
              <p className="line-clamp-1 text-xs text-muted">
                {onRequest ? 'Ref. flavors: ' : 'Flavors: '}{flavorPreview}
              </p>
            )}
          </div>

          <div className="flex flex-row items-center justify-between gap-4 border-t border-border bg-[#080C11]/70 px-5 py-4 md:flex-col md:items-stretch md:justify-center md:border-l md:border-t-0 md:px-5 md:py-5">
            {onRequest ? (
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-muted">Availability</p>
                <p className="mt-1 text-base font-bold text-sky-300">On Request</p>
              </div>
            ) : publicPrice ? (
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-muted">
                  {soldOut ? 'Previous Price' : 'Unit Price'}
                </p>
                <p className={`mt-1 text-3xl font-extrabold leading-none tabular-nums ${soldOut ? 'text-muted' : 'text-teal-DEFAULT'}`}>
                  ${item.price!.toFixed(2)}
                </p>
                {moq && !soldOut && (
                  <p className="mt-1.5 text-[11px] tabular-nums text-muted">MOQ: {moq.toLocaleString('en-US')} pcs</p>
                )}
              </div>
            ) : (
              <div className="rounded-xl border border-amber-400/35 bg-amber-400/10 px-3 py-2.5">
                <p className="inline-flex items-center gap-1 text-[10px] font-extrabold tracking-wider uppercase text-amber-300">
                  <Lock className="size-3" aria-hidden="true" />
                  Inquiry Price
                </p>
                <p className="mt-1 text-lg font-extrabold tabular-nums text-foreground">
                  {stockLabel}
                </p>
                {moq && <p className="mt-0.5 text-[11px] tabular-nums text-foreground/75">MOQ: {moq.toLocaleString('en-US')} pcs</p>}
              </div>
            )}

            <span className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-teal-DEFAULT px-4 py-2.5 text-xs font-bold text-background transition-colors group-hover:bg-teal-hover">
              {soldOut ? 'Alternatives' : onRequest ? 'Inquire' : 'View'}
              <ArrowUpRight className="size-4" aria-hidden="true" />
            </span>
          </div>
        </Link>
      </article>
    )
  }

  return (
    <article
      data-card-layout="grid"
      data-inventory-id={item.id}
      className={`group relative flex h-full flex-col overflow-hidden rounded-2xl border bg-surface transition-all hover:-translate-y-0.5 focus-within:ring-2 focus-within:ring-teal-DEFAULT motion-reduce:transition-none motion-reduce:hover:translate-y-0 ${
        isDirectControlled
          ? 'border-amber-400/30 hover:border-amber-400/65'
          : soldOut
            ? 'border-border/80 opacity-85 hover:border-border hover:opacity-100'
            : 'border-border hover:border-teal-DEFAULT/60'
      }`}
    >
      <Link href={detailHref} className="flex h-full flex-col outline-none">
        <div className="relative aspect-square w-full overflow-hidden border-b border-border bg-[#0B111A]">
          <Image
            unoptimized
            src={imageSrc}
            alt={imageAlt}
            fill
            sizes="(max-width: 639px) 100vw, (max-width: 1279px) 50vw, 33vw"
            className={`${
              studioImage ? 'object-cover' : 'object-contain p-3'
            } transition-transform duration-200 group-hover:scale-[1.03] motion-reduce:transition-none motion-reduce:group-hover:scale-100`}
          />
          {badge && <div className="absolute left-3 top-3 flex flex-wrap items-start gap-1.5">{badge}</div>}
          {freshness && (
            <span className="absolute right-3 top-3 rounded-md border border-white/10 bg-background/90 px-2 py-0.5 text-[10px] font-semibold text-foreground/85">
              {freshness}
            </span>
          )}
          <div className="absolute bottom-2.5 left-3 right-3 flex min-w-0 items-center justify-between gap-2 rounded-lg border border-white/10 bg-background/90 px-2.5 py-1.5 text-[11px] text-foreground">
            <span className="flex min-w-0 items-center gap-1.5">
              <MapPin className="size-3.5 shrink-0 text-teal-DEFAULT/80" aria-hidden="true" />
              <span className="truncate font-medium">{item.warehouse_location || 'Warehouse on inquiry'}</span>
            </span>
            {item.puff && item.puff > 0 && (
              <span className="shrink-0 tabular-nums text-[10px] text-muted">{item.puff.toLocaleString('en-US')} puffs</span>
            )}
          </div>
        </div>

        <div className="flex flex-1 flex-col gap-2.5 p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2 text-[11px]">
            <span className="font-extrabold uppercase tracking-[0.12em] text-teal-DEFAULT">{item.brand}</span>
            {specLine && <span className="truncate text-muted">{specLine}</span>}
          </div>

          <h3 className="line-clamp-2 text-base font-bold leading-snug tracking-tight text-foreground group-hover:text-teal-DEFAULT sm:text-[17px]">
            {item.title}
          </h3>

          {flavorPreview && (
            <p className="line-clamp-1 text-xs text-muted">
              {onRequest ? 'Ref. flavors: ' : 'Flavors: '}{flavorPreview}
            </p>
          )}

          <div className="mt-auto flex items-end justify-between gap-3 border-t border-border pt-3.5">
            {onRequest ? (
              <>
                <div>
                  <p className="text-[10px] uppercase tracking-wider text-muted">Availability</p>
                  <p className="mt-0.5 text-sm font-bold text-sky-300">On Request</p>
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-teal-DEFAULT">
                  Inquire <ArrowUpRight className="size-3.5" aria-hidden="true" />
                </span>
              </>
            ) : soldOut ? (
              <>
                <div>
                  <p className="text-[10px] uppercase tracking-wider text-muted">Status</p>
                  <p className="mt-0.5 text-sm font-semibold text-muted">Sold out</p>
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-teal-DEFAULT">
                  Alternatives <ArrowUpRight className="size-3.5" aria-hidden="true" />
                </span>
              </>
            ) : publicPrice ? (
              <>
                <div className="min-w-0">
                  <p className="text-[10px] uppercase tracking-wider text-muted">Unit Price</p>
                  <p className="mt-0.5 text-2xl font-extrabold leading-none tabular-nums text-teal-DEFAULT">
                    ${item.price!.toFixed(2)}
                  </p>
                </div>
                <div className="shrink-0 text-right tabular-nums">
                  <p className="text-[10px] uppercase tracking-wider text-muted">Available</p>
                  <p className="mt-0.5 text-sm font-bold text-foreground">{stockLabel}</p>
                  {moq && <p className="mt-0.5 text-[10px] text-muted">MOQ: {moq.toLocaleString('en-US')}</p>}
                </div>
              </>
            ) : (
              <>
                <div className="rounded-lg border border-amber-400/35 bg-amber-400/10 px-2.5 py-1.5">
                  <p className="inline-flex items-center gap-1 text-[10px] font-extrabold tracking-wider uppercase text-amber-300">
                    <Lock className="size-3" aria-hidden="true" />
                    Inquiry Price
                  </p>
                </div>
                <div className="shrink-0 text-right tabular-nums">
                  <p className="text-[10px] uppercase tracking-wider text-muted">Available</p>
                  <p className="mt-0.5 text-base font-extrabold text-amber-200">{stockLabel}</p>
                </div>
              </>
            )}
          </div>
        </div>
      </Link>
    </article>
  )
}
