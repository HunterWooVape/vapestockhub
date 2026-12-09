import Link from 'next/link'
import { Archive, ArrowUp, ChevronDown, ChevronRight, Clock3, Lock, Package, SlidersHorizontal, Zap } from 'lucide-react'

import ContactButtons from '@/components/contact/ContactButtons'
import InventoryCard from '@/components/inventory/InventoryCard'
import InventoryDetailImage from '@/components/inventory/InventoryDetailImage'
import InventoryDetailNavigation from '@/components/inventory/InventoryDetailNavigation'
import InventoryStockBreakdown from '@/components/inventory/InventoryStockBreakdown'
import { buildInventoryImageAlt, getInventoryImageSrc, hasRealInventoryImage, toSlug, type InventoryRecord } from '@/lib/inventory'
import { buildInventoryBreakdown } from '@/lib/inventory-detail'
import {
  buildInventoryInquiry,
  formatVerifiedDate,
  getSoldOutAlternativesHeading,
  hasPublicPrice,
  isSoldOut,
  isStockOnRequest,
  needsAvailabilityConfirmation,
} from '@/lib/inventory-lifecycle'
import { publicMoq } from '@/lib/inventory-public-fields'
import { BRAND_BASE_PATH, getTrackedContactHref, WHOLESALE_BASE_PATH } from '@/lib/site'

type Fact = { label: string; value: string | number | null | undefined }
const presentFacts = (facts: Fact[]) => facts.filter((fact) => fact.value !== null && fact.value !== undefined && String(fact.value).trim() !== '')
const format = (value: number) => value.toLocaleString('en-US')

function FactRows({ facts }: { facts: Fact[] }) {
  return (
    <dl className="divide-y divide-border/70 px-5 text-xs sm:px-6">
      {facts.map((fact) => (
        <div key={fact.label} className="grid grid-cols-[.9fr_1.1fr] items-start gap-4 py-4">
          <dt className="text-muted">{fact.label}</dt>
          <dd className="min-w-0 break-words text-right font-medium">{fact.value}</dd>
        </div>
      ))}
    </dl>
  )
}

