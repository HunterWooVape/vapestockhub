import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'

import AdminHeader from '@/components/admin/AdminHeader'
import AdminInventorySection from '@/components/admin/AdminInventorySection'
import AdminLeadsOverview from '@/components/admin/AdminLeadsOverview'
import AdminLoginForm from '@/components/admin/AdminLoginForm'
import {
  getAdminPageNumber,
  getSingleQueryParam,
  normalizeAdminSearchQuery,
  parseAdminStatusFilter,
} from '@/lib/admin-dashboard'
import { loadAdminDashboardData } from '@/lib/admin-dashboard-data'
import { formatInventoryQualityMessage } from '@/lib/admin-inventory'
import {
  adminSessionCookieName,
  getBackofficeRole,
  isBackofficeAuthenticated,
  isBackofficeSessionSigningReady,
  normalizeBackofficeReturnTo,
} from '@/lib/unlock'

export const dynamic = 'force-dynamic'

const SUCCESS_MESSAGES: Record<string, string> = {
  'status-updated': '库存状态已更新。',
  'marked-sold': '已标为已售罄并刷新前台缓存。',
}

const ERROR_MESSAGES: Record<string, string> = {
  'invalid-credentials': '用户名或密码不正确。',
  'too-many-attempts': '登录失败次数过多，请稍后再试。',
  'missing-service-role-key': '缺少 `SUPABASE_SERVICE_ROLE_KEY`，当前无法执行写入动作。',
  'missing-session-secret': '缺少 BACKOFFICE_SESSION_SECRET，后台登录已被禁用。',
  'publish-blocked': '当前货盘存在发布阻塞项，请先补齐后再发布。',
  'invalid-status': '当前状态切换不被允许。',
  'status-update-failed': '状态更新失败，请稍后重试。',
  'item-not-found': '未找到对应库存记录。',
  'insufficient-role': '当前角色无权执行该操作。',
}

export default async function AdminPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}) {
  const params = await searchParams
  const page = getAdminPageNumber(params.page)
  const success = getSingleQueryParam(params.success)
  const error = getSingleQueryParam(params.error)
  const retryAfter = Number.parseInt(getSingleQueryParam(params.retry_after) ?? '0', 10)
  const statusFilter = parseAdminStatusFilter(params.inventory_status)
  const searchQuery = normalizeAdminSearchQuery(params.q)
  const returnTo = normalizeBackofficeReturnTo(getSingleQueryParam(params.return_to))
  const issues = (getSingleQueryParam(params.issues) ?? '')
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean)

  const cookieStore = await cookies()
  const sessionValue = cookieStore.get(adminSessionCookieName)?.value
  const isAuthenticated = isBackofficeAuthenticated(sessionValue)
  const currentRole = getBackofficeRole(sessionValue)
  const isAdminUser = currentRole === 'admin'

  if (isAuthenticated && returnTo && !success && !error) {
    redirect(returnTo)
  }

  const successMessage = success ? SUCCESS_MESSAGES[success] ?? null : null
  const errorMessage =
    error === 'too-many-attempts' && Number.isFinite(retryAfter) && retryAfter > 0
      ? `登录失败次数过多，请在 ${Math.ceil(retryAfter / 60)} 分钟后再试。`
      : error
        ? ERROR_MESSAGES[error] ?? null
        : null

  if (!isAuthenticated) {
    return (
      <AdminLoginForm
        errorMessage={errorMessage}
        returnTo={returnTo}
        signingReady={isBackofficeSessionSigningReady()}
      />
    )
  }

  const dashboard = await loadAdminDashboardData({
    statusFilter,
    searchQuery,
    page,
  })

  return (
    <main className="mx-auto min-h-screen max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <AdminHeader
        isAdminUser={isAdminUser}
        pendingSubmissionsCount={dashboard.pendingSubmissionsCount}
      />

      {successMessage && (
        <div
          role="status"
          className="rounded-xl border border-teal-DEFAULT/40 bg-teal-DEFAULT/10 px-4 py-3 text-sm text-foreground"
        >
          {successMessage}
        </div>
      )}

      {errorMessage && (
        <div
          role="alert"
          className="space-y-2 rounded-xl border border-status-error/40 bg-status-error/10 px-4 py-3 text-sm text-foreground"
        >
          <div>{errorMessage}</div>
          {issues.length > 0 && (
            <ul className="list-disc space-y-1 pl-5 text-xs text-muted">
              {issues.map((issue) => (
                <li key={issue}>{formatInventoryQualityMessage(issue)}</li>
              ))}
            </ul>
          )}
        </div>
      )}

      {!dashboard.serviceKeyReady && (
        <div className="rounded-xl border border-status-warning/40 bg-status-warning/10 px-4 py-3 text-sm text-foreground">
          当前环境缺少 `SUPABASE_SERVICE_ROLE_KEY`，后台写入类操作暂时不可用。
        </div>
      )}

      {dashboard.loadError && (
        <div
          role="alert"
          className="rounded-xl border border-status-error/40 bg-status-error/10 px-4 py-3 text-sm text-foreground"
        >
          {dashboard.loadError}
        </div>
      )}

      <AdminInventorySection
        rows={dashboard.inventoryRows}
        counts={dashboard.counts}
        statusFilter={statusFilter}
        searchQuery={searchQuery}
        totalItems={dashboard.totalItems}
        totalPages={dashboard.totalPages}
        currentPage={dashboard.currentPage}
        isAdminUser={isAdminUser}
      />

      <AdminLeadsOverview
        leads7dCount={dashboard.leads7dCount}
        recentLeads={dashboard.recentLeads}
      />
    </main>
  )
}
