import type { Metadata } from 'next'
import { cookies } from 'next/headers'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { ArrowLeft } from 'lucide-react'

import InventoryEntryForm from '@/components/inventory/InventoryEntryForm'
import { adminSessionCookieName, buildBackofficeLoginRedirect, getBackofficeRole } from '@/lib/unlock'

export const metadata: Metadata = { title: '新建库存', robots: { index: false, follow: false } }
export const dynamic = 'force-dynamic'

export default async function NewInventory() {
  const role = getBackofficeRole((await cookies()).get(adminSessionCookieName)?.value)
  if (role !== 'admin') redirect(buildBackofficeLoginRedirect('/admin/inventory/new'))

  return (
    <main lang="zh-CN" className="mx-auto w-full max-w-5xl space-y-5 px-4 py-8 sm:px-6">
      <header className="space-y-1.5 border-b border-border pb-4">
        <Link
          href="/admin"
          className="inline-flex items-center gap-1.5 text-sm text-teal-DEFAULT hover:underline"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          返回工作台
        </Link>
        <h1 className="text-xl font-semibold sm:text-2xl">新建库存</h1>
      </header>
      <InventoryEntryForm isAdmin />
    </main>
  )
}
