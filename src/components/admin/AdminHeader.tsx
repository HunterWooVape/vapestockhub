import Link from 'next/link'
import { Plus } from 'lucide-react'

import { logoutAction } from '@/app/admin/actions'

type AdminHeaderProps = {
  isAdminUser: boolean
  pendingSubmissionsCount: number
}

export default function AdminHeader({
  isAdminUser,
  pendingSubmissionsCount,
}: AdminHeaderProps) {
  return (
    <header className="flex flex-col gap-4 border-b border-border pb-5 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-center gap-3">
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">库存工作台</h1>
        <span className="inline-flex rounded-md border border-teal-DEFAULT/30 bg-teal-DEFAULT/10 px-2.5 py-0.5 text-xs font-semibold text-teal-DEFAULT">
          {isAdminUser ? 'Admin' : 'Staff'}
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        {isAdminUser && (
          <Link
            href="/admin/inventory/new"
            className="inline-flex items-center gap-1.5 rounded-lg bg-teal-DEFAULT px-3.5 py-2 text-sm font-semibold text-background transition-colors hover:bg-teal-hover"
          >
            <Plus className="size-4" aria-hidden="true" />
            新建库存
          </Link>
        )}

        <Link
          href="/admin/submissions?return_to=%2Fadmin"
          className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-sm text-muted transition-colors hover:border-teal-DEFAULT/40 hover:text-foreground"
        >
          <span>提报队列</span>
          {pendingSubmissionsCount > 0 && (
            <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-status-warning/20 px-1.5 py-0.5 text-xs font-semibold tabular-nums text-status-warning">
              {pendingSubmissionsCount}
            </span>
          )}
        </Link>

        {isAdminUser && (
          <Link
            href="/admin/tools"
            className="rounded-lg border border-border px-3 py-2 text-sm text-muted transition-colors hover:border-teal-DEFAULT/40 hover:text-foreground"
          >
            Tools
          </Link>
        )}

        <form action={logoutAction}>
          <button
            type="submit"
            className="rounded-lg border border-border px-3 py-2 text-sm text-muted transition-colors hover:bg-surface hover:text-foreground"
          >
            退出登录
          </button>
        </form>
      </div>
    </header>
  )
}
