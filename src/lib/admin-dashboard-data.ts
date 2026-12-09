import {
  getInventoryQualityReport,
  placeholderInventoryImage,
} from '@/lib/admin-inventory'
import type { InventoryRecord } from '@/lib/inventory'
import { createAdminClient } from '@/lib/supabase/admin'
import {
  countInventoryByStatus,
  getUniqueSortedStrings,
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
  loadError: string | null
  inventoryRows: AdminInventoryListRow[]
  totalItems: number
  totalPages: number
  currentPage: number
  counts: AdminInventoryCounts
  pendingSubmissionsCount: number
  leads7dCount: number
  recentLeads: LeadSummaryRow[]
}

const EMPTY_COUNTS: AdminInventoryCounts = {
  draft: 0,
  active: 0,
  sold: 0,
  reserved: 0,
  expired: 0,
  all: 0,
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
    return {
      serviceKeyReady,
      loadError: null,
      inventoryRows: [],
      totalItems: 0,
      totalPages: 1,
      currentPage: 1,
      counts: EMPTY_COUNTS,
      pendingSubmissionsCount: 0,
      leads7dCount: 0,
      recentLeads: [],
    }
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
    { count: matchedCount, error: countError },
    { data: allMetaRows, error: metaError },
    { count: pendingSubmissionsCount, error: submissionsError },
    { data: recentLeadsData, error: leadsError },
    { count: leads7dCount, error: leads7dError },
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

  const { data: pagedInventory, error: listError } = await listDataQuery.range(from, to)

  const queryErrors = [
    countError,
    metaError,
    listError,
    submissionsError,
    leadsError,
    leads7dError,
  ].filter(Boolean)

  if (queryErrors.length > 0) {
    console.error('[admin-dashboard-data] Supabase query error:', queryErrors[0]?.message)
  }

  const inventoryFailed = Boolean(countError || metaError || listError)
  const counts = countInventoryByStatus(allMetaRows ?? [])
  const knownBrands = getUniqueSortedStrings((allMetaRows ?? []).map((item) => item.brand))
  const knownMarkets = getUniqueSortedStrings((allMetaRows ?? []).map((item) => item.market))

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
        price: item.price ?? 0,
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
    loadError: inventoryFailed ? '库存数据加载失败，请刷新或检查数据库连接。' : null,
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
