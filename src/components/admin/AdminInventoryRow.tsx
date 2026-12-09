import Image from 'next/image'
import Link from 'next/link'
import { ExternalLink, MapPin, Zap } from 'lucide-react'

import { updateStatusAction } from '@/app/admin/actions'
import { formatInventoryStatusLabel } from '@/lib/admin-inventory'
import {
  formatBlockingIssueShort,
  getLotPriceSummary,
  type AdminStatusFilter,
} from '@/lib/admin-dashboard'
import type { AdminInventoryListRow } from '@/lib/admin-dashboard-data'
import {
  getInventoryImageSrc,
  hasRealInventoryImage,
  isStudioPackshotImage,
} from '@/lib/inventory'
import { getWholesalePath } from '@/lib/routes'
import ConfirmStatusButton from './ConfirmStatusButton'

type AdminInventoryRowProps = {
  item: AdminInventoryListRow
  isAdminUser: boolean
  statusFilter: AdminStatusFilter
  currentPage: number
  searchQuery: string
  returnHrefEncoded: string
}

export default function AdminInventoryRow({
  item,
  isAdminUser,
  statusFilter,
  currentPage,
  searchQuery,
  returnHrefEncoded,
}: AdminInventoryRowProps) {
  const imageSrc = getInventoryImageSrc(item.images)
  const hasRealImage = hasRealInventoryImage(item.images)
  const studioImage = hasRealImage && isStudioPackshotImage(imageSrc)
  const priceSummary = getLotPriceSummary(item)
  const blockingIssues = item.qualityReport.blockingIssues
  const hasBlockingIssues = blockingIssues.length > 0
  const editHref = `/admin/edit/${item.id}?return_to=${returnHrefEncoded}`
  const publicHref = getWholesalePath(item.slug)
  const brandModel = [item.brand, item.model_name].filter(Boolean).join(' · ')

  const showStatusPill =
    statusFilter === 'all' || statusFilter === 'reserved' || statusFilter === 'expired'

  return (
    <article className="flex flex-col gap-4 rounded-xl border border-border bg-surface p-3.5 transition-colors hover:border-border/80 sm:flex-row sm:items-center sm:justify-between sm:p-4">
      <div className="flex min-w-0 flex-1 items-start gap-3.5 sm:items-center">
        <Link
          href={editHref}
          className="relative aspect-square size-16 shrink-0 overflow-hidden rounded-lg border border-border bg-[#0B111A] sm:size-20"
        >
          <Image
            unoptimized
            src={imageSrc}
            alt={item.title || 'Inventory thumbnail'}
            fill
            sizes="80px"
            className={studioImage ? 'object-cover' : 'object-contain p-1.5'}
          />
        </Link>

        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={editHref}
              className="truncate text-sm font-semibold text-foreground hover:text-teal-DEFAULT sm:text-base"
            >
              {item.title || '未命名库存'}
            </Link>

            {showStatusPill && (
              <span className="rounded border border-border bg-background px-1.5 py-0.5 text-[11px] font-medium text-muted">
                {formatInventoryStatusLabel(item.status)}
              </span>
            )}

            {item.is_urgent_clearance && (
              <span className="inline-flex items-center gap-1 rounded border border-rose-500/40 bg-rose-500/15 px-1.5 py-0.5 text-[11px] font-semibold text-rose-200">
                <Zap className="size-3" aria-hidden="true" />
                急清
              </span>
            )}

            {item.is_featured && (
              <span className="rounded border border-teal-DEFAULT/35 bg-teal-DEFAULT/10 px-1.5 py-0.5 text-[11px] font-semibold text-teal-DEFAULT">
                精选
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
            {brandModel && <span className="font-medium text-foreground/85">{brandModel}</span>}
            <span className="inline-flex items-center gap-1">
              <MapPin className="size-3 text-muted" aria-hidden="true" />
              {item.warehouse_location || '未填仓库'}
            </span>
          </div>

          {hasBlockingIssues && (
            <div className="text-xs font-medium text-status-error">
              缺：{blockingIssues.map(formatBlockingIssueShort).join('、')}
            </div>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/60 pt-3 sm:justify-end sm:border-t-0 sm:pt-0">
        <div className="flex items-center gap-2 text-xs sm:text-right">
          {priceSummary.tone === 'public' && (
            <span className="rounded-md border border-teal-DEFAULT/30 bg-teal-DEFAULT/10 px-2 py-1 font-semibold tabular-nums text-teal-DEFAULT">
              {priceSummary.anchorLabel}
            </span>
          )}
          {priceSummary.tone === 'inquiry' && (
            <span className="rounded-md border border-amber-400/30 bg-amber-400/10 px-2 py-1 font-semibold text-amber-300">
              {priceSummary.anchorLabel}
            </span>
          )}
          {priceSummary.tone === 'on_request' && (
            <span className="rounded-md border border-sky-400/30 bg-sky-400/10 px-2 py-1 font-semibold text-sky-300">
              {priceSummary.anchorLabel}
            </span>
          )}
          {priceSummary.qtyLabel && (
            <span className="font-medium tabular-nums text-foreground/85">
              {priceSummary.qtyLabel}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {item.status === 'draft' && isAdminUser && (
            <form action={updateStatusAction}>
              <input type="hidden" name="id" value={item.id} />
              <input type="hidden" name="page" value={String(currentPage)} />
              <input type="hidden" name="inventory_status" value={statusFilter} />
              <input type="hidden" name="q" value={searchQuery} />
              <button
                type="submit"
                name="status"
                value="active"
                disabled={hasBlockingIssues}
                title={
                  hasBlockingIssues
                    ? `阻塞项未清：${blockingIssues.map(formatBlockingIssueShort).join('、')}`
                    : '发布上线'
                }
                className="rounded-lg bg-teal-DEFAULT px-3 py-1.5 text-xs font-semibold text-background transition-colors hover:bg-teal-hover disabled:cursor-not-allowed disabled:opacity-40"
              >
                发布
              </button>
            </form>
          )}

          {item.status === 'active' && isAdminUser && (
            <form action={updateStatusAction}>
              <input type="hidden" name="id" value={item.id} />
              <input type="hidden" name="page" value={String(currentPage)} />
              <input type="hidden" name="inventory_status" value={statusFilter} />
              <input type="hidden" name="q" value={searchQuery} />
              <ConfirmStatusButton
                name="status"
                value="sold"
                confirmMessage={`确定将「${item.title || item.slug}」标为已售罄？`}
                className="rounded-lg border border-amber-400/40 bg-amber-400/10 px-3 py-1.5 text-xs font-medium text-amber-200 transition-colors hover:bg-amber-400/20"
              >
                标为已售罄
              </ConfirmStatusButton>
            </form>
          )}

          {(item.status === 'active' || item.status === 'sold') && (
            <Link
              href={publicHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded-lg border border-border px-2.5 py-1.5 text-xs text-muted transition-colors hover:border-teal-DEFAULT/40 hover:text-foreground"
            >
              查看前台
              <ExternalLink className="size-3" aria-hidden="true" />
            </Link>
          )}

          <Link
            href={editHref}
            className="rounded-lg border border-border px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:border-teal-DEFAULT/50 hover:text-teal-DEFAULT"
          >
            {item.status === 'draft' ? '审校编辑' : '编辑'}
          </Link>
        </div>
      </div>
    </article>
  )
}
