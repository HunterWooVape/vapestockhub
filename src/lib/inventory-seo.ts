import type { InventoryRecord } from '@/lib/inventory'
import { getInventoryImageSrc } from '@/lib/inventory'
import { hasPublicPrice, isSoldOut, isStockOnRequest } from '@/lib/inventory-lifecycle'
import { getWholesaleUrl, siteConfig } from '@/lib/site'
import { publicMoq } from '@/lib/inventory-public-fields'

export function buildInventoryMetadataDescription(item: InventoryRecord) {
  if (isSoldOut(item)) {
    return `${item.title} wholesale — sold out. View specs${item.warehouse_location ? ` (${item.warehouse_location})` : ''} and available wholesale alternatives.`
  }
  if (isStockOnRequest(item)) return `${item.title} wholesale specifications. Request current availability and bulk pricing.`
  return `${item.title} wholesale. ${(item.quantity ?? 0).toLocaleString()} pcs available${publicMoq(item) ? `, MOQ ${publicMoq(item)!.toLocaleString()} pcs` : ''}${item.warehouse_location ? `, ${item.warehouse_location} warehouse` : ''}. Confirm pricing by inquiry.`
}

export function buildInventoryJsonLd(item: InventoryRecord) {
  const pageUrl = getWholesaleUrl(item.slug)
  const image = getInventoryImageSrc(item.images)
  // Google Product 富结果在存在 offers 时要求提供有效的 price 与 priceCurrency。
  // 售罄页旧价、控盘议价与 on_request 不作为当前可成交报价输出，避免触发不完整 Offer 校验错误。
  const shouldIncludeOffer = !isSoldOut(item) && !isStockOnRequest(item) && hasPublicPrice(item)
  const offer: Record<string, unknown> | undefined = shouldIncludeOffer
    ? {
        '@type': 'Offer',
        url: pageUrl,
        price: Number(item.price!.toFixed(2)),
        priceCurrency: 'USD',
        availability: (item.quantity ?? 0) > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
        itemCondition: 'https://schema.org/NewCondition',
        seller: { '@id': `${siteConfig.url}#organization` },
        hasMerchantReturnPolicy: { '@id': `${siteConfig.url}/shipping-returns#return-policy` },
        shippingDetails: {
          '@type': 'OfferShippingDetails',
          hasShippingService: { '@id': `${siteConfig.url}/shipping-returns#shipping-policy` },
        },
      }
    : undefined

  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: item.title,
    brand: { '@type': 'Brand', name: item.brand },
    category: item.product_type,
    image: image.startsWith('http') ? image : `${siteConfig.url}${image}`,
    description: buildInventoryMetadataDescription(item),
    sku: item.slug,
    url: pageUrl,
    ...(offer ? { offers: offer } : {}),
  }
}
