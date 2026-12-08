import assert from 'node:assert/strict'
import test from 'node:test'

import { blogArticles, getBlogArticle } from '../src/lib/blog'
import { buildBlogArticleJsonLd, buildBlogFaqJsonLd, selectBlogRelatedStock } from '../src/lib/blog-seo'
import type { PublicInventoryRecord } from '../src/lib/inventory'
import { siteConfig } from '../src/lib/site'

const baseLot: PublicInventoryRecord = {
  id: 'base',
  slug: 'base-lot',
  title: 'Base Lot',
  brand: 'RandomBrand',
  product_type: 'Disposable Vape',
  pricing_mode: 'exact_price',
  pricing_note: null,
  description: null,
  flavor: 'Mint',
  nicotine: '5%',
  puff: 15000,
  e_liquid: '18ml',
  production_date_text: null,
  price: 4.5,
  quantity: 5000,
  moq: 300,
  market: '',
  featured_markets: [],
  market_access_note: null,
  warehouse_location: 'USA',
  images: [],
  status: 'active',
  contact_visibility: 'public',
  is_featured: false,
  is_urgent_clearance: false,
  last_verified_at: '2026-12-08T00:00:00Z',
  created_at: '2026-12-08T00:00:00Z',
  updated_at: '2026-12-08T00:00:00Z',
}

test('under-3 guide strictly matches prices below $3 and never mixes higher-priced lots into matchedLots', () => {
  const guide = getBlogArticle('cheap-disposable-vapes-under-3-wholesale-guide')
  assert.ok(guide)

  const cheap = { ...baseLot, id: 'cheap', slug: 'cheap-lot', price: 2.5 }
  const exactly3 = { ...baseLot, id: 'eq3', slug: 'eq3-lot', price: 3.0 }
  const pricey = { ...baseLot, id: 'pricey', slug: 'pricey-lot', price: 5.5 }
  const soldCheap = { ...baseLot, id: 'sold', slug: 'sold-cheap', price: 1.9, status: 'sold' as const }

  const selection = selectBlogRelatedStock(guide, [cheap, exactly3, pricey, soldCheap])
  assert.equal(selection.hasTargeting, true)
  assert.deepEqual(selection.matchedLots.map((item) => item.id), ['cheap'])
  assert.deepEqual(selection.otherLiveLots, [])

  const noMatchSelection = selectBlogRelatedStock(guide, [exactly3, pricey])
  assert.equal(noMatchSelection.hasTargeting, true)
  assert.deepEqual(noMatchSelection.matchedLots, [])
  assert.deepEqual(noMatchSelection.otherLiveLots.map((item) => item.id), ['eq3', 'pricey'])
})

test('brand-targeted guide excludes unrelated brands from matchedLots', () => {
  const guide = getBlogArticle('geek-bar-alternatives-wholesale-buyers')
  assert.ok(guide)

  const lostAngel = { ...baseLot, id: 'la', slug: 'lost-angel', brand: 'Lost Angel' }
  const unrelated = { ...baseLot, id: 'other', slug: 'other-brand', brand: 'UnrelatedCo' }

  const selection = selectBlogRelatedStock(guide, [lostAngel, unrelated])
  assert.equal(selection.hasTargeting, true)
  assert.deepEqual(selection.matchedLots.map((item) => item.id), ['la'])
  assert.deepEqual(selection.otherLiveLots, [])
})

test('all published blog articles emit valid Article and FAQPage JSON-LD with author, image, publisher logo, and WebPage mainEntityOfPage', () => {
  assert.ok(blogArticles.length >= 3)
  for (const article of blogArticles) {
    const jsonLd = buildBlogArticleJsonLd(article)
    assert.equal(jsonLd['@type'], 'Article')
    assert.equal(jsonLd.author['@type'], 'Organization')
    assert.ok(Array.isArray(jsonLd.image) && jsonLd.image.length >= 1)
    assert.equal(jsonLd.image[0], `${siteConfig.url}/opengraph-image`)
    assert.equal(jsonLd.mainEntityOfPage['@type'], 'WebPage')
    assert.equal(jsonLd.mainEntityOfPage['@id'], `${siteConfig.url}/blog/${article.slug}`)
    assert.equal(jsonLd.publisher.logo['@type'], 'ImageObject')
    assert.equal(jsonLd.publisher.logo.url, `${siteConfig.url}/apple-icon`)

    const faqLd = buildBlogFaqJsonLd(article)
    assert.equal(faqLd['@type'], 'FAQPage')
    assert.equal(faqLd.mainEntity.length, article.faqs.length)
  }
})
