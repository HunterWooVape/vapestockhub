import assert from 'node:assert/strict'
import test from 'node:test'

import type { PublicInventoryRecord } from '../src/lib/inventory'
import {
  buildInventoryInquiry,
  getClearanceItems,
  getSoldOutAlternativesHeading,
  hasPublicPrice,
  needsAvailabilityConfirmation,
  selectPriorityClearanceItems,
  sortInventoryByAvailability,
} from '../src/lib/inventory-lifecycle'
import { getPriceTierItems } from '../src/lib/inventory-price'
import { buildInventoryJsonLd, buildInventoryMetadataDescription } from '../src/lib/inventory-seo'
import { publicInventoryPreview } from '../src/lib/inventory-public-fields'

const stock: PublicInventoryRecord = {
  id:'test-stock', slug:'test-stock', title:'Test wholesale lot', brand:'Test', product_type:'Pod Kit',
  pricing_mode:'exact_price', pricing_note:null, description:'Original manifest', flavor:'Mint',
  nicotine:null, puff:null, e_liquid:null, production_date_text:null,
  price:2.8, quantity:12000, moq:500, market:'Europe', featured_markets:['Europe'],
  market_access_note:null, warehouse_location:'London, UK', images:[], status:'active',
  contact_visibility:'public', is_featured:true, is_urgent_clearance:true,
  last_verified_at:'2026-10-13T00:00:00Z', created_at:'2026-10-13T00:00:00Z', updated_at:'2026-10-13T00:00:00Z',
}

