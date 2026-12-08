import { cache } from 'react'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import InventoryDetailView from '@/components/inventory/InventoryDetailView'
import { type InventoryRecord, toSlug } from '@/lib/inventory'
import { isAvailableStock, isStockOnRequest } from '@/lib/inventory-lifecycle'
import { buildInventoryJsonLd, buildInventoryMetadataDescription } from '@/lib/inventory-seo'
import { getPublicInventory } from '@/lib/public-inventory'
import { siteConfig } from '@/lib/site'

// 同一次请求共用查询结果；公开读取不跨请求缓存库存状态。
const getInventoryItem = cache(async (slug: string) => {
  return (await getPublicInventory()).find((item) => item.slug === slug) ?? null
})

function getSeoProductType(productType: string) {
  const normalizedType = productType.trim().toLowerCase()

  if (normalizedType === 'disposable vape') return 'Disposable Vape'
  if (normalizedType === 'pod kit') return 'Pod Kit'
  if (normalizedType === 'pod system') return 'Pod System'
  if (normalizedType === 'pod') return 'Pod'
  if (normalizedType === 'vape kit' || normalizedType === 'vape kits') return 'Vape Kit'
  if (normalizedType === 'e-liquid' || normalizedType === 'eliquid') return 'E-liquid'
  if (normalizedType === 'device') return 'Vape Device'
  if (normalizedType === 'accessory') return 'Vape Accessory'

  return 'Vape'
}

function buildInventoryMetadataTitle(item: InventoryRecord) {
  return `${item.title} Wholesale ${getSeoProductType(item.product_type)} Stock | VapeStockHub`
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const resolvedParams = await params
  const item = await getInventoryItem(resolvedParams.slug)

  if (!item) {
    return { title: 'Not Found | VapeStockHub' }
  }

  return {
    title: buildInventoryMetadataTitle(item),
    description: buildInventoryMetadataDescription(item),
    alternates: {
      canonical: `${siteConfig.url}/inventory/${resolvedParams.slug}`,
    },
  }
}

export default async function InventoryDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const item = await getInventoryItem(slug)
  if (!item) notFound()

  const brandSlug = toSlug(item.brand)
  const warehouseSlug = toSlug(item.warehouse_location)
  const productTypeKey = item.product_type.trim().toLowerCase()

  // Prioritize active alternatives: detailed available lots first (with on_request fallback),
  // then same brand -> same product type -> similar puff class -> same warehouse -> urgent clearance -> newest (no market dependency)
  const relatedItems = (await getPublicInventory())
    .filter((other) => (isAvailableStock(other) || isStockOnRequest(other)) && other.id !== item.id)
    .map((other) => {
      let score = isAvailableStock(other) ? 1000 : 0
      if (toSlug(other.brand) === brandSlug) score += 100
      if (other.product_type.trim().toLowerCase() === productTypeKey) score += 40
      if (item.puff && item.puff > 0 && other.puff && other.puff > 0) {
        const diff = Math.abs(item.puff - other.puff)
        if (diff <= Math.max(5000, item.puff * 0.25)) score += 25
      }
      if (warehouseSlug && toSlug(other.warehouse_location) === warehouseSlug) score += 20
      if (other.is_urgent_clearance) score += 15
      return { other, score }
    })
    .sort((left, right) => right.score - left.score || right.other.created_at.localeCompare(left.other.created_at))
    .slice(0, 3)
    .map(({ other }) => other)

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(buildInventoryJsonLd(item)).replace(/</g, '\\u003c'),
        }}
      />
      <InventoryDetailView item={item} relatedItems={relatedItems} />
    </>
  )
}
