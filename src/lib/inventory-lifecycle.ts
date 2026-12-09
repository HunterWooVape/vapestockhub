import { format, isValid, parseISO } from 'date-fns'

import type { InventoryRecord } from '@/lib/inventory'
import { publicMoq } from '@/lib/inventory-public-fields'

export const PUBLIC_INVENTORY_STATUSES = ['active', 'sold'] as const

export function isSoldOut(item: Pick<InventoryRecord, 'status'>) {
  return item.status === 'sold'
}

export function isStockOnRequest(item: Pick<InventoryRecord, 'stock_mode' | 'status'>) {
  return item.stock_mode === 'on_request' && !isSoldOut(item)
}

export function isAvailableStock(item: Pick<InventoryRecord, 'stock_mode' | 'status'>) {
  return item.status === 'active' && !isStockOnRequest(item)
}

export function inventoryAvailabilityRank(item: Pick<InventoryRecord, 'status' | 'stock_mode'>) {
  return isSoldOut(item) ? 2 : isStockOnRequest(item) ? 1 : 0
}

export function hasPublicPrice(item: Pick<InventoryRecord, 'price' | 'contact_visibility' | 'pricing_mode' | 'stock_mode'>) {
  return item.stock_mode !== 'on_request' && item.contact_visibility === 'public' && item.pricing_mode === 'exact_price' && item.price !== null
}

export function formatVerifiedDate(value: string | null) {
  if (!value) return null
  const date = parseISO(value)
  return isValid(date) ? format(date, 'dd MMM yyyy') : null
}

export function needsAvailabilityConfirmation(item: Pick<InventoryRecord, 'status' | 'last_verified_at' | 'stock_mode'>, now = Date.now()) {
  if (!isAvailableStock(item)) return false
  const time = item.last_verified_at ? Date.parse(item.last_verified_at) : NaN
  return !Number.isFinite(time) || now - time > 7 * 24 * 60 * 60 * 1000
}

export function sortInventoryByAvailability<T extends Pick<InventoryRecord, 'status' | 'stock_mode' | 'created_at'>>(items: T[]) {
  return [...items].sort((left, right) => {
    const statusOrder = inventoryAvailabilityRank(left) - inventoryAvailabilityRank(right)
    return statusOrder || right.created_at.localeCompare(left.created_at)
  })
}

export function isClearanceLot(
  item: Pick<InventoryRecord, 'status' | 'stock_mode' | 'is_urgent_clearance' | 'price' | 'contact_visibility' | 'pricing_mode'>
) {
  if (!isAvailableStock(item) && !isStockOnRequest(item)) return false
  if (item.is_urgent_clearance) return true
  return hasPublicPrice(item) && item.price !== null && item.price < 3
}

export function getClearanceItems<
  T extends Pick<InventoryRecord, 'status' | 'stock_mode' | 'is_urgent_clearance' | 'price' | 'contact_visibility' | 'pricing_mode' | 'created_at'>,
>(items: T[]): T[] {
  return items
    .filter(isClearanceLot)
    .sort((left, right) => {
      const statusOrder = inventoryAvailabilityRank(left) - inventoryAvailabilityRank(right)
      if (statusOrder) return statusOrder
      const urgentDiff = Number(Boolean(right.is_urgent_clearance)) - Number(Boolean(left.is_urgent_clearance))
      if (urgentDiff) return urgentDiff
      return right.created_at.localeCompare(left.created_at)
    })
}

export function getSoldOutAlternativesHeading(
  relatedItems: Array<Pick<InventoryRecord, 'status' | 'stock_mode'>>
): { title: string; subtitle: string | null } {
  if (relatedItems.length > 0 && relatedItems.every(isStockOnRequest)) {
    return {
      title: 'Wholesale Alternatives — Availability on Request',
      subtitle: 'Live quantities, flavors, and pricing are confirmed on inquiry.',
    }
  }
  return {
    title: 'Available Wholesale Alternatives',
    subtitle: null,
  }
}

export function selectPriorityClearanceItems<
  T extends Pick<InventoryRecord, 'status' | 'stock_mode' | 'is_featured' | 'is_urgent_clearance' | 'created_at'>,
>(items: T[], limit = 5): T[] {
  const activeDetailed = items.filter(isAvailableStock)
  const activeOnRequest = items.filter(isStockOnRequest)
  const liveItems = [...activeDetailed, ...activeOnRequest]

  // Respect explicit admin pins (featured / urgent clearance) across both detailed and on_request live lots.
  // When nothing is pinned, prefer detailed active lots first, then fall back to on_request live lots.
  const pinnedPool = liveItems.filter((item) => Boolean(item.is_featured) || Boolean(item.is_urgent_clearance))
  const pool =
    pinnedPool.length > 0
      ? pinnedPool
      : activeDetailed.length > 0
        ? activeDetailed
        : activeOnRequest

  return [...pool]
    .sort((left, right) => {
      const urgentDiff = Number(Boolean(right.is_urgent_clearance)) - Number(Boolean(left.is_urgent_clearance))
      if (urgentDiff) return urgentDiff
      const featuredDiff = Number(Boolean(right.is_featured)) - Number(Boolean(left.is_featured))
      if (featuredDiff) return featuredDiff
      const modeDiff = inventoryAvailabilityRank(left) - inventoryAvailabilityRank(right)
      if (modeDiff) return modeDiff
      return right.created_at.localeCompare(left.created_at)
    })
    .slice(0, limit)
}

export function buildInventoryInquiry(item: Pick<InventoryRecord, 'title' | 'status' | 'moq' | 'warehouse_location' | 'moq_public' | 'stock_mode' | 'brand' | 'model_name'>) {
  if (isSoldOut(item)) {
    return `Hi VapeStockHub, I'm looking for restock or alternatives to ${item.title}${item.warehouse_location ? ` in ${item.warehouse_location}` : ''}. Please confirm current options, quantity, MOQ and pricing.`
  }
  if (isStockOnRequest(item)) {
    const product = [item.brand, item.model_name].filter(Boolean).join(' ') || item.title
    return `Hi VapeStockHub, please confirm available flavors, quantities, MOQ and pricing for ${product}.`
  }
  return `Hi VapeStockHub, I'm interested in ${item.title}. Please confirm current price, available quantity, MOQ${publicMoq(item) ? ` (${publicMoq(item)!.toLocaleString()} pcs)` : ''} and warehouse availability${item.warehouse_location ? ` in ${item.warehouse_location}` : ''}.`
}
