import {
  getInventoryQualityReport,
  placeholderInventoryImage,
} from '@/lib/admin-inventory'
import type { InventoryRecord } from '@/lib/inventory'
import { createAdminClient } from '@/lib/supabase/admin'
import {
  countInventoryByStatus,
  type AdminInventoryCounts,
  type AdminStatusFilter,
  type LeadSummaryRow,
} from './admin-dashboard'

export const ADMIN_ITEMS_PER_PAGE = 12

export type AdminInventoryListRow = Pick<
  InventoryRecord,
  | 'id'
  | 'slug'
  | 'title'
  | 'status'
  | 'contact_visibility'
  | 'brand'
  | 'market'
  | 'created_at'
  | 'product_type'
  | 'pricing_mode'
  | 'pricing_note'
  | 'price'
  | 'quantity'
  | 'moq'
  | 'warehouse_location'
  | 'description'
  | 'images'
  | 'flavor'
  | 'stock_mode'
  | 'model_name'
  | 'is_featured'
  | 'is_urgent_clearance'
> & {
  qualityReport: ReturnType<typeof getInventoryQualityReport>
}

export type AdminDashboardData = {
  serviceKeyReady: boolean
  inventoryRows: AdminInventoryListRow[]
  totalItems: number
  totalPages: number
  currentPage: number
  counts: AdminInventoryCounts
  pendingSubmissionsCount: number
  leads7dCount: number
  recentLeads: LeadSummaryRow[]
}

function getUniqueValues(values: Array<string | null | undefined>) {
  return Array.from(new Set(values.map((value) => value?.trim()).filter(Boolean) as string[]))
    .sort((left, right) => left.localeCompare(right))
}

export async function loadAdminDashboardData({
  statusFilter,
  searchQuery,
  page,
}: {
  statusFilter: AdminStatusFilter
  searchQuery: string
  page: number
}): Promise<AdminDashboardData> {
  const serviceKeyReady = Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY)
  const supabase = createAdminClient()
  if (!supabase) {
    throw new Error('后台数据库配置缺失。')
  }

  let listCountQuery = supabase
    .from('inventory')
    .select('id', { count: 'exact', head: true })

  let listDataQuery = supabase
    .from('inventory')
    .select(
      'id, slug, title, status, contact_visibility, brand, market, created_at, product_type, pricing_mode, pricing_note, price, quantity, moq, warehouse_location, description, images, flavor, stock_mode, model_name, is_featured, is_urgent_clearance'
    )
    .order('created_at', { ascending: false })

  if (statusFilter !== 'all') {
    listCountQuery = listCountQuery.eq('status', statusFilter)
    listDataQuery = listDataQuery.eq('status', statusFilter)
  }

  if (searchQuery) {
    const searchPattern = `%${searchQuery.replace(/\s+/g, '%')}%`
    const orFilter = [
      `title.ilike.${searchPattern}`,
      `slug.ilike.${searchPattern}`,
      `brand.ilike.${searchPattern}`,
      `model_name.ilike.${searchPattern}`,
      `warehouse_location.ilike.${searchPattern}`,
    ].join(',')
    listCountQuery = listCountQuery.or(orFilter)
    listDataQuery = listDataQuery.or(orFilter)
  }

  const sevenDaysAgoIso = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString()

  const [
    { count: matchedCount },
    { data: allMetaRows },
    { count: pendingSubmissionsCount },
    { data: recentLeadsData },
    { count: leads7dCount },
  ] = await Promise.all([
    listCountQuery,
    supabase.from('inventory').select('status, brand, market'),
    supabase
      .from('supplier_submissions')
      .select('id', { count: 'exact', head: true })
      .is('converted_inventory_id', null)
      .in('submission_status', ['new', 'reviewing']),
    supabase
      .from('leads')
      .select('id, source_page_type, source_page_slug, source_channel, item_slug, lead_status, created_at')
      .order('created_at', { ascending: false })
      .limit(15),
    supabase
      .from('leads')
      .select('id', { count: 'exact', head: true })
      .gte('created_at', sevenDaysAgoIso),
  ])

  const totalItems = matchedCount ?? 0
  const totalPages = Math.max(1, Math.ceil(totalItems / ADMIN_ITEMS_PER_PAGE))
  const currentPage = Math.min(page, totalPages)
  const from = (currentPage - 1) * ADMIN_ITEMS_PER_PAGE
  const to = from + ADMIN_ITEMS_PER_PAGE - 1

  const { data: pagedInventory } = await listDataQuery.range(from, to)

  const counts = countInventoryByStatus(allMetaRows ?? [])
  const knownBrands = getUniqueValues((allMetaRows ?? []).map((item) => item.brand))
  const knownMarkets = getUniqueValues((allMetaRows ?? []).map((item) => item.market))

  const inventoryRows: AdminInventoryListRow[] = (pagedInventory ?? []).map((item) => ({
    ...item,
    qualityReport: getInventoryQualityReport(
      {
        title: item.title,
        slug: item.slug,
        brand: item.brand,
        productType: item.product_type,
        pricingMode: item.pricing_mode ?? 'exact_price',
        pricingNote: item.pricing_note ?? '',
        price: item.price,
        quantity: item.quantity ?? 0,
        moq: item.moq ?? 0,
        market: item.market,
        warehouseLocation: item.warehouse_location,
        description: item.description ?? '',
        imageUrl: item.images?.[0] ?? placeholderInventoryImage,
        contactVisibility: item.contact_visibility,
        flavor: item.flavor ?? '',
      },
      {
        knownBrands,
        knownMarkets,
        stockMode: item.stock_mode,
        modelName: item.model_name,
      }
    ),
  }))

  return {
    serviceKeyReady,
    inventoryRows,
    totalItems,
    totalPages,
    currentPage,
    counts,
    pendingSubmissionsCount: pendingSubmissionsCount ?? 0,
    leads7dCount: leads7dCount ?? 0,
    recentLeads: (recentLeadsData ?? []) as LeadSummaryRow[],
  }
}
