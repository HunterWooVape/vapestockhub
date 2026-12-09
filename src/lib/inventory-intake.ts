import {
  normalizeELiquidValue,
  normalizeNicotineValue,
  normalizeProductTypeValue,
  normalizeWarehouseLocation,
} from './admin-inventory'
import { getWholesalePath } from './routes'
import { toSlug, type InventoryStockMode } from './inventory'
import { inventoryPublishIssues } from './inventory-entry'
import {
  readProductParameters,
  readStockRows,
  stockInteger,
  stockTotal,
  type ProductParameter,
  type StockRow,
} from './stock-entry'

export type IntakeDraftInput = {
  format?: 'vape-stock-intake-v2'
  title: string
  slug?: string
  brand: string
  model_name?: string | null
  product_type: string
  product_highlight?: string | null
  stock_mode?: InventoryStockMode
  stock_rows?: StockRow[]
  quantity?: number | string | null
  supplier_declared_total?: number | string | null
  price?: number | string | null
  contact_visibility?: 'public' | 'contact_required'
  pricing_note?: string | null
  moq?: number | string | null
  moq_public?: boolean
  warehouse_location?: string | null
  market?: string | null
  featured_markets?: string[]
  market_access_note?: string | null
  puff?: number | string | null
  nicotine?: string | null
  e_liquid?: string | null
  production_date_text?: string | null
  stock_notes?: string | null
  product_parameters?: ProductParameter[]
  flavor?: string | null
  verified_date?: string | null
  is_featured?: boolean
  is_urgent_clearance?: boolean
  image_url?: string | null
}

export type IntakeDraftDbPayload = {
  title: string
  slug: string
  brand: string
  product_type: string
  model_name: string | null
  product_highlight: string | null
  price: number | null
  quantity: number | null
  stock_mode: InventoryStockMode
  moq: number | null
  moq_public: boolean
  pricing_mode: 'exact_price' | 'inquiry_only'
  pricing_note: string | null
  contact_visibility: 'public' | 'contact_required'
  stock_rows: StockRow[]
  stock_notes: string | null
  product_parameters: ProductParameter[]
  entry_version: 1
  description: null
  flavor: string | null
  nicotine: string | null
  puff: number | null
  e_liquid: string | null
  warehouse_location: string
  market: string
  featured_markets: string[]
  market_access_note: string | null
  production_date_text: string | null
  images: string[]
  status: 'draft'
  last_verified_at: string | null
  is_featured: boolean
  is_urgent_clearance: boolean
}

export type IntakeBuildResult = {
  payload: IntakeDraftDbPayload
  computedTotal: number | null
  supplierDeclaredTotal: number | null
  totalMismatch: boolean
  mergedRowCount: number
  publishIssues: string[]
  warnings: string[]
}

function cleanText(value: unknown, maxLength: number, fieldLabel: string): string {
  if (value === null || value === undefined) return ''
  if (typeof value !== 'string') throw new Error(`${fieldLabel} 必须是字符串。`)
  const trimmed = value.trim()
  if (trimmed.length > maxLength) throw new Error(`${fieldLabel} 超过最大长度 ${maxLength}。`)
  return trimmed
}

function parseOptionalInt(value: unknown, fieldLabel: string): number | null {
  if (value === null || value === undefined || value === '') return null
  if (typeof value === 'number') {
    if (!Number.isSafeInteger(value) || value < 0 || value > 2147483647) {
      throw new Error(`${fieldLabel} 必须是非负整数。`)
    }
    return value
  }
  if (typeof value === 'string') {
    const parsed = stockInteger(value)
    if (parsed === null) throw new Error(`${fieldLabel} 必须是非负整数。`)
    return parsed
  }
  throw new Error(`${fieldLabel} 格式无效。`)
}

function parseOptionalPrice(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null
  const raw = typeof value === 'number' ? String(value) : typeof value === 'string' ? value.trim() : ''
  if (!raw || !/^\d+(?:\.\d{1,2})?$/.test(raw)) {
    throw new Error('价格需要大于 0，且最多两位小数。')
  }
  const parsed = Number(raw)
  if (!Number.isFinite(parsed) || parsed <= 0 || parsed > 99999999.99) {
    throw new Error('价格需要大于 0，且最多两位小数。')
  }
  return parsed
}

