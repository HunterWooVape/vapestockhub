import { inventoryStatusOptions } from './admin-inventory'
import type { InventoryRecord } from './inventory'
import { generateChannelBroadcasts, type IntakeDraftDbPayload } from './inventory-intake'
import { publicMoq } from './inventory-public-fields'

export const ADMIN_PRIMARY_TABS = ['draft', 'active', 'sold', 'all'] as const
export const ADMIN_STATUS_FILTERS = [...ADMIN_PRIMARY_TABS, 'reserved', 'expired'] as const
export type AdminStatusFilter = (typeof ADMIN_STATUS_FILTERS)[number]

export type AdminInventoryCounts = {
  draft: number
  active: number
  sold: number
  reserved: number
  expired: number
  all: number
}

export type LeadSummaryRow = {
  id: string
  source_page_type: string
  source_page_slug: string
  source_channel: string
  item_slug: string | null
  lead_status: string
  created_at: string | null
}

const ADMIN_TAB_LABELS: Record<AdminStatusFilter, string> = {
  draft: '待发布草稿',
  active: '在售',
  sold: '已售罄',
  all: '全部',
  reserved: '已锁货',
  expired: '已过期',
}

const BLOCKING_ISSUE_SHORT_LABELS: Record<string, string> = {
  'title-required': '缺标题',
  'brand-required': '缺品牌',
  'product-type-required': '缺产品类型',
  'pricing-mode-required': '缺报价模式',
  'price-invalid': '需填有效单价',
  'model-required': '需填型号',
  'quantity-invalid': '数量须 > 0',
  'slug-invalid': 'Slug 格式无效',
  'image-required': '缺真实主图',
  'placeholder-image': '需替换占位图',
}

export function getSingleQueryParam(value?: string | string[]) {
  return Array.isArray(value) ? value[0] : value
}

export function normalizeAdminSearchQuery(value?: string | string[]) {
  return (
    getSingleQueryParam(value)
      ?.replace(/[,%()*\\]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 80) ?? ''
  )
}

export function getUniqueSortedStrings(values: Array<string | null | undefined>) {
  return Array.from(new Set(values.map((value) => value?.trim()).filter(Boolean) as string[])).sort(
    (left, right) => left.localeCompare(right)
  )
}

export function getAdminPageNumber(value?: string | string[]) {
  const parsed = Number.parseInt(getSingleQueryParam(value) ?? '1', 10)
  return Number.isFinite(parsed) && parsed >= 1 ? parsed : 1
}

export function parseAdminStatusFilter(value?: string | string[]): AdminStatusFilter {
  const raw = getSingleQueryParam(value)?.trim() ?? 'draft'
  return ADMIN_STATUS_FILTERS.includes(raw as AdminStatusFilter)
    ? (raw as AdminStatusFilter)
    : 'draft'
}

export function buildAdminPageRedirect(params: Record<string, string | null | undefined>) {
  const searchParams = new URLSearchParams()
  Object.entries(params).forEach(([key, value]) => {
    if (value) searchParams.set(key, value)
  })
  const queryString = searchParams.toString()
  return queryString ? `/admin?${queryString}` : '/admin'
}

export function buildAdminFilterHref(
  inventoryStatus: AdminStatusFilter,
  page?: number,
  q?: string
) {
  return buildAdminPageRedirect({
    inventory_status: inventoryStatus === 'draft' ? null : inventoryStatus,
    page: page && page > 1 ? String(page) : null,
    q: q || null,
  })
}

export function countInventoryByStatus(
  rows: Array<{ status?: string | null }>
): AdminInventoryCounts {
  const counts: AdminInventoryCounts = {
    draft: 0,
    active: 0,
    sold: 0,
    reserved: 0,
    expired: 0,
    all: rows.length,
  }

  for (const row of rows) {
    const status = row.status
    if (status && inventoryStatusOptions.includes(status as (typeof inventoryStatusOptions)[number])) {
      counts[status as keyof Omit<AdminInventoryCounts, 'all'>] += 1
    }
  }

  return counts
}

export function formatAdminTabLabel(tab: AdminStatusFilter, counts: AdminInventoryCounts) {
  return `${ADMIN_TAB_LABELS[tab]} (${counts[tab]})`
}

export function formatBlockingIssueShort(code: string) {
  return BLOCKING_ISSUE_SHORT_LABELS[code] ?? code
}

export type LotPriceSummary = {
  tone: 'public' | 'inquiry' | 'on_request'
  anchorLabel: string
  qtyLabel: string | null
}

