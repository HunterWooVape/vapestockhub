import assert from 'node:assert/strict'
import test from 'node:test'

import { buildIntakeDraftPayload, generateChannelBroadcasts, resolvePublicBroadcastSiteUrl } from '../src/lib/inventory-intake'

test('detailed intake merges exact duplicate rows, sums quantity, and flags supplier total mismatch', () => {
  const result = buildIntakeDraftPayload({
    format: 'vape-stock-intake-v2',
    title: 'Lost Angel Mate 50K Disposable Vape',
    brand: 'Lost Angel',
    model_name: 'Mate 50K',
    product_type: 'disposable',
    warehouse_location: 'los angeles, usa',
    nicotine: '5',
    e_liquid: '20',
    puff: 50000,
    price: '2.45',
    contact_visibility: 'public',
    moq: 500,
    moq_public: false,
    supplier_declared_total: 27000,
    is_urgent_clearance: true,
    stock_rows: [
      { flavor: 'Blue Razz Ice', configuration: 'Full Kit', nicotine: '5%', quantity: 10000 },
      { flavor: 'Blue Razz Ice', configuration: 'Full Kit', nicotine: '5%', quantity: 5000 },
      { flavor: 'Miami Mint', configuration: 'Pod Only', nicotine: '5%', quantity: 11900 },
    ],
    image_url: '/images/inventory-media/11111111-1111-4111-8111-111111111111.webp',
  })

  assert.equal(result.payload.status, 'draft')
  assert.equal(result.payload.entry_version, 1)
  assert.equal(result.payload.product_type, 'Disposable Vape')
  assert.equal(result.payload.warehouse_location, 'Los Angeles, USA')
  assert.equal(result.payload.nicotine, '5%')
  assert.equal(result.payload.e_liquid, '20ml')
  assert.equal(result.payload.stock_rows.length, 2)
  assert.equal(result.mergedRowCount, 1)
  assert.equal(result.payload.quantity, 26900)
  assert.equal(result.totalMismatch, true)
  assert.equal(result.publishIssues.length, 0)

  const broadcasts = generateChannelBroadcasts(result.payload, result.payload.slug, 'https://www.vapestockhub.com')
  assert.match(broadcasts.telegram, /\$2\.45 \/ unit/)
  assert.match(broadcasts.telegram, /26,900 pcs/)
  assert.doesNotMatch(broadcasts.telegram, /MOQ:/)
  assert.match(broadcasts.whatsapp, /Los Angeles, USA/)
})

test('controlled inquiry-only lot never leaks hidden price or hidden MOQ into broadcast copy', () => {
  const result = buildIntakeDraftPayload({
    title: 'Hyppe Infiniti 50K Disposable Vape',
    brand: 'Hyppe',
    model_name: 'Infiniti 50K',
    product_type: 'Disposable Vape',
    warehouse_location: 'Shenzhen',
    price: 3.1,
    contact_visibility: 'contact_required',
    moq: 1000,
    moq_public: false,
    stock_rows: [
      { flavor: 'Watermelon Ice', configuration: '', nicotine: '5%', quantity: 15000 },
    ],
    image_url: '/images/inventory-media/22222222-2222-4222-8222-222222222222.png',
  })

  assert.equal(result.payload.status, 'draft')
  assert.equal(result.payload.contact_visibility, 'contact_required')
  const broadcasts = generateChannelBroadcasts(result.payload, result.payload.slug, 'https://www.vapestockhub.com')
  assert.doesNotMatch(broadcasts.telegram, /3\.10/)
  assert.doesNotMatch(broadcasts.whatsapp, /3\.10/)
  assert.doesNotMatch(broadcasts.telegram, /1,000/)
  assert.match(broadcasts.telegram, /Direct Inquiry Price/)
})