function parseVerifiedDate(value: unknown): string | null {
  const dateText = cleanText(value, 10, '最近确认日期')
  if (!dateText) return null
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateText)) {
    throw new Error('最近确认日期须为 YYYY-MM-DD 格式。')
  }
  const parsed = new Date(`${dateText}T00:00:00.000Z`)
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== dateText) {
    throw new Error('最近确认日期无效。')
  }
  return parsed.toISOString()
}

export function buildIntakeDraftPayload(input: IntakeDraftInput): IntakeBuildResult {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw new Error('入库数据包必须是 JSON 对象。')
  }

  const title = cleanText(input.title, 250, '标题')
  const brand = cleanText(input.brand, 150, '品牌')
  const rawProductType = cleanText(input.product_type, 100, '产品类型')
  const product_type = rawProductType ? normalizeProductTypeValue(rawProductType) : ''
  const model_name = cleanText(input.model_name, 150, '型号') || null
  const product_highlight = cleanText(input.product_highlight, 250, '产品亮点') || null

  const stock_mode: InventoryStockMode = input.stock_mode ?? 'detailed'
  if (stock_mode !== 'detailed' && stock_mode !== 'on_request') {
    throw new Error('stock_mode 只允许 detailed 或 on_request。')
  }

  const rawRows = stock_mode === 'on_request' ? [] : (input.stock_rows ?? [])
  const stock_rows = rawRows.length > 0 ? readStockRows(rawRows) : []
  const mergedRowCount = rawRows.length - stock_rows.length
  const product_parameters = input.product_parameters?.length
    ? readProductParameters(input.product_parameters)
    : []

  const explicitQuantity = parseOptionalInt(input.quantity, '库存总量')
  const supplierDeclaredTotal = parseOptionalInt(input.supplier_declared_total, '供应商原表总计')
  const computedTotal = stock_mode === 'on_request'
    ? null
    : (stock_rows.length > 0 ? stockTotal(stock_rows) : explicitQuantity)

  if (stock_mode === 'detailed' && stock_rows.length > 0 && explicitQuantity !== null && explicitQuantity !== computedTotal) {
    throw new Error(`显式 quantity (${explicitQuantity}) 与明细加总 (${computedTotal}) 不一致。`)
  }

  const quantity = stock_mode === 'on_request' ? null : (computedTotal ?? 0)
  const totalMismatch = Boolean(
    stock_mode === 'detailed' &&
    supplierDeclaredTotal !== null &&
    computedTotal !== null &&
    supplierDeclaredTotal !== computedTotal
  )

  const parsedPrice = parseOptionalPrice(input.price)
  const parsedMoq = parseOptionalInt(input.moq, 'MOQ')
  if (parsedMoq === 0) {
    throw new Error('MOQ 请填写正整数，未知时留空。')
  }

  // on_request 模式不留存公开价或 MOQ，防止后续切换回 detailed 时意外暴露旧报价。
  const price = stock_mode === 'on_request' ? null : parsedPrice
  const pricing_mode = price === null ? 'inquiry_only' as const : 'exact_price' as const
  const contact_visibility = stock_mode === 'detailed' && input.contact_visibility === 'public' && price !== null
    ? 'public' as const
    : 'contact_required' as const

  const moq = stock_mode === 'on_request' ? null : parsedMoq
  const moq_public = stock_mode === 'detailed' && Boolean(input.moq_public && moq !== null)

  const rawSlug = cleanText(input.slug, 250, 'slug')
  if (rawSlug && !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(rawSlug)) {
    throw new Error('slug 只能包含小写英文字母、数字和连字符。')
  }
  const slug = rawSlug || toSlug(title)

  const warehouse_location = normalizeWarehouseLocation(cleanText(input.warehouse_location, 200, '仓库位置'))
  const market = cleanText(input.market, 120, '市场备注')
  const featured_markets = Array.isArray(input.featured_markets)
    ? input.featured_markets.filter((item): item is string => typeof item === 'string').map((item) => item.trim()).filter(Boolean)
    : []

  const puff = parseOptionalInt(input.puff, '口数')
  const nicotine = normalizeNicotineValue(cleanText(input.nicotine, 100, '尼古丁')) || null
  const e_liquid = normalizeELiquidValue(cleanText(input.e_liquid, 100, '烟油容量')) || null
  const production_date_text = cleanText(input.production_date_text, 200, '生产日期') || null
  const stock_notes = cleanText(input.stock_notes, 30000, '公开库存说明') || null
  const pricing_note = cleanText(input.pricing_note, 5000, '价格说明') || null
  const market_access_note = cleanText(input.market_access_note, 5000, '市场说明') || null
  const last_verified_at = parseVerifiedDate(input.verified_date)

  const imageUrl = cleanText(input.image_url, 2000, '主图链接')
  if (
    imageUrl &&
    !(imageUrl.startsWith('/images/') && !imageUrl.includes('..')) &&
    !/^https:\/\/[^\s<>"']+$/i.test(imageUrl)
  ) {
    throw new Error('主图请使用 HTTPS 链接或站内 /images/ 路径。')
  }

  const flavor = stock_rows.length > 0
    ? [...new Set(stock_rows.map((row) => row.flavor))].join(', ')
    : cleanText(input.flavor, 10000, '口味') || null

  const payload: IntakeDraftDbPayload = {
    title,
    slug,
    brand,
    product_type,
    model_name,
    product_highlight,
    price,
    quantity,
    stock_mode,
    moq,
    moq_public,
    pricing_mode,
    pricing_note,
    contact_visibility,
    stock_rows,
    stock_notes,
    product_parameters,
    entry_version: 1,
    description: null,
    flavor,
    nicotine,
    puff,
    e_liquid,
    warehouse_location,
    market,
    featured_markets,
    market_access_note,
    production_date_text,
    images: imageUrl ? [imageUrl] : [],
    // 硬编码锁定为 draft；绝不允许自动化脚本跳过人工审阅直接发布 active。
    status: 'draft',
    last_verified_at,
    is_featured: Boolean(input.is_featured),
    is_urgent_clearance: Boolean(input.is_urgent_clearance),
  }

  const warnings: string[] = []
  if (totalMismatch) {
    warnings.push(`明细合计 (${computedTotal}) 与供应商原表总计 (${supplierDeclaredTotal}) 不一致，已采用明细合计，请人工确认。`)
  }
  if (stock_mode === 'on_request' && (parsedPrice !== null || parsedMoq !== null)) {
    warnings.push('on_request 模式下已自动清空 price 与 MOQ 并收敛为 contact_required，避免后续切换模式意外公开。')
  }
  if (stock_mode === 'detailed' && input.contact_visibility === 'public' && price === null) {
    warnings.push('未提供有效价格，contact_visibility 已自动收敛为 contact_required。')
  }
  if (!warehouse_location) {
    warnings.push('未填写仓库位置（warehouse_location），建议补齐以提升 B2B 询盘率。')
  }
  if (stock_mode === 'detailed' && moq !== null && quantity !== null && moq > quantity) {
    warnings.push(`MOQ (${moq}) 大于库存总量 (${quantity})，请核对。`)
  }

  const publishIssues = inventoryPublishIssues(payload)

  return {
    payload,
    computedTotal,
    supplierDeclaredTotal,
    totalMismatch,
    mergedRowCount,
    publishIssues,
    warnings,
  }
}

