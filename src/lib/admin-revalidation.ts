import { revalidatePath } from 'next/cache'

import { CLEARANCE_PATH, getWholesalePath, WHOLESALE_BASE_PATH } from './routes'

export function revalidateInventoryRoutes(slug?: string, extraPaths: string[] = []) {
  const staticPaths = [
    '/',
    '/admin',
    WHOLESALE_BASE_PATH,
    CLEARANCE_PATH,
    '/brand',
    '/market',
    '/price',
    '/sitemap.xml',
    ...extraPaths,
  ]

  for (const path of staticPaths) {
    revalidatePath(path)
  }

  const dynamicPaths = [
    `${WHOLESALE_BASE_PATH}/[slug]`,
    '/brand/[slug]',
    '/market/[slug]',
    '/price/[slug]',
  ]

  for (const path of dynamicPaths) {
    revalidatePath(path, 'page')
  }

  if (slug) {
    revalidatePath(getWholesalePath(slug))
  }
}