test('on_request intake permits null quantity, preserves reference flavors, and enforces model_name before publish', () => {
  const result = buildIntakeDraftPayload({
    title: 'Rifbar Mixpro 40K Disposable Vape',
    brand: 'Rifbar',
    model_name: 'Mixpro 40K',
    product_type: 'Disposable Vape',
    stock_mode: 'on_request',
    flavor: 'Blue Razz Ice, Miami Mint',
    warehouse_location: 'USA',
    image_url: '/images/inventory-media/33333333-3333-4333-8333-333333333333.jpg',
  })

  assert.equal(result.payload.stock_mode, 'on_request')
  assert.equal(result.payload.quantity, null)
  assert.equal(result.payload.flavor, 'Blue Razz Ice, Miami Mint')
  assert.equal(result.payload.status, 'draft')
  assert.equal(result.publishIssues.length, 0)

  const broadcasts = generateChannelBroadcasts(result.payload, result.payload.slug, 'https://www.vapestockhub.com')
  assert.match(broadcasts.telegram, /AVAILABILITY ON REQUEST/)
  assert.match(broadcasts.telegram, /On request/)
})

test('status injection is forced to draft, on_request strips price/MOQ, and localhost broadcast URLs fall back to production', () => {
  const injected = buildIntakeDraftPayload({
    ...({ status: 'active' } as Record<string, unknown>),
    title: 'Geek Bar Pulse X On Request',
    brand: 'Geek Bar',
    model_name: 'Pulse X',
    product_type: 'Disposable Vape',
    stock_mode: 'on_request',
    price: 8.88,
    contact_visibility: 'public',
    moq: 777,
    moq_public: true,
    warehouse_location: 'USA',
    image_url: '/images/inventory-media/44444444-4444-4444-8444-444444444444.webp',
  })

  assert.equal(injected.payload.status, 'draft')
  assert.equal(injected.payload.quantity, null)
  assert.equal(injected.payload.price, null)
  assert.equal(injected.payload.pricing_mode, 'inquiry_only')
  assert.equal(injected.payload.contact_visibility, 'contact_required')
  assert.equal(injected.payload.moq, null)
  assert.equal(injected.payload.moq_public, false)
  assert.ok(injected.warnings.some((w) => w.includes('on_request')))

  const broadcasts = generateChannelBroadcasts(injected.payload, injected.payload.slug, 'http://localhost:3000/')
  assert.equal(broadcasts.listingUrl, `https://www.vapestockhub.com/wholesale/${injected.payload.slug}`)
  assert.doesNotMatch(broadcasts.telegram, /localhost|127\.0\.0\.1|8\.88|777/)
  assert.doesNotMatch(broadcasts.whatsapp, /localhost|127\.0\.0\.1|8\.88|777/)
})

test('resolvePublicBroadcastSiteUrl normalizes valid HTTPS URLs and falls back on loopback or unsafe protocols', () => {
  assert.equal(resolvePublicBroadcastSiteUrl('https://www.vapestockhub.com/'), 'https://www.vapestockhub.com')
  assert.equal(resolvePublicBroadcastSiteUrl(''), 'https://www.vapestockhub.com')
  assert.equal(resolvePublicBroadcastSiteUrl('http://localhost:3000/'), 'https://www.vapestockhub.com')
  assert.equal(resolvePublicBroadcastSiteUrl('https://localhost:3000/'), 'https://www.vapestockhub.com')
  assert.equal(resolvePublicBroadcastSiteUrl('http://127.0.0.1:8080'), 'https://www.vapestockhub.com')
  assert.equal(resolvePublicBroadcastSiteUrl('http://[::1]:3000'), 'https://www.vapestockhub.com')
  assert.equal(resolvePublicBroadcastSiteUrl('http://0.0.0.0:3000'), 'https://www.vapestockhub.com')
  assert.equal(resolvePublicBroadcastSiteUrl('ftp://www.vapestockhub.com'), 'https://www.vapestockhub.com')
  assert.equal(resolvePublicBroadcastSiteUrl('javascript:alert(1)'), 'https://www.vapestockhub.com')
  assert.equal(resolvePublicBroadcastSiteUrl('not-a-valid-url'), 'https://www.vapestockhub.com')
})