test('sold-out status overrides original quantity and omits incomplete Offer JSON-LD', () => {
  const sold = {...stock, status:'sold' as const}
  const schema = buildInventoryJsonLd(sold)
  assert.equal(schema.offers,undefined)
  assert.match(buildInventoryMetadataDescription(sold),/sold out/i)
  assert.doesNotMatch(buildInventoryMetadataDescription(sold),/12,000 pcs available|active wholesale/i)
  assert.match(buildInventoryInquiry(sold),/restock or alternatives/)
  assert.doesNotMatch(buildInventoryInquiry(sold),/available quantity \(12,000/)
  assert.equal(sold.quantity,12000)
})

test('hidden and inquiry-only prices are excluded from price bands and omit structured offers', () => {
  const hidden = {...stock, contact_visibility:'contact_required' as const, price:9999}
  const inquiry = {...stock, pricing_mode:'inquiry_only' as const}
  assert.equal(hasPublicPrice(hidden),false)
  assert.equal(hasPublicPrice(inquiry),false)
  assert.equal(buildInventoryJsonLd(hidden).offers,undefined)
  assert.equal(buildInventoryJsonLd(inquiry).offers,undefined)
  assert.deepEqual(getPriceTierItems([hidden,inquiry], 'over-8'),[])
  assert.deepEqual(getPriceTierItems([inquiry], 'under-3'),[])
  const publicOffer = buildInventoryJsonLd(stock).offers
  assert.ok(publicOffer)
  assert.equal(publicOffer.price,2.8)
  assert.equal(publicOffer.priceCurrency,'USD')
  assert.equal(publicOffer.availability,'https://schema.org/InStock')
})

test('stock on request hides quantity/price/MOQ, keeps reference flavors, and ranks between available and sold lots', () => {
  const request = {...stock, id:'request', stock_mode:'on_request' as const, model_name:'60K'}
  const preview = publicInventoryPreview(request)
  assert.equal(preview.quantity,null)
  assert.equal(preview.flavor,'Mint')
  assert.equal(preview.price,null)
  assert.equal(preview.moq,null)
  assert.equal(buildInventoryJsonLd(request).offers,undefined)
  assert.match(buildInventoryInquiry(request),/Test 60K/)
  assert.equal(needsAvailabilityConfirmation(request),false)
  assert.deepEqual(getPriceTierItems([request], 'under-3'),[])
  assert.deepEqual(sortInventoryByAvailability([{...stock,id:'sold',status:'sold'}, request, stock]).map((item)=>item.id),['test-stock','request','sold'])
})

test('sold-out lots remain discoverable in price bands and available lots sort first', () => {
  const sold = {...stock,id:'sold',status:'sold' as const,created_at:'2026-10-14T00:00:00Z'}
  assert.equal(getPriceTierItems([sold], 'under-3').length,1)
  assert.deepEqual(sortInventoryByAvailability([sold,stock]).map((item)=>item.id),['test-stock','sold'])
})

test('price tiers have non-overlapping boundaries matching under-3 clearance filter', () => {
  const p299 = {...stock, id:'p299', price:2.99}
  const p300 = {...stock, id:'p300', price:3.0}
  const p500 = {...stock, id:'p500', price:5.0}
  const p501 = {...stock, id:'p501', price:5.01}
  const p800 = {...stock, id:'p800', price:8.0}
  const p801 = {...stock, id:'p801', price:8.01}
  const all = [p299, p300, p500, p501, p800, p801]

  assert.deepEqual(getPriceTierItems(all, 'under-3').map((item) => item.id), ['p299'])
  assert.deepEqual(getPriceTierItems(all, '3-to-5').map((item) => item.id), ['p300', 'p500'])
  assert.deepEqual(getPriceTierItems(all, '5-to-8').map((item) => item.id), ['p501', 'p800'])
  assert.deepEqual(getPriceTierItems(all, 'over-8').map((item) => item.id), ['p801'])
})

test('old or missing confirmation prompts recheck without changing the stock status', () => {
  const now=Date.parse('2026-10-21T00:00:00Z')
  assert.equal(needsAvailabilityConfirmation(stock,now),true)
  assert.equal(needsAvailabilityConfirmation({...stock,last_verified_at:null},now),true)
  assert.equal(needsAvailabilityConfirmation({...stock,status:'sold'},now),false)
  assert.equal(stock.status,'active')
})

test('priority clearance respects pinned on_request and detailed lots, ranks detailed ahead on tie, and excludes sold', () => {
  const soldPinned = { ...stock, id: 'sold-pinned', status: 'sold' as const, is_featured: true, is_urgent_clearance: true }
  const onReqPinned = {
    ...stock,
    id: 'onreq-pinned',
    stock_mode: 'on_request' as const,
    is_featured: true,
    is_urgent_clearance: true,
    created_at: '2026-12-09T00:00:00Z',
  }
  const detailedPinned = {
    ...stock,
    id: 'detailed-pinned',
    stock_mode: 'detailed' as const,
    is_featured: true,
    is_urgent_clearance: true,
    created_at: '2026-12-08T00:00:00Z',
  }
  const detailedFeaturedOnly = {
    ...stock,
    id: 'detailed-featured',
    stock_mode: 'detailed' as const,
    is_featured: true,
    is_urgent_clearance: false,
    created_at: '2026-12-10T00:00:00Z',
  }
  const unpinnedOnReq = {
    ...stock,
    id: 'onreq-unpinned',
    stock_mode: 'on_request' as const,
    is_featured: false,
    is_urgent_clearance: false,
    created_at: '2026-12-11T00:00:00Z',
  }

  assert.deepEqual(
    selectPriorityClearanceItems([soldPinned, onReqPinned, detailedPinned, detailedFeaturedOnly, unpinnedOnReq]).map((i) => i.id),
    ['detailed-pinned', 'onreq-pinned', 'detailed-featured']
  )

  // Only on_request pinned + sold items -> on_request surfaces in Priority Clearance Lots
  assert.deepEqual(
    selectPriorityClearanceItems([soldPinned, onReqPinned]).map((i) => i.id),
    ['onreq-pinned']
  )

  // Unpinned fallback: detailed active first; if none exist, fall back to live on_request
  assert.deepEqual(
    selectPriorityClearanceItems([soldPinned, unpinnedOnReq]).map((i) => i.id),
    ['onreq-unpinned']
  )
})

test('clearance hub includes urgent clearance (including inquiry_only and on_request) and public < $3 live lots, excluding sold', () => {
  const soldUrgent = { ...stock, id: 'sold-urgent', status: 'sold' as const, is_urgent_clearance: true, price: 1.5 }
  const under3Public = { ...stock, id: 'under3', is_urgent_clearance: false, price: 2.75 }
  const urgentInquiry = {
    ...stock,
    id: 'urgent-inquiry',
    pricing_mode: 'inquiry_only' as const,
    contact_visibility: 'contact_required' as const,
    price: null,
    is_urgent_clearance: true,
  }
  const urgentOnReq = {
    ...stock,
    id: 'urgent-onreq',
    stock_mode: 'on_request' as const,
    price: null,
    is_urgent_clearance: true,
  }
  const normalOver3 = { ...stock, id: 'normal-over3', is_urgent_clearance: false, price: 3.5 }
  const hiddenUnder3 = {
    ...stock,
    id: 'hidden-under3',
    is_urgent_clearance: false,
    contact_visibility: 'contact_required' as const,
    price: 2.0,
  }

  assert.deepEqual(
    getClearanceItems([soldUrgent, urgentOnReq, normalOver3, hiddenUnder3, under3Public, urgentInquiry]).map((i) => i.id),
    ['urgent-inquiry', 'under3', 'urgent-onreq']
  )
})

test('sold-out alternatives heading differentiates all-on_request alternatives from confirmed available alternatives', () => {
  const activeDetailed = { ...stock, id: 'd1', status: 'active' as const, stock_mode: 'detailed' as const }
  const activeOnReq = { ...stock, id: 'r1', status: 'active' as const, stock_mode: 'on_request' as const }

  const allReqCopy = getSoldOutAlternativesHeading([activeOnReq])
  assert.match(allReqCopy.title, /Availability on Request/i)
  assert.ok(allReqCopy.subtitle && allReqCopy.subtitle.length > 0)

  const mixedCopy = getSoldOutAlternativesHeading([activeDetailed, activeOnReq])
  assert.equal(mixedCopy.title, 'Available Wholesale Alternatives')
  assert.equal(mixedCopy.subtitle, null)
})
