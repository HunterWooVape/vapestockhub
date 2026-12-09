import Link from 'next/link'
import { Search, X } from 'lucide-react'

import {
  ADMIN_PRIMARY_TABS,
  buildAdminFilterHref,
  formatAdminTabLabel,
  type AdminInventoryCounts,
  type AdminStatusFilter,
} from '@/lib/admin-dashboard'
import type { AdminInventoryListRow } from '@/lib/admin-dashboard-data'
import AdminInventoryRow from './AdminInventoryRow'

type AdminInventorySectionProps = {
  rows: AdminInventoryListRow[]
  counts: AdminInventoryCounts
  statusFilter: AdminStatusFilter
  searchQuery: string
  totalItems: number
  totalPages: number
  currentPage: number
  isAdminUser: boolean
}

export default function AdminInventorySection({
  rows,
  counts,
  statusFilter,
  searchQuery,
  totalItems,
  totalPages,
  currentPage,
  isAdminUser,
}: AdminInventorySectionProps) {
  const clearSearchHref = buildAdminFilterHref(statusFilter)
  const returnHrefEncoded = encodeURIComponent(
    buildAdminFilterHref(statusFilter, currentPage, searchQuery)
  )
  const showArchiveStatusPills =
    statusFilter === 'all' ||
    statusFilter === 'reserved' ||
    statusFilter === 'expired' ||
    counts.reserved > 0 ||
    counts.expired > 0

  return (
    <section className="space-y-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          {ADMIN_PRIMARY_TABS.map((tab) => {
            const isActive = statusFilter === tab
            return (
              <Link
                key={tab}
                href={buildAdminFilterHref(tab, undefined, searchQuery)}
                className={`rounded-lg border px-3 py-1.5 text-sm font-medium transition-colors ${
                  isActive
                    ? 'border-teal-DEFAULT/50 bg-teal-DEFAULT/15 text-teal-DEFAULT'
                    : 'border-border bg-surface text-muted hover:text-foreground'
                }`}
              >
                {formatAdminTabLabel(tab, counts)}
              </Link>
            )
          })}

          {showArchiveStatusPills && (counts.reserved > 0 || counts.expired > 0 || statusFilter === 'reserved' || statusFilter === 'expired') && (
            <div className="flex items-center gap-1.5 border-l border-border pl-2">
              {(['reserved', 'expired'] as const).map((status) => {
                if (counts[status] === 0 && statusFilter !== status) return null
                const isActive = statusFilter === status
                return (
                  <Link
                    key={status}
                    href={buildAdminFilterHref(status, undefined, searchQuery)}
                    className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                      isActive
                        ? 'border-teal-DEFAULT/50 bg-teal-DEFAULT/15 text-teal-DEFAULT'
                        : 'border-border bg-background text-muted hover:text-foreground'
                    }`}
                  >
                    {formatAdminTabLabel(status, counts)}
                  </Link>
                )
              })}
            </div>
          )}
        </div>

        <form action="/admin" method="get" className="flex w-full items-center gap-2 lg:w-auto lg:min-w-[380px]">
          {statusFilter !== 'draft' && (
            <input type="hidden" name="inventory_status" value={statusFilter} />
          )}
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted"
              aria-hidden="true"
            />
            <input
              name="q"
              defaultValue={searchQuery}
              placeholder="搜索标题、品牌、型号、slug、仓库"
              className="w-full rounded-lg border border-border bg-surface py-2 pl-9 pr-3 text-sm text-foreground outline-none placeholder:text-muted focus:border-teal-DEFAULT"
            />
          </div>
          <button
            type="submit"
            className="rounded-lg border border-border bg-surface px-3.5 py-2 text-sm font-medium text-foreground transition-colors hover:border-teal-DEFAULT/50"
          >
            搜索
          </button>
          {searchQuery && (
            <Link
              href={clearSearchHref}
              aria-label="清空搜索"
              className="inline-flex items-center gap-1 rounded-lg border border-border px-2.5 py-2 text-sm text-muted transition-colors hover:text-foreground"
            >
              <X className="size-4" aria-hidden="true" />
              <span className="tabular-nums text-xs">{totalItems}</span>
            </Link>
          )}
        </form>
      </div>

      {rows.length === 0 ? (
        <div className="rounded-xl border border-border bg-surface px-5 py-8 text-center text-sm text-muted">
          {searchQuery ? (
            <div className="space-y-3">
              <p>未找到匹配「{searchQuery}」的货盘。</p>
              <Link
                href={clearSearchHref}
                className="inline-flex rounded-lg border border-border px-3 py-1.5 text-xs font-medium text-foreground hover:border-teal-DEFAULT/50"
              >
                清空搜索
              </Link>
            </div>
          ) : (
            <p>当前分栏暂无货盘。</p>
          )}
        </div>
      ) : (
        <div className="space-y-2.5">
          {rows.map((item) => (
            <AdminInventoryRow
              key={item.id}
              item={item}
              isAdminUser={isAdminUser}
              statusFilter={statusFilter}
              currentPage={currentPage}
              searchQuery={searchQuery}
              returnHrefEncoded={returnHrefEncoded}
            />
          ))}
        </div>
      )}

      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-4 pt-2">
          {currentPage > 1 && (
            <Link
              href={buildAdminFilterHref(statusFilter, currentPage - 1, searchQuery)}
              className="rounded-lg border border-border px-3.5 py-1.5 text-sm text-foreground transition-colors hover:border-teal-DEFAULT/50"
            >
              上一页
            </Link>
          )}
          <span className="text-xs tabular-nums text-muted">
            {currentPage} / {totalPages}
          </span>
          {currentPage < totalPages && (
            <Link
              href={buildAdminFilterHref(statusFilter, currentPage + 1, searchQuery)}
              className="rounded-lg border border-border px-3.5 py-1.5 text-sm text-foreground transition-colors hover:border-teal-DEFAULT/50"
            >
              下一页
            </Link>
          )}
        </div>
      )}
    </section>
  )
}
