'use server'

import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'

import {
  getInventoryQualityReport,
  inventoryStatusOptions,
  placeholderInventoryImage,
  pricingModeOptions,
} from '@/lib/admin-inventory'
import {
  buildAdminPageRedirect,
  getAdminPageNumber,
  normalizeAdminSearchQuery,
  parseAdminStatusFilter,
} from '@/lib/admin-dashboard'
import { revalidateInventoryRoutes } from '@/lib/admin-revalidation'
import { createAdminClient } from '@/lib/supabase/admin'
import {
  adminLoginGuardCookieName,
  adminSessionCookieName,
  isAdminRole,
  isBackofficeAuthenticated,
  normalizeBackofficeReturnTo,
  parseBackofficeLoginGuard,
  serializeBackofficeLoginGuard,
  serializeBackofficeSession,
  type BackofficeRole,
} from '@/lib/unlock'

const MAX_LOGIN_FAILED_ATTEMPTS = 5
const LOGIN_LOCK_DURATION_MS = 15 * 60 * 1000

function resolveBackofficeRoleByCredentials(
  username: string,
  password: string
): BackofficeRole | null {
  if (
    process.env.ADMIN_USERNAME &&
    process.env.ADMIN_PASSWORD &&
    username === process.env.ADMIN_USERNAME &&
    password === process.env.ADMIN_PASSWORD
  ) {
    return 'admin'
  }

  if (
    process.env.STAFF_USERNAME &&
    process.env.STAFF_PASSWORD &&
    username === process.env.STAFF_USERNAME &&
    password === process.env.STAFF_PASSWORD
  ) {
    return 'staff'
  }

  return null
}

function getAdminCookieOptions() {
  return {
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: process.env.NODE_ENV === 'production',
    path: '/',
  }
}

function getRetryAfterSeconds(lockedUntil: number) {
  return Math.max(1, Math.ceil((lockedUntil - Date.now()) / 1000))
}

function getUniqueValues(values: Array<string | null | undefined>) {
  return Array.from(new Set(values.map((value) => value?.trim()).filter(Boolean) as string[]))
    .sort((left, right) => left.localeCompare(right))
}

export async function loginAction(formData: FormData) {
  const actionCookies = await cookies()
  const username = String(formData.get('username') || '').trim()
  const password = String(formData.get('password') || '').trim()
  const returnTo = normalizeBackofficeReturnTo(String(formData.get('return_to') || '').trim())
  const loginGuard = parseBackofficeLoginGuard(
    actionCookies.get(adminLoginGuardCookieName)?.value
  )

  if (loginGuard.lockedUntil && loginGuard.lockedUntil > Date.now()) {
    redirect(
      buildAdminPageRedirect({
        error: 'too-many-attempts',
        retry_after: String(getRetryAfterSeconds(loginGuard.lockedUntil)),
        return_to: returnTo,
      })
    )
  }

  const role = resolveBackofficeRoleByCredentials(username, password)

  if (!role) {
    const nextFailedAttempts = loginGuard.failedAttempts + 1
    const shouldLock = nextFailedAttempts >= MAX_LOGIN_FAILED_ATTEMPTS
    const lockedUntil = shouldLock ? Date.now() + LOGIN_LOCK_DURATION_MS : null
    const guardCookieValue = serializeBackofficeLoginGuard({
      failedAttempts: shouldLock ? 0 : nextFailedAttempts,
      lockedUntil,
    })

    if (guardCookieValue) {
      actionCookies.set(adminLoginGuardCookieName, guardCookieValue, {
        ...getAdminCookieOptions(),
        maxAge: shouldLock ? Math.ceil(LOGIN_LOCK_DURATION_MS / 1000) : 60 * 60,
      })
    }

    redirect(
      buildAdminPageRedirect({
        error: shouldLock ? 'too-many-attempts' : 'invalid-credentials',
        retry_after: lockedUntil ? String(getRetryAfterSeconds(lockedUntil)) : null,
        return_to: returnTo,
      })
    )
  }

  const sessionValue = serializeBackofficeSession(role)
  if (!sessionValue) {
    redirect(
      buildAdminPageRedirect({
        error: 'missing-session-secret',
        return_to: returnTo,
      })
    )
  }

  actionCookies.delete(adminLoginGuardCookieName)
  actionCookies.set(adminSessionCookieName, sessionValue, {
    ...getAdminCookieOptions(),
    maxAge: 60 * 60 * 8,
  })
  redirect(returnTo ?? '/admin')
}

