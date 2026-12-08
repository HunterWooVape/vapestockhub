import type { InventoryRecord } from '@/lib/inventory'
import { getInventoryImageSrc } from '@/lib/inventory'
import { hasPublicPrice, isSoldOut, isStockOnRequest } from '@/lib/inventory-lifecycle'
import { siteConfig } from '@/lib/site'
import { publicMoq } from '@/lib/inventory-public-fields'

export function buildInventoryMetadataDescription(item: InventoryRecord) {
  if (isSoldOut(item)) {
    return `${item.title} wholesale lot — sold out. Review product specifications and previous lot details${item.warehouse_location ? ` for ${item.warehouse_location}` : ''}. Ask about restock or alternative stock.`
  }
  if (isStockOnRequest(item)) return `${item.title} product specifications. Request current availability and stock details.`
  return `${item.title} wholesale stock. ${(item.quantity ?? 0).toLocaleString()} pcs listed${publicMoq(item) ? `, MOQ ${publicMoq(item)!.toLocaleString()} pcs` : ''}${item.warehouse_location ? `, warehouse: ${item.warehouse_location}` : ''}. Confirm current availability and pricing by inquiry.`
}

export function buildInventoryJsonLd(item: InventoryRecord) {
  const pageUrl = `${siteConfig.url}/inventory/${item.slug}`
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