const DEFAULT_PUBLIC_SITE_URL = 'https://www.vapestockhub.com'

function isLoopbackOrLocalHostname(hostname: string): boolean {
  const normalized = hostname.toLowerCase().replace(/^\[|\]$/g, '')
  return (
    normalized === 'localhost' ||
    normalized === '127.0.0.1' ||
    normalized === '0.0.0.0' ||
    normalized === '::1' ||
    normalized.endsWith('.localhost') ||
    normalized.endsWith('.local') ||
    /^127\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(normalized)
  )
}

export function resolvePublicBroadcastSiteUrl(siteUrl: string): string {
  const trimmed = siteUrl.trim()
  if (!trimmed) {
    return DEFAULT_PUBLIC_SITE_URL
  }

  try {
    const parsed = new URL(trimmed)
    if (parsed.protocol !== 'https:') {
      return DEFAULT_PUBLIC_SITE_URL
    }
    if (isLoopbackOrLocalHostname(parsed.hostname)) {
      return DEFAULT_PUBLIC_SITE_URL
    }
    const cleanPath = parsed.pathname.replace(/\/+$/, '')
    return `${parsed.protocol}//${parsed.host}${cleanPath}`
  } catch {
    return DEFAULT_PUBLIC_SITE_URL
  }
}

export function generateChannelBroadcasts(
  payload: IntakeDraftDbPayload,
  slug: string,
  siteUrl: string
) {
  const cleanSiteUrl = resolvePublicBroadcastSiteUrl(siteUrl)
  const listingUrl = `${cleanSiteUrl}${getWholesalePath(slug)}`
  const isOnRequest = payload.stock_mode === 'on_request'
  const isPublicPrice = !isOnRequest && payload.contact_visibility === 'public' && payload.pricing_mode === 'exact_price' && payload.price !== null
  const isPublicMoq = !isOnRequest && payload.moq_public && payload.moq !== null

  const badge = payload.is_urgent_clearance
    ? '⚡ URGENT CLEARANCE'
    : isOnRequest
      ? '🔎 AVAILABILITY ON REQUEST'
      : '🔥 NEW WHOLESALE DROP'

  const flavorCount = payload.stock_rows.length > 0
    ? new Set(payload.stock_rows.map((row) => row.flavor)).size
    : payload.flavor
      ? payload.flavor.split(',').map((item) => item.trim()).filter(Boolean).length
      : 0

  const specParts = [
    payload.puff ? `${payload.puff.toLocaleString('en-US')} Puffs` : null,
    payload.nicotine || null,
    payload.e_liquid || null,
  ].filter(Boolean)

  const priceLine = isPublicPrice
    ? `$${payload.price!.toFixed(2)} / unit`
    : 'Direct Inquiry Price'

  const stockLine = isOnRequest
    ? 'On request (confirm live sheet)'
    : `${(payload.quantity ?? 0).toLocaleString('en-US')} pcs${flavorCount > 0 ? ` (${flavorCount} flavors)` : ''}`

  const telegramLines = [
    badge,
    '',
    `📦 ${payload.title}`,
    `🏷 Brand: ${payload.brand}${payload.product_type ? ` | ${payload.product_type}` : ''}`,
    `📊 Available: ${stockLine}`,
    `💵 Price: ${priceLine}`,
    isPublicMoq ? `📌 MOQ: ${payload.moq!.toLocaleString('en-US')} pcs` : null,
    payload.warehouse_location ? `📍 Warehouse: ${payload.warehouse_location}` : null,
    specParts.length > 0 ? `⚙️ Specs: ${specParts.join(' · ')}` : null,
    '',
    `👉 Full specs & flavors: ${listingUrl}`,
    '💬 DM now to confirm live allocation.',
  ].filter((line): line is string => line !== null)

  const whatsappParts = [
    `[VapeStockHub ${payload.is_urgent_clearance ? 'Clearance' : 'Wholesale'}] ${payload.title}`,
    `Qty: ${stockLine}`,
    `Price: ${priceLine}`,
    isPublicMoq ? `MOQ: ${payload.moq!.toLocaleString('en-US')} pcs` : null,
    payload.warehouse_location ? `Warehouse: ${payload.warehouse_location}` : null,
    `Details: ${listingUrl}`,
    'Reply with target qty to confirm live availability.',
  ].filter((line): line is string => line !== null)

  return {
    listingUrl,
    telegram: telegramLines.join('\n'),
    whatsapp: whatsappParts.join('\n'),
  }
}