export async function logoutAction() {
  const actionCookies = await cookies()
  actionCookies.delete(adminSessionCookieName)
  redirect('/admin')
}

export async function updateStatusAction(formData: FormData) {
  const actionCookies = await cookies()
  const actionSessionValue = actionCookies.get(adminSessionCookieName)?.value
  if (!isBackofficeAuthenticated(actionSessionValue)) {
    redirect('/admin')
  }
  if (!isAdminRole(actionSessionValue)) {
    redirect('/admin?error=insufficient-role')
  }

  const adminClient = createAdminClient()
  if (!adminClient) {
    redirect('/admin?error=missing-service-role-key')
  }

  const id = String(formData.get('id') || '').trim()
  const rawStatus = String(formData.get('status') || '').trim()
  const currentPage = getAdminPageNumber(formData.get('page')?.toString())
  const currentFilter = parseAdminStatusFilter(formData.get('inventory_status')?.toString())
  const currentQuery = normalizeAdminSearchQuery(formData.get('q')?.toString())

  if (!inventoryStatusOptions.includes(rawStatus as (typeof inventoryStatusOptions)[number])) {
    redirect(
      buildAdminPageRedirect({
        error: 'invalid-status',
        inventory_status: currentFilter === 'draft' ? null : currentFilter,
        page: currentPage > 1 ? String(currentPage) : null,
        q: currentQuery || null,
      })
    )
  }

  const status = rawStatus as (typeof inventoryStatusOptions)[number]

  const { data: item } = await adminClient
    .from('inventory')
    .select(
      'id, slug, title, brand, product_type, pricing_mode, pricing_note, price, quantity, moq, market, warehouse_location, description, images, contact_visibility, flavor, stock_mode, model_name'
    )
    .eq('id', id)
    .single()

  if (!item) {
    redirect(
      buildAdminPageRedirect({
        error: 'item-not-found',
        inventory_status: currentFilter === 'draft' ? null : currentFilter,
        page: currentPage > 1 ? String(currentPage) : null,
        q: currentQuery || null,
      })
    )
  }

  if (status === 'active') {
    const { data: options } = await adminClient.from('inventory').select('brand, market')
    const knownBrands = getUniqueValues((options ?? []).map((entry) => entry.brand))
    const knownMarkets = getUniqueValues((options ?? []).map((entry) => entry.market))

    const report = getInventoryQualityReport(
      {
        title: item.title,
        slug: item.slug,
        brand: item.brand,
        productType: item.product_type,
        pricingMode: pricingModeOptions.includes(item.pricing_mode)
          ? item.pricing_mode
          : 'exact_price',
        pricingNote: item.pricing_note ?? '',
        price: item.price,
        quantity: item.quantity ?? 0,
        moq: item.moq ?? 0,
        market: item.market,
        warehouseLocation: item.warehouse_location,
        description: item.description ?? '',
        imageUrl: item.images?.[0] ?? placeholderInventoryImage,
        contactVisibility: item.contact_visibility,
        flavor: item.flavor ?? '',
      },
      {
        knownBrands,
        knownMarkets,
        stockMode: item.stock_mode,
        modelName: item.model_name,
      }
    )

    if (report.blockingIssues.length > 0) {
      redirect(
        buildAdminPageRedirect({
          error: 'publish-blocked',
          issues: report.blockingIssues.join(','),
          inventory_status: currentFilter === 'draft' ? null : currentFilter,
          page: currentPage > 1 ? String(currentPage) : null,
          q: currentQuery || null,
        })
      )
    }
  }

  const { error: updateError } = await adminClient
    .from('inventory')
    .update({ status })
    .eq('id', id)

  if (updateError) {
    redirect(
      buildAdminPageRedirect({
        error: 'status-update-failed',
        inventory_status: currentFilter === 'draft' ? null : currentFilter,
        page: currentPage > 1 ? String(currentPage) : null,
        q: currentQuery || null,
      })
    )
  }

  revalidateInventoryRoutes(item.slug)

  redirect(
    buildAdminPageRedirect({
      success: status === 'sold' ? 'marked-sold' : 'status-updated',
      inventory_status: currentFilter === 'draft' ? null : currentFilter,
      page: currentPage > 1 ? String(currentPage) : null,
      q: currentQuery || null,
    })
  )
}