export function getLotPriceSummary(
  item: Pick<
    InventoryRecord,
    'stock_mode' | 'contact_visibility' | 'pricing_mode' | 'price' | 'quantity'
  >
): LotPriceSummary {
  if (item.stock_mode === 'on_request') {
    return {
      tone: 'on_request',
      anchorLabel: 'On Request',
      qtyLabel: null,
    }
  }

  const qtyLabel = `${(item.quantity ?? 0).toLocaleString('en-US')} pcs`
  const isPublicPrice =
    item.contact_visibility === 'public' &&
    item.pricing_mode === 'exact_price' &&
    item.price !== null &&
    item.price > 0

  if (isPublicPrice) {
    return {
      tone: 'public',
      anchorLabel: `$${item.price!.toFixed(2)}`,
      qtyLabel,
    }
  }

  return {
    tone: 'inquiry',
    anchorLabel: 'Inquiry',
    qtyLabel,
  }
}

/**
 * Adapts a stored InventoryRecord to IntakeDraftDbPayload and delegates copy generation
 * to generateChannelBroadcasts so privacy masking and /wholesale/[slug] URL rules stay single-sourced.
 */
export function buildChannelBroadcastsForRecord(item: InventoryRecord, siteUrl: string) {
  const stockMode = item.stock_mode === 'on_request' ? 'on_request' : 'detailed'
  const isOnRequest = stockMode === 'on_request'
  const hasNumericPrice = !isOnRequest && item.price !== null && item.price > 0
  const price = hasNumericPrice ? item.price : null
  const pricingMode =
    !isOnRequest && item.pricing_mode === 'exact_price' && price !== null
      ? 'exact_price'
      : 'inquiry_only'
  const contactVisibility =
    !isOnRequest &&
    item.contact_visibility === 'public' &&
    pricingMode === 'exact_price' &&
    price !== null
      ? 'public'
      : 'contact_required'
  const moq = publicMoq(item)
  const moqPublic = moq !== null

  const payload: IntakeDraftDbPayload = {
    title: item.title,
    slug: item.slug,
    brand: item.brand,
    product_type: item.product_type,
    model_name: item.model_name ?? null,
    product_highlight: item.product_highlight ?? null,
    price,
    quantity: isOnRequest ? null : (item.quantity ?? 0),
    stock_mode: stockMode,
    moq,
    moq_public: moqPublic,
    pricing_mode: pricingMode,
    pricing_note: item.pricing_note ?? null,
    contact_visibility: contactVisibility,
    stock_rows: Array.isArray(item.stock_rows) ? item.stock_rows : [],
    stock_notes: item.stock_notes ?? null,
    product_parameters: Array.isArray(item.product_parameters) ? item.product_parameters : [],
    entry_version: 1,
    description: null,
    flavor: item.flavor ?? null,
    nicotine: item.nicotine ?? null,
    puff: item.puff ?? null,
    e_liquid: item.e_liquid ?? null,
    warehouse_location: item.warehouse_location ?? '',
    market: item.market ?? '',
    featured_markets: Array.isArray(item.featured_markets) ? item.featured_markets : [],
    market_access_note: item.market_access_note ?? null,
    production_date_text: item.production_date_text ?? null,
    images: Array.isArray(item.images) ? item.images : [],
    status: 'draft',
    last_verified_at: item.last_verified_at ?? null,
    is_featured: Boolean(item.is_featured),
    is_urgent_clearance: Boolean(item.is_urgent_clearance),
  }

  return generateChannelBroadcasts(payload, item.slug, siteUrl)
}

export function formatLeadChannelLabel(channel: string) {
  const normalized = channel.trim().toLowerCase()
  if (normalized === 'telegram') return 'TG'
  if (normalized === 'whatsapp') return 'WA'
  return channel.toUpperCase() || '—'
}

const LEAD_TIME_FORMATTER = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Shanghai',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
})

export function formatLeadTime(isoString: string | null) {
  if (!isoString) return '—'
  const date = new Date(isoString)
  if (Number.isNaN(date.getTime())) return '—'
  const parts = LEAD_TIME_FORMATTER.formatToParts(date)
  const map = new Map(parts.map((part) => [part.type, part.value]))
  return `${map.get('month')}-${map.get('day')} ${map.get('hour')}:${map.get('minute')}`
}

export function countRecentLeads(
  rows: Array<{ created_at: string | null }>,
  days = 7,
  nowMs = Date.now()
) {
  const cutoffMs = nowMs - days * 24 * 60 * 60 * 1000
  return rows.reduce((total, row) => {
    if (!row.created_at) return total
    const parsed = Date.parse(row.created_at)
    return !Number.isNaN(parsed) && parsed >= cutoffMs ? total + 1 : total
  }, 0)
}
