import type { Metadata } from 'next'
import { cookies } from 'next/headers'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { ArrowLeft, ExternalLink } from 'lucide-react'

import ChannelBroadcastBar from '@/components/admin/ChannelBroadcastBar'
import ConfirmStatusButton from '@/components/admin/ConfirmStatusButton'
import InventoryEntryForm from '@/components/inventory/InventoryEntryForm'
import { formatInventoryStatusLabel } from '@/lib/admin-inventory'
import { buildChannelBroadcastsForRecord } from '@/lib/admin-dashboard'
import { revalidateInventoryRoutes } from '@/lib/admin-revalidation'
import type { InventoryRecord } from '@/lib/inventory'
import { getWholesalePath } from '@/lib/routes'
import { siteConfig } from '@/lib/site'
import { createAdminClient } from '@/lib/supabase/admin'
import {
  adminSessionCookieName,
  buildBackofficeLoginRedirect,
  getBackofficeRole,
  normalizeBackofficeReturnTo,
} from '@/lib/unlock'
import DeleteButton from './DeleteButton'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: '编辑库存', robots: { index: false, follow: false } }

export default async function EditInventoryPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const { id } = await params
  const query = await searchParams
  const role = getBackofficeRole((await cookies()).get(adminSessionCookieName)?.value)
  if (!role) redirect(buildBackofficeLoginRedirect(`/admin/edit/${id}`))

  const client = createAdminClient()
  if (!client) redirect('/admin?error=missing-service-role-key')

  const [{ data: item }, { data: options }, { data: source }] = await Promise.all([
    client.from('inventory').select('*').eq('id', id).maybeSingle(),
    client.from('inventory').select('brand'),
    client
      .from('supplier_submissions')
      .select('id,supplier_name')
      .eq('converted_inventory_id', id)
      .maybeSingle(),
  ])

  if (!item) redirect('/admin?error=item-not-found')

  const record = item as InventoryRecord
  const returnTo = normalizeBackofficeReturnTo(typeof query.return_to === 'string' ? query.return_to : '')
  const knownBrands = [
    ...new Set<string>((options ?? []).map((entry) => String(entry.brand)).filter(Boolean)),
  ].sort()

  async function markSoldInventory() {
    'use server'
    const currentRole = getBackofficeRole((await cookies()).get(adminSessionCookieName)?.value)
    if (currentRole !== 'admin') redirect('/admin?error=insufficient-role')
    const admin = createAdminClient()
    if (!admin) redirect('/admin?error=missing-service-role-key')

    const { error } = await admin.from('inventory').update({ status: 'sold' }).eq('id', id)
    if (error) redirect(`/admin/edit/${id}?error=sold-failed`)

    revalidateInventoryRoutes(record.slug)
    const nextQuery = new URLSearchParams({ success: 'inventory-sold' })
    if (returnTo) nextQuery.set('return_to', returnTo)
    redirect(`/admin/edit/${id}?${nextQuery}`)
  }

  async function deleteInventory() {
    'use server'
    const currentRole = getBackofficeRole((await cookies()).get(adminSessionCookieName)?.value)
    if (currentRole !== 'admin') redirect('/admin?error=insufficient-role')
    const admin = createAdminClient()
    if (!admin) redirect('/admin?error=missing-service-role-key')

    const { error } = await admin.from('inventory').delete().eq('id', id)
    if (error) redirect(`/admin/edit/${id}?error=delete-failed`)

    revalidateInventoryRoutes(record.slug)
    redirect(returnTo || '/admin')
  }

  const wholesalePath = getWholesalePath(record.slug)
  const isPublishedSuccess = query.success === 'inventory-published'
  const showBroadcastBar = isPublishedSuccess || record.status === 'active'
  const broadcasts = showBroadcastBar
    ? buildChannelBroadcastsForRecord(record, siteConfig.url)
    : null

  return (
    <main lang="zh-CN" className="mx-auto w-full max-w-5xl space-y-5 px-4 py-8 sm:px-6">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-4">
        <div className="space-y-1.5">
          <Link
            href={returnTo || '/admin'}
            className="inline-flex items-center gap-1.5 text-sm text-teal-DEFAULT hover:underline"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            返回工作台
          </Link>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-xl font-semibold sm:text-2xl">
              {record.title || '编辑库存'}
            </h1>
            <span className="rounded-md border border-border bg-surface px-2 py-0.5 text-xs font-medium text-muted">
              {formatInventoryStatusLabel(record.status)}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 text-sm">
          {['active', 'sold'].includes(record.status) && (
            <Link
              href={wholesalePath}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded-lg border border-border px-3 py-2 text-xs font-medium text-muted transition-colors hover:border-teal-DEFAULT/40 hover:text-foreground"
            >
              查看前台
              <ExternalLink className="size-3.5" aria-hidden="true" />
            </Link>
          )}

          {role === 'admin' && record.status === 'active' && (
            <form action={markSoldInventory}>
              <ConfirmStatusButton
                confirmMessage={`确定将「${record.title || record.slug}」标为已售罄？`}
                className="rounded-lg border border-amber-400/40 bg-amber-400/10 px-3 py-2 text-xs font-medium text-amber-200 transition-colors hover:bg-amber-400/20"
              >
                标为已售罄
              </ConfirmStatusButton>
            </form>
          )}

          {role === 'admin' && (
            <form action={deleteInventory}>
              <DeleteButton />
            </form>
          )}
        </div>
      </header>

      {query.success && !isPublishedSuccess && (
        <p
          role="status"
          className="rounded-xl border border-teal-DEFAULT/40 bg-teal-DEFAULT/10 px-4 py-3 text-sm"
        >
          {query.success === 'inventory-sold' ? '已标为已售罄并更新前台缓存。' : '已保存。'}
        </p>
      )}

      {query.error && (
        <p role="alert" className="rounded-xl border border-red-400/40 bg-red-400/5 px-4 py-3 text-sm">
          操作未完成，请稍后重试。
        </p>
      )}

      {broadcasts && (
        <ChannelBroadcastBar
          listingUrl={broadcasts.listingUrl}
          telegram={broadcasts.telegram}
          whatsapp={broadcasts.whatsapp}
          wholesalePath={wholesalePath}
          variant={isPublishedSuccess ? 'published' : 'live'}
        />
      )}

      <InventoryEntryForm
        key={`${record.id}:${record.updated_at}`}
        item={record}
        isAdmin={role === 'admin'}
        knownBrands={knownBrands}
        returnTo={returnTo ?? ''}
      />

      {(source || (record.entry_version === 1 && record.description)) && (
        <details className="rounded-xl border border-border bg-surface p-4 text-sm">
          <summary className="cursor-pointer text-xs font-medium text-muted hover:text-foreground">
            内部资料与历史描述
          </summary>
          {source && (
            <div className="mt-3 flex flex-wrap gap-4 text-xs text-muted">
              <span>{source.supplier_name || '未填写来源'}</span>
              <Link href={`/admin/submissions/${source.id}`} className="text-teal-DEFAULT hover:underline">
                查看来源提报
              </Link>
            </div>
          )}
          {record.entry_version === 1 && record.description && (
            <pre className="mt-4 max-h-80 overflow-auto whitespace-pre-wrap break-words text-xs text-muted">
              {record.description}
            </pre>
          )}
        </details>
      )}
    </main>
  )
}