export default function InventoryDetailView({ item, relatedItems }: { item: InventoryRecord; relatedItems: InventoryRecord[] }) {
  const soldOut = isSoldOut(item)
  const onRequest = isStockOnRequest(item)
  const shownQuantity = onRequest ? null : item.quantity
  const reconfirm = needsAvailabilityConfirmation(item)
  const publicPrice = hasPublicPrice(item)
  const isDirectControlled = !soldOut && !onRequest && !publicPrice
  const verifiedDate = formatVerifiedDate(item.last_verified_at)
  const hasRealImage = hasRealInventoryImage(item.images)
  const breakdown = onRequest ? null : buildInventoryBreakdown(item)
  const flavorList = [...new Set((item.flavor ?? '').split(',').map((flavor) => flavor.trim()).filter(Boolean))]
  const brandSlug = toSlug(item.brand)
  const hasStockBreakdown = !onRequest && Boolean(breakdown || flavorList.length)
  const hasReferenceFlavors = onRequest && flavorList.length > 0
  const sourceText = item.entry_version === 1 ? null : item.description?.trim() ? item.description : null
  const pricingNote = publicPrice ? item.pricing_note?.trim() : null
  const stockText = item.entry_version === 1 ? item.stock_notes : breakdown ? breakdown.notes : sourceText
  const hasLotText = Boolean(stockText || pricingNote)
  const alternativesCopy = getSoldOutAlternativesHeading(relatedItems)
  const metadata = presentFacts([
    { label: 'Production date', value: item.production_date_text },
    { label: soldOut ? 'Original warehouse' : 'Warehouse', value: item.warehouse_location },
  ])
  const productFacts = presentFacts([
    { label: 'Brand', value: item.brand },
    { label: 'Product type', value: item.product_type },
    { label: 'Model', value: item.model_name },
    { label: 'Configurations', value: breakdown && breakdown.configurations.length > 1 ? breakdown.configurations.map((configuration) => configuration.label).join(' / ') : null },
  ])
  const technicalFacts = presentFacts([
    { label: 'Puff count', value: item.puff && item.puff > 0 ? `${format(item.puff)} puffs` : null },
    { label: 'Nicotine', value: item.nicotine },
    { label: 'E-liquid capacity', value: item.e_liquid },
    ...(item.product_parameters ?? []).map((pair) => ({ label: pair.name, value: pair.value })),
  ])
  const hasNotes = Boolean(hasLotText || metadata.length)
  const hasSpecifications = Boolean(productFacts.length || technicalFacts.length)
  const sections = [
    ...(soldOut && relatedItems.length > 0 ? [{ id: 'live-alternatives', label: 'Alternatives' }] : []),
    ...(hasStockBreakdown ? [{ id: 'stock-breakdown', label: 'Flavors & count' }] : []),
    ...(hasReferenceFlavors ? [{ id: 'reference-flavors', label: 'Flavors' }] : []),
    ...(hasNotes ? [{ id: 'stock-notes', label: 'Notes' }] : []),
    ...(hasSpecifications ? [{ id: 'product-specifications', label: 'Specifications' }] : []),
  ]
  const summaryFacts = presentFacts([
    { label: soldOut ? 'Original warehouse' : 'Warehouse', value: item.warehouse_location },
    { label: soldOut ? 'Previous MOQ' : 'MOQ', value: publicMoq(item) ? `${format(publicMoq(item)!)} pcs` : null },
  ])
  const inquiryMessage = buildInventoryInquiry(item)
  const telegramHref = getTrackedContactHref({
    channel: 'telegram',
    sourcePageType: 'wholesale',
    sourcePageSlug: item.slug,
    itemSlug: item.slug,
    message: inquiryMessage,
  })
  const whatsappHref = getTrackedContactHref({
    channel: 'whatsapp',
    sourcePageType: 'wholesale',
    sourcePageSlug: item.slug,
    itemSlug: item.slug,
    message: inquiryMessage,
  })

  const wholesaleFaqs = [
    {
      question: soldOut ? 'Can I request this product or a similar wholesale offer?' : 'How do I confirm live availability?',
      answer: soldOut
        ? 'This item is sold out. Send your required quantity, target price, and warehouse preference to check restock or wholesale alternatives.'
        : 'Message Telegram or WhatsApp with your target quantity and flavor split to confirm remaining units and warehouse dispatch.',
    },
    {
      question: soldOut ? 'Does the previous price apply to new batches?' : 'How do I request bulk wholesale pricing?',
      answer: soldOut
        ? 'Previous pricing applied only to the sold-out batch. Request a live quote for incoming stock or comparable wholesale options.'
        : 'Send your target quantity and destination warehouse via Telegram or WhatsApp for volume pricing.',
    },
    {
      question: 'Can I choose specific flavors?',
      answer: 'Include your preferred flavors and quantities on inquiry. Live flavor availability is confirmed per order.',
    },
  ]

  return (
    <>
      <main id="wholesale-detail" className="mx-auto w-full max-w-[1160px] px-4 pb-24 pt-7 sm:px-6 sm:pt-9 md:pb-14 lg:px-8">
        <nav aria-label="Breadcrumb" className="mb-6 flex flex-wrap items-center gap-2 text-[11px] text-muted">
          <Link href="/" className="hover:text-teal-DEFAULT">Home</Link><ChevronRight className="size-3.5" aria-hidden="true" />
          <Link href={WHOLESALE_BASE_PATH} className="hover:text-teal-DEFAULT">Wholesale</Link><ChevronRight className="size-3.5" aria-hidden="true" />
          <Link href={`${BRAND_BASE_PATH}/${brandSlug}`} className="text-foreground hover:text-teal-DEFAULT">{item.brand}</Link>
        </nav>

        {/* Sold-Out Interception Top Banner */}
        {soldOut && (
          <div className="mb-6 flex flex-col justify-between gap-4 rounded-2xl border border-rose-500/35 bg-[linear-gradient(135deg,rgba(244,63,94,0.12),rgba(17,24,39,0.95))] p-5 sm:flex-row sm:items-center sm:px-6">
            <div className="flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-1 rounded-md border border-white/15 bg-background/80 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-muted">
                <Archive className="size-3" aria-hidden="true" />
                Sold Out
              </span>
              {shownQuantity !== null && shownQuantity > 0 && (
                <span className="text-xs font-semibold tabular-nums text-rose-200">
                  {format(shownQuantity)} pcs sold
                </span>
              )}
            </div>
            <div className="flex shrink-0 flex-wrap gap-2.5">
              {relatedItems.length > 0 && (
                <a
                  href="#live-alternatives"
                  className="rounded-lg bg-teal-DEFAULT px-4 py-2 text-xs font-bold text-background transition-colors hover:bg-teal-hover"
                >
                  See Alternatives ↓
                </a>
              )}
              <a
                href={telegramHref}
                className="rounded-lg border border-teal-DEFAULT/40 bg-teal-DEFAULT/10 px-4 py-2 text-xs font-semibold text-teal-DEFAULT transition-colors hover:bg-teal-DEFAULT/20"
              >
                Request Similar Wholesale
              </a>
            </div>
          </div>
        )}

        <section id="overview" aria-labelledby="product-title" className="grid scroll-mt-36 overflow-hidden rounded-2xl border border-border bg-surface/40 md:grid-cols-[minmax(0,.92fr)_minmax(0,1.08fr)] md:grid-rows-[auto_1fr]">
          <div className="min-w-0 border-b border-border px-5 py-6 sm:px-8 sm:py-8 md:col-start-2 md:row-start-1 md:border-b-0 md:pb-0">
            <div className="flex flex-wrap items-center justify-between gap-3">
              {item.brand && <span className="text-[11px] font-extrabold uppercase tracking-[.18em] text-teal-DEFAULT">{item.brand}</span>}
              <div className="flex flex-wrap gap-2">
                <span className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider ${soldOut ? 'border-muted/25 bg-background/60 text-muted' : onRequest ? 'border-sky-400/35 bg-sky-400/10 text-sky-300' : reconfirm ? 'border-amber-400/25 bg-amber-400/10 text-amber-200' : 'border-teal-DEFAULT/30 bg-teal-DEFAULT/10 text-teal-DEFAULT'}`}>
                  {soldOut && <Archive className="size-3.5" aria-hidden="true" />}
                  {soldOut ? 'Sold out' : onRequest ? 'On Request' : reconfirm ? 'Recheck' : 'Available'}
                </span>
                {!soldOut && item.is_urgent_clearance && (
                  <span className="inline-flex items-center gap-1 rounded-md border border-rose-500/40 bg-rose-500/15 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-rose-200">
                    <Zap className="size-3" aria-hidden="true" />
                    Clearance
                  </span>
                )}
              </div>
            </div>
            <h1 id="product-title" className="mt-4 break-words text-[28px] font-extrabold leading-[1.12] tracking-[-.03em] sm:text-[36px]">{item.title}</h1>
            {item.product_type && <p className="mt-2.5 text-sm text-muted">{item.product_type}</p>}
          </div>

          <InventoryDetailImage
            src={getInventoryImageSrc(item.images)}
            alt={buildInventoryImageAlt({ title: item.title, brand: item.brand, productType: item.product_type, hasRealImage })}
            caption={item.title}
            hasRealImage={hasRealImage}
          />

          <div className="flex min-w-0 flex-col px-5 py-6 sm:px-8 sm:py-8 md:col-start-2 md:row-start-2 md:pt-6">
            {(shownQuantity !== null || publicPrice) && (
              <div className={`grid gap-4 border-y border-border py-5 ${publicPrice ? 'grid-cols-[1.15fr_1fr]' : 'grid-cols-1'}`}>
                {shownQuantity !== null && (
                  <div className="min-w-0">
                    <p className="text-[10px] uppercase tracking-wider text-muted">{soldOut ? 'Original quantity' : 'Available'}</p>
                    <p className={`mt-2 break-words text-[27px] font-extrabold leading-none tracking-tight tabular-nums sm:text-[32px] ${isDirectControlled ? 'text-amber-200' : 'text-foreground'}`}>
                      {format(shownQuantity)} <span className="text-xs font-normal tracking-normal text-muted">{breakdown?.unit ?? 'pcs'}</span>
                    </p>
                  </div>
                )}
                {publicPrice && (
                  <div className="min-w-0 border-l border-border pl-5" data-public-price>
                    <p className="text-[10px] uppercase tracking-wider text-muted">{soldOut ? 'Previous unit price' : 'Unit price'}</p>
                    <p className={`mt-2 break-words text-[27px] font-extrabold leading-none tracking-tight tabular-nums sm:text-[32px] ${soldOut ? 'text-muted' : 'text-teal-DEFAULT'}`}>
                      ${item.price!.toFixed(2)}
                    </p>
                  </div>
                )}
              </div>
            )}

            {isDirectControlled && (
              <div className="mt-4 inline-flex items-center gap-2 rounded-xl border border-amber-400/35 bg-amber-400/10 px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-amber-300">
                <Lock className="size-3.5 shrink-0" aria-hidden="true" />
                Inquiry Price · Volume Tiers via Telegram / WhatsApp
              </div>
            )}

            {summaryFacts.length > 0 && (
              <dl className="mt-5 grid grid-cols-2 gap-x-5 gap-y-5 text-sm">
                {summaryFacts.map((fact) => (
                  <div key={fact.label} className="min-w-0">
                    <dt className="text-[10px] uppercase tracking-wider text-muted">{fact.label}</dt>
                    <dd className="mt-1.5 break-words font-semibold">{fact.value}</dd>
                  </div>
                ))}
              </dl>
            )}

            <div className="mt-6">
              <ContactButtons
                compact
                sourcePageType="wholesale"
                sourcePageSlug={item.slug}
                itemSlug={item.slug}
                primaryLabel={soldOut ? 'Request Similar Wholesale' : onRequest ? 'Confirm Availability on Telegram' : 'Inquire on Telegram'}
                message={inquiryMessage}
              />
            </div>

            {verifiedDate && (
              <p className="mt-4 flex flex-wrap items-center gap-x-2 gap-y-1 text-[10px] text-muted">
                <Clock3 className="size-3.5 shrink-0" aria-hidden="true" />
                <span>{soldOut ? 'Last verified' : 'Verified'}</span>
                <span className="ml-auto tabular-nums">{verifiedDate}</span>
              </p>
            )}
          </div>
        </section>

        {/* Elevated Above-the-Fold Alternatives Panel on Sold-Out Pages */}
        {soldOut && relatedItems.length > 0 && (
          <section
            id="live-alternatives"
            aria-labelledby="alternatives-heading"
            className="mt-8 scroll-mt-32 rounded-2xl border border-teal-DEFAULT/40 bg-[linear-gradient(180deg,rgba(34,199,169,0.09),rgba(17,24,39,0.55))] p-5 sm:p-7"
          >
            <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 id="alternatives-heading" className="text-xl font-extrabold tracking-tight sm:text-2xl">
                  {alternativesCopy.title}
                </h2>
                {alternativesCopy.subtitle && (
                  <p className="mt-1 text-xs text-muted">{alternativesCopy.subtitle}</p>
                )}
              </div>
              <Link href={WHOLESALE_BASE_PATH} className="text-xs font-semibold text-teal-DEFAULT hover:text-teal-hover">
                All wholesale →
              </Link>
            </div>
            <div className="grid gap-5 md:grid-cols-3">
              {relatedItems.map((relatedItem) => (
                <InventoryCard key={relatedItem.id} item={relatedItem} />
              ))}
            </div>
          </section>
        )}

        <InventoryDetailNavigation sections={sections} />

        {hasStockBreakdown && (
          <section id="stock-breakdown" aria-labelledby="stock-heading" className="scroll-mt-36 pt-10">
            <h2 id="stock-heading" className="mb-6 text-2xl font-semibold tracking-[-.035em] sm:text-[27px]">Flavors &amp; count</h2>
            {breakdown ? (
              <InventoryStockBreakdown breakdown={breakdown} soldOut={soldOut} />
            ) : (
              <ul className="flex flex-wrap gap-2 rounded-xl border border-border bg-surface/30 p-5 sm:p-6">
                {flavorList.map((flavor) => (
                  <li key={flavor} className="max-w-full break-words rounded-md border border-border bg-background px-3 py-2 text-xs font-medium">
                    {flavor}
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}

        {hasReferenceFlavors && (
          <section id="reference-flavors" aria-labelledby="reference-flavors-heading" className="scroll-mt-36 pt-10">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
              <h2 id="reference-flavors-heading" className="text-2xl font-semibold tracking-[-.035em] sm:text-[27px]">Reference flavors</h2>
              <span className="rounded-md border border-sky-400/30 bg-sky-400/10 px-2.5 py-1 text-[11px] font-semibold text-sky-300">
                {flavorList.length} flavors
              </span>
            </div>
            <ul className="flex flex-wrap gap-2 rounded-xl border border-border bg-surface/30 p-5 sm:p-6">
              {flavorList.map((flavor) => (
                <li key={flavor} className="max-w-full break-words rounded-md border border-border bg-background px-3 py-2 text-xs font-medium text-foreground/90">
                  {flavor}
                </li>
              ))}
            </ul>
          </section>
        )}

        {hasNotes && (
          <section id="stock-notes" aria-labelledby="notes-heading" className="scroll-mt-36 pt-12">
            <h2 id="notes-heading" className="mb-5 text-2xl font-semibold tracking-[-.035em] sm:text-[27px]">Notes</h2>
            {(hasLotText || metadata.length > 0) && (
              <div className={`overflow-hidden rounded-xl border border-border bg-surface/35 ${hasLotText && metadata.length ? 'grid md:grid-cols-[1.15fr_1fr]' : ''}`}>
                {hasLotText && (
                  <div className={`min-w-0 p-5 sm:p-7 ${metadata.length ? 'border-b border-border md:border-b-0 md:border-r' : ''}`}>
                    {stockText && <p className="whitespace-pre-wrap break-words text-sm leading-7 text-muted">{stockText}</p>}
                    {pricingNote && (
                      <div className="mt-5">
                        <h4 className="text-xs font-medium">{soldOut ? 'Previous pricing note' : 'Pricing note'}</h4>
                        <p className="mt-2 whitespace-pre-wrap break-words text-xs leading-6 text-muted">{pricingNote}</p>
                      </div>
                    )}
                  </div>
                )}
                {metadata.length > 0 && (
                  <dl className="grid min-w-0 grid-cols-2 gap-x-5 gap-y-6 p-5 text-xs sm:p-7">
                    {metadata.map((fact) => (
                      <div key={fact.label} className="min-w-0">
                        <dt className="text-[10px] uppercase tracking-wider text-muted">{fact.label}</dt>
                        <dd className="mt-2 break-words font-medium">{fact.value}</dd>
                      </div>
                    ))}
                  </dl>
                )}
              </div>
            )}
          </section>
        )}

        {hasSpecifications && (
          <section id="product-specifications" aria-labelledby="specs-heading" className="scroll-mt-36 pt-12">
            <h2 id="specs-heading" className="mb-6 text-2xl font-semibold tracking-[-.035em] sm:text-[27px]">Specifications</h2>
            <div className={`grid gap-4 ${productFacts.length && technicalFacts.length ? 'md:grid-cols-2' : ''}`}>
              {productFacts.length > 0 && (
                <div className="min-w-0 overflow-hidden rounded-xl border border-border bg-surface/35">
                  <h3 className="flex items-center gap-2 border-b border-border px-5 py-4 text-xs font-semibold sm:px-6">
                    <Package className="size-3.5" aria-hidden="true" />Product
                  </h3>
                  <FactRows facts={productFacts} />
                </div>
              )}
              {technicalFacts.length > 0 && (
                <div className="min-w-0 overflow-hidden rounded-xl border border-border bg-surface/35">
                  <h3 className="flex items-center gap-2 border-b border-border px-5 py-4 text-xs font-semibold sm:px-6">
                    <SlidersHorizontal className="size-3.5" aria-hidden="true" />Specifications
                  </h3>
                  <FactRows facts={technicalFacts} />
                </div>
              )}
            </div>
          </section>
        )}

        <section aria-labelledby="faq-heading" className="mt-12 border-t border-border pt-10">
          <div className="grid gap-6 lg:grid-cols-[.7fr_1.3fr] lg:gap-12">
            <h2 id="faq-heading" className="text-xl font-semibold tracking-tight">Wholesale FAQ</h2>
            <div className="divide-y divide-border border-y border-border">
              {wholesaleFaqs.map((faq, index) => (
                <details key={faq.question} className="group" open={index === 0}>
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-5 py-5 text-sm font-medium outline-none focus-visible:ring-2 focus-visible:ring-teal-DEFAULT">
                    {faq.question}
                    <ChevronDown className="size-3.5 shrink-0 text-muted transition-transform group-open:rotate-180 motion-reduce:transition-none" aria-hidden="true" />
                  </summary>
                  <p className="pb-5 text-xs leading-6 text-muted">{faq.answer}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {!soldOut && relatedItems.length > 0 && (
          <section aria-labelledby="related-heading" className="mt-12 border-t border-border pt-10">
            <div className="mb-6 flex items-end justify-between gap-4">
              <h2 id="related-heading" className="text-xl font-semibold tracking-tight">More wholesale vapes</h2>
              <Link href={WHOLESALE_BASE_PATH} className="text-xs font-medium text-teal-DEFAULT hover:text-teal-hover">
                View all →
              </Link>
            </div>
            <div className="grid gap-6 md:grid-cols-3">
              {relatedItems.map((relatedItem) => (
                <InventoryCard key={relatedItem.id} item={relatedItem} />
              ))}
            </div>
          </section>
        )}

        <div className="mt-10 flex justify-end border-t border-border pt-6">
          <a href="#overview" className="inline-flex items-center gap-1.5 text-xs text-muted outline-none hover:text-teal-DEFAULT focus-visible:ring-2 focus-visible:ring-teal-DEFAULT">
            Back to top<ArrowUp className="size-3.5" aria-hidden="true" />
          </a>
        </div>
      </main>

      {/* Sticky Mobile Inquiry Bar */}
      <div className="fixed inset-x-0 bottom-0 z-40 flex items-center justify-between gap-3 border-t border-border bg-background/95 px-4 py-2.5 backdrop-blur-md md:hidden">
        <div className="min-w-0">
          <p className="text-[10px] font-bold uppercase tracking-wider text-teal-DEFAULT">
            {soldOut ? 'Sold Out' : onRequest ? 'On Request' : isDirectControlled ? 'Inquiry Price' : 'Unit Price'}
          </p>
          <p className="truncate text-sm font-extrabold tabular-nums text-foreground">
            {publicPrice && !soldOut
              ? `$${item.price!.toFixed(2)} / pc`
              : soldOut
                ? 'See alternatives'
                : shownQuantity !== null
                  ? `${format(shownQuantity)} pcs`
                  : item.brand}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <a
            href={telegramHref}
            className="rounded-lg bg-teal-DEFAULT px-3.5 py-2 text-xs font-bold text-background hover:bg-teal-hover"
          >
            Telegram
          </a>
          <a
            href={whatsappHref}
            className="rounded-lg border border-border bg-surface px-3.5 py-2 text-xs font-semibold text-foreground hover:bg-background"
          >
            WhatsApp
          </a>
        </div>
      </div>
    </>
  )
}
