import Link from 'next/link'

import {
  formatLeadChannelLabel,
  formatLeadTime,
  type LeadSummaryRow,
} from '@/lib/admin-dashboard'
import { getWholesalePath } from '@/lib/routes'

type AdminLeadsOverviewProps = {
  leads7dCount: number
  recentLeads: LeadSummaryRow[]
}

export default function AdminLeadsOverview({
  leads7dCount,
  recentLeads,
}: AdminLeadsOverviewProps) {
  return (
    <section className="rounded-xl border border-border bg-surface p-4 sm:p-5">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="text-base font-semibold text-foreground">近期询盘 (Leads)</h2>
        <span className="rounded-md border border-border bg-background px-2.5 py-1 text-xs font-medium tabular-nums text-teal-DEFAULT">
          近 7 天：{leads7dCount}
        </span>
      </div>

      {recentLeads.length === 0 ? (
        <p className="py-4 text-center text-xs text-muted">暂无询盘记录。</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[540px] text-left text-xs">
            <thead>
              <tr className="border-b border-border text-muted">
                <th className="py-2 pr-3 font-medium">时间</th>
                <th className="py-2 pr-3 font-medium">渠道</th>
                <th className="py-2 pr-3 font-medium">来源页</th>
                <th className="py-2 font-medium">货盘 Slug</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {recentLeads.map((lead) => {
                const channelLabel = formatLeadChannelLabel(lead.source_channel)
                const isTg = channelLabel === 'TG'
                return (
                  <tr key={lead.id} className="hover:bg-background/40">
                    <td className="whitespace-nowrap py-2 pr-3 tabular-nums text-muted">
                      {formatLeadTime(lead.created_at)}
                    </td>
                    <td className="whitespace-nowrap py-2 pr-3">
                      <span
                        className={`inline-flex rounded px-1.5 py-0.5 text-[11px] font-semibold ${
                          isTg
                            ? 'bg-sky-500/15 text-sky-300'
                            : 'bg-emerald-500/15 text-emerald-300'
                        }`}
                      >
                        {channelLabel}
                      </span>
                    </td>
                    <td className="py-2 pr-3 text-foreground/85">
                      <span className="font-medium">{lead.source_page_type}</span>
                      {lead.source_page_slug ? (
                        <span className="text-muted"> · {lead.source_page_slug}</span>
                      ) : null}
                    </td>
                    <td className="py-2">
                      {lead.item_slug ? (
                        <Link
                          href={getWholesalePath(lead.item_slug)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-mono text-teal-DEFAULT hover:underline"
                        >
                          {lead.item_slug}
                        </Link>
                      ) : (
                        <span className="text-muted">—</span>
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}
