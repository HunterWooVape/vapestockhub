import { cookies } from 'next/headers'
import { createAdminClient } from '@/lib/supabase/admin'
import { adminSessionCookieName, getBackofficeRole } from '@/lib/unlock'
import { inventoryImageBucket } from '@/lib/inventory-main-image'

const notFound = () => new Response(null, { status: 404, headers: { 'Cache-Control': 'private, no-store' } })

export async function GET(_request: Request, context: { params: Promise<{ key: string }> }) {
  const { key } = await context.params
  const match = /^([a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12})\.(jpg|png|webp)$/.exec(key)
  if (!match) return notFound()
  const client = createAdminClient()
  if (!client) return notFound()
  const role = getBackofficeRole((await cookies()).get(adminSessionCookieName)?.value)
  if (!role) {
    const { data, error } = await client.from('public_inventory').select('id')
      .contains('images', [`/images/inventory-media/${key}`]).limit(1).maybeSingle()
    if (error || !data) return notFound()
  }
  const { data, error } = await client.storage.from(inventoryImageBucket).download(key)
  if (error || !data) return notFound()
  return new Response(data, {
    headers: {
      'Content-Type': match[2] === 'jpg' ? 'image/jpeg' : `image/${match[2]}`,
      'Cache-Control': 'private, no-store',
      'X-Content-Type-Options': 'nosniff',
    },
  })
}
