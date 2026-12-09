import assert from 'node:assert/strict'
import test from 'node:test'

import {
  buildAdminFilterHref,
  buildChannelBroadcastsForRecord,
  countInventoryByStatus,
  countRecentLeads,
  formatAdminTabLabel,
  formatBlockingIssueShort,
  formatLeadChannelLabel,
  formatLeadTime,
  getLotPriceSummary,
  normalizeAdminSearchQuery,
  parseAdminStatusFilter,
} from '../src/lib/admin-dashboard'
import type { InventoryRecord } from '../src/lib/inventory'
import { normalizeBackofficeReturnTo } from '../src/lib/unlock'

const baseRecord: InventoryRecord = {
  id: '00000000-0000-4000-8000-000000000001',
  slug: 'waka-ghost-24k-usa',
  title: 'WAKA Ghost 24K Disposable Vape',
  brand: 'WAKA',
  product_type: 'Disposable Vape',
  pricing_mode: 'exact_price',
  pricing_note: null,
  description: null,
  flavor: 'Blue Razz, Miami Mint',
  nicotine: '5%',
  puff: 24000,
  e_liquid: '18ml',
  production_date_text: null,
  price: 2.35,
  quantity: 12000,
  stock_mode: 'detailed',
  moq: 500,
  moq_public: true,
  model_name: 'Ghost 24K',
  product_highlight: null,
  stock_rows: [
    { flavor: 'Blue Razz', configuration: '', nicotine: '5%', quantity: 7000 },
    { flavor: 'Miami Mint', configuration: '', nicotine: '5%', quantity: 5000 },
  ],
  stock_notes: null,
  product_parameters: [],
  entry_version: 1,
  market: '',
  featured_markets: [],
  market_access_note: null,
  warehouse_location: 'Los Angeles, USA',
  images: ['/images/inventory-media/sample.webp'],
  status: 'active',
  contact_visibility: 'public',
  is_featured: true,
  is_urgent_clearance: true,
  last_verified_at: '2026-12-09T00:00:00.000Z',
  created_at: '2026-12-09T00:00:00.000Z',
  updated_at: '2026-12-09T00:00:00.000Z',
}

test('countInventoryByStatus and formatAdminTabLabel aggregate tab counts accurately', () => {
  const counts = countInventoryByStatus([
    { status: 'draft' },
    { status: 'draft' },
    { status: 'active' },
    { status: 'sold' },
    { status: 'reserved' },
    { status: 'expired' },
    { status: 'unknown' },
  ])

  assert.deepEqual(counts, {
    draft: 2,
    active: 1,
    sold: 1,
    reserved: 1,
    expired: 1,
    all: 7,
  })
  assert.equal(formatAdminTabLabel('draft', counts), '待发布草稿 (2)')
  assert.equal(formatAdminTabLabel('active', counts), '在售 (1)')
  assert.equal(formatAdminTabLabel('sold', counts), '已售罄 (1)')
  assert.equal(formatAdminTabLabel('all', counts), '全部 (7)')
})

test('parseAdminStatusFilter preserves legacy statuses and defaults safely to draft', () => {
  assert.equal(parseAdminStatusFilter(undefined), 'draft')
  assert.equal(parseAdminStatusFilter('active'), 'active')
  assert.equal(parseAdminStatusFilter('sold'), 'sold')
  assert.equal(parseAdminStatusFilter('all'), 'all')
  assert.equal(parseAdminStatusFilter('reserved'), 'reserved')
  assert.equal(parseAdminStatusFilter('expired'), 'expired')
  assert.equal(parseAdminStatusFilter('invalid'), 'draft')
})

test('buildAdminFilterHref and normalizeAdminSearchQuery preserve clean URLs', () => {
  assert.equal(buildAdminFilterHref('draft'), '/admin')
  assert.equal(buildAdminFilterHref('active', 2, 'waka'), '/admin?inventory_status=active&page=2&q=waka')
  assert.equal(buildAdminFilterHref('all', 1, ''), '/admin?inventory_status=all')
  assert.equal(normalizeAdminSearchQuery('  WAKA, (24K)%  '), 'WAKA 24K')
})

