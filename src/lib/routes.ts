export const LEGACY_INVENTORY_BASE_PATH = '/inventory'
export const WHOLESALE_BASE_PATH = '/wholesale'
export const CLEARANCE_PATH = '/clearance'
export const BRAND_BASE_PATH = '/brand'
export const PRICE_BASE_PATH = '/price'
export const BLOG_BASE_PATH = '/blog'

export function getWholesalePath(slug?: string | null) {
  const cleanSlug = slug?.trim().replace(/^\/+/, '')
  return cleanSlug ? `${WHOLESALE_BASE_PATH}/${cleanSlug}` : WHOLESALE_BASE_PATH
}
