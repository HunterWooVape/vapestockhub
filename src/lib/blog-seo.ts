import type { BlogArticle } from './blog'
import { toSlug, type PublicInventoryRecord } from './inventory'
import { hasPublicPrice, isAvailableStock } from './inventory-lifecycle'
import { siteConfig } from './site'

export type BlogRelatedStockSelection = {
  hasTargeting: boolean
  matchedLots: PublicInventoryRecord[]
  otherLiveLots: PublicInventoryRecord[]
}

export function selectBlogRelatedStock(
  article: Pick<BlogArticle, 'relatedInventorySlugs' | 'relatedBrands' | 'relatedMaxPrice'>,
  allPublic: PublicInventoryRecord[],
  limit = 3
): BlogRelatedStockSelection {
  const liveStock = allPublic
    .filter(isAvailableStock)
    .sort((a, b) => b.created_at.localeCompare(a.created_at))

  const hasExplicitSlugs = article.relatedInventorySlugs.length > 0
  const brandSlugs = new Set((article.relatedBrands ?? []).map(toSlug).filter(Boolean))
  const hasBrandFilter = brandSlugs.size > 0
  const hasPriceFilter = article.relatedMaxPrice !== undefined
  const hasTargeting = hasExplicitSlugs || hasBrandFilter || hasPriceFilter

  if (!hasTargeting) {
    return {
      hasTargeting: false,
      matchedLots: liveStock.slice(0, limit),
      otherLiveLots: [],
    }
  }

  const explicitMatches = hasExplicitSlugs
    ? liveStock.filter((item) => article.relatedInventorySlugs.includes(item.slug))
    : []
  const explicitIds = new Set(explicitMatches.map((item) => item.id))

  const targetedMatches = liveStock.filter((item) => {
    if (explicitIds.has(item.id)) return false
    if (hasPriceFilter && !(hasPublicPrice(item) && item.price! < article.relatedMaxPrice!)) {
      return false
    }
    if (hasBrandFilter && !brandSlugs.has(toSlug(item.brand))) {
      return false
    }
    return hasPriceFilter || hasBrandFilter
  })

  const matchedLots = [...explicitMatches, ...targetedMatches].slice(0, limit)
  const otherLiveLots = matchedLots.length === 0 ? liveStock.slice(0, limit) : []

  return {
    hasTargeting: true,
    matchedLots,
    otherLiveLots,
  }
}

export function buildBlogArticleJsonLd(
  article: Pick<BlogArticle, 'slug' | 'title' | 'description' | 'date'>
) {
  const pageUrl = `${siteConfig.url}/blog/${article.slug}`

  return {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: article.title,
    description: article.description,
    image: [`${siteConfig.url}/opengraph-image`],
    datePublished: article.date,
    dateModified: article.date,
    author: {
      '@type': 'Organization',
      name: siteConfig.name,
      url: siteConfig.url,
    },
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': pageUrl,
    },
    publisher: {
      '@type': 'Organization',
      name: siteConfig.name,
      url: siteConfig.url,
      logo: {
        '@type': 'ImageObject',
        url: `${siteConfig.url}/apple-icon`,
        width: 180,
        height: 180,
      },
    },
  }
}

export function buildBlogFaqJsonLd(article: Pick<BlogArticle, 'faqs'>) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: article.faqs.map((faq) => ({
      '@type': 'Question',
      name: faq.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: faq.answer,
      },
    })),
  }
}