test('getLotPriceSummary formats public price, controlled inquiry, and on_request anchors', () => {
  assert.deepEqual(getLotPriceSummary(baseRecord), {
    tone: 'public',
    anchorLabel: '$2.35',
    qtyLabel: '12,000 pcs',
  })

  assert.deepEqual(
    getLotPriceSummary({ ...baseRecord, contact_visibility: 'contact_required' }),
    {
      tone: 'inquiry',
      anchorLabel: 'Inquiry',
      qtyLabel: '12,000 pcs',
    }
  )

  assert.deepEqual(getLotPriceSummary({ ...baseRecord, stock_mode: 'on_request' }), {
    tone: 'on_request',
    anchorLabel: 'On Request',
    qtyLabel: null,
  })
})

test('buildChannelBroadcastsForRecord reuses wholesale URL and masks private price/MOQ', () => {
  const publicBroadcast = buildChannelBroadcastsForRecord(baseRecord, 'http://localhost:3000')
  assert.equal(
    publicBroadcast.listingUrl,
    'https://www.vapestockhub.com/wholesale/waka-ghost-24k-usa'
  )
  assert.match(publicBroadcast.telegram, /\$2\.35 \/ unit/)
  assert.match(publicBroadcast.telegram, /MOQ: 500 pcs/)

  const controlledRecord: InventoryRecord = {
    ...baseRecord,
    contact_visibility: 'contact_required',
    moq_public: false,
    price: 4.88,
    moq: 999,
  }
  const controlledBroadcast = buildChannelBroadcastsForRecord(
    controlledRecord,
    'https://www.vapestockhub.com'
  )
  assert.doesNotMatch(controlledBroadcast.telegram, /4\.88|999/)
  assert.doesNotMatch(controlledBroadcast.whatsapp, /4\.88|999/)
  assert.match(controlledBroadcast.telegram, /Direct Inquiry Price/)

  const onRequestRecord: InventoryRecord = {
    ...baseRecord,
    stock_mode: 'on_request',
    contact_visibility: 'public',
    moq_public: true,
    price: 3.33,
    moq: 777,
    quantity: 8888,
  }
  const onRequestBroadcast = buildChannelBroadcastsForRecord(
    onRequestRecord,
    'https://www.vapestockhub.com'
  )
  assert.doesNotMatch(onRequestBroadcast.telegram, /3\.33|777|8,888/)
  assert.match(onRequestBroadcast.telegram, /On request/)
})

test('lead formatting and 7-day counting work cleanly on valid and null inputs', () => {
  assert.equal(formatLeadChannelLabel('telegram'), 'TG')
  assert.equal(formatLeadChannelLabel('whatsapp'), 'WA')
  assert.equal(formatLeadTime(null), '—')
  assert.equal(formatLeadTime('2026-12-09T08:05:00.000Z'), '12-09 16:05')

  const now = Date.parse('2026-12-09T12:00:00.000Z')
  assert.equal(
    countRecentLeads(
      [
        { created_at: '2026-12-09T10:00:00.000Z' },
        { created_at: '2026-12-03T12:00:00.000Z' },
        { created_at: '2026-11-30T00:00:00.000Z' },
        { created_at: null },
      ],
      7,
      now
    ),
    2
  )

  assert.equal(formatBlockingIssueShort('image-required'), '缺真实主图')
})

test('normalizeBackofficeReturnTo rejects backslash and encoded protocol-relative open redirects', () => {
  assert.equal(normalizeBackofficeReturnTo('/admin/edit/123?tab=1'), '/admin/edit/123?tab=1')
  assert.equal(normalizeBackofficeReturnTo('//evil.com'), null)
  assert.equal(normalizeBackofficeReturnTo('/\\evil.com'), null)
  assert.equal(normalizeBackofficeReturnTo('/%2f%2fevil.com'), null)
  assert.equal(normalizeBackofficeReturnTo('https://evil.com/admin'), null)
})

test('buildChannelBroadcastsForRecord never exposes price when pricing_mode is inquiry_only even if contact_visibility is public', () => {
  const inquiryWithStoredPrice: InventoryRecord = {
    ...baseRecord,
    pricing_mode: 'inquiry_only',
    contact_visibility: 'public',
    price: 2.99,
  }
  const broadcast = buildChannelBroadcastsForRecord(
    inquiryWithStoredPrice,
    'https://www.vapestockhub.com'
  )
  assert.doesNotMatch(broadcast.telegram, /2\.99/)
  assert.match(broadcast.telegram, /Direct Inquiry Price/)
})
