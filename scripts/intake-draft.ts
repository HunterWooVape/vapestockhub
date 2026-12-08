import { randomUUID } from 'node:crypto'
import { readFileSync, statSync } from 'node:fs'
import path from 'node:path'

import dotenv from 'dotenv'

import { buildIntakeDraftPayload, generateChannelBroadcasts, resolvePublicBroadcastSiteUrl, type IntakeDraftInput } from '../src/lib/inventory-intake'
import {
  hasInventoryImageSignature,
  inventoryImageBucket,
  inventoryImageKey,
  inventoryImageMaxBytes,
  inventoryImageTypes,
  isInventoryImageType,
} from '../src/lib/inventory-main-image'
import { createAdminClient } from '../src/lib/supabase/admin'

dotenv.config({ path: path.resolve(process.cwd(), '.env.local') })

type CliOptions = {
  inputPath: string
  imagePath: string | null
  updateId: string | null
  commit: boolean
}

function parseArgs(argv: string[]): CliOptions {
  let inputPath = ''
  let imagePath: string | null = null
  let updateId: string | null = null
  let commit = false

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]
    if (arg === '--input' || arg === '-i') {
      inputPath = argv[++i] ?? ''
    } else if (arg === '--image') {
      imagePath = argv[++i] ?? null
    } else if (arg === '--update-id') {
      updateId = argv[++i] ?? null
    } else if (arg === '--commit') {
      commit = true
    } else if (arg === '--dry-run') {
      commit = false
    } else if (arg === '--help' || arg === '-h') {
      printUsage()
      process.exit(0)
    } else {
      throw new Error(`未知参数: ${arg}`)
    }
  }

  if (!inputPath) {
    throw new Error('缺少 --input <packet.json> 参数。')
  }

  if (updateId && !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(updateId)) {
    throw new Error('--update-id 必须是合法的 UUID。')
  }

  return { inputPath, imagePath, updateId, commit }
}

function printUsage() {
  console.log([
    'Usage:',
    '  npx tsx scripts/intake-draft.ts --input <packet.json> [--image <path>] [--update-id <uuid>] [--dry-run | --commit]',
    '',
    'Notes:',
    '  - Defaults to --dry-run (validates payload & image without touching Supabase).',
    '  - --commit uploads main image (if provided) to private bucket and writes status=draft ONLY.',
    '  - Never auto-publishes; operator reviews in /admin/edit/[id] and clicks Publish manually.',
  ].join('\n'))
}

function detectMimeType(filePath: string): keyof typeof inventoryImageTypes {
  const ext = path.extname(filePath).toLowerCase()
  if (ext === '.jpg' || ext === '.jpeg') return 'image/jpeg'
  if (ext === '.png') return 'image/png'
  if (ext === '.webp') return 'image/webp'
  throw new Error(`不支持的主图扩展名: ${ext}（仅支持 .jpg / .jpeg / .png / .webp）。`)
}

function readAndValidateImage(imagePath: string) {
  const resolved = path.resolve(imagePath)
  const stats = statSync(resolved)
  if (!stats.isFile()) throw new Error(`主图不是文件: ${resolved}`)
  if (stats.size === 0) throw new Error('主图文件为空。')
  if (stats.size > inventoryImageMaxBytes) {
    throw new Error(`主图大小 ${(stats.size / 1024 / 1024).toFixed(2)} MB 超过 2 MB 上限。`)
  }
  const contentType = detectMimeType(resolved)
  if (!isInventoryImageType(contentType)) {
    throw new Error(`主图 MIME 类型无效: ${contentType}`)
  }
  const buffer = readFileSync(resolved)
  if (!hasInventoryImageSignature(new Uint8Array(buffer), contentType)) {
    throw new Error(`主图文件魔数签名校验失败，请确认文件为真实 ${contentType}。`)
  }
  const key = `${randomUUID()}.${inventoryImageTypes[contentType]}`
  return { resolved, size: stats.size, contentType, buffer, key, publicPath: `/images/inventory-media/${key}` }
}

async function main() {
  const options = parseArgs(process.argv.slice(2))
  const rawJson = readFileSync(path.resolve(options.inputPath), 'utf8')
  const parsed = JSON.parse(rawJson) as IntakeDraftInput

  const media = options.imagePath ? readAndValidateImage(options.imagePath) : null
  const inputWithImage: IntakeDraftInput = media
    ? { ...parsed, image_url: media.publicPath }
    : parsed

  const result = buildIntakeDraftPayload(inputWithImage)
  const publicSiteUrl = resolvePublicBroadcastSiteUrl(process.env.NEXT_PUBLIC_SITE_URL || '')
  const adminBaseUrl = (process.env.NEXT_PUBLIC_SITE_URL || publicSiteUrl).replace(/\/+$/, '')

  console.log('=== VapeStockHub Draft Intake Preflight ===')
  console.log(`Mode: ${options.commit ? 'COMMIT (write draft to Supabase)' : 'DRY-RUN (no writes)'}`)
  console.log(`Title: ${result.payload.title || '(empty)'}`)
  console.log(`Brand / Model / Type: ${result.payload.brand} | ${result.payload.model_name ?? '-'} | ${result.payload.product_type}`)
  console.log(`Stock Mode: ${result.payload.stock_mode}`)
  console.log(`Quantity: ${result.payload.quantity === null ? 'On Request (null)' : result.payload.quantity.toLocaleString('en-US')} | Rows: ${result.payload.stock_rows.length}${result.mergedRowCount > 0 ? ` (merged ${result.mergedRowCount} duplicate rows)` : ''}`)
  console.log(`Price: ${result.payload.price !== null ? `$${result.payload.price.toFixed(2)} (${result.payload.contact_visibility})` : 'Inquiry Only'}`)
  console.log(`MOQ: ${result.payload.moq !== null ? `${result.payload.moq} (${result.payload.moq_public ? 'public' : 'hidden'})` : 'Not set'}`)
  console.log(`Warehouse: ${result.payload.warehouse_location || '(empty)'}`)
  console.log(`Flags: featured=${result.payload.is_featured}, urgent_clearance=${result.payload.is_urgent_clearance}, status=${result.payload.status}`)
  if (media) {
    console.log(`Image: ${media.resolved} (${(media.size / 1024).toFixed(1)} KB, ${media.contentType}) -> ${media.publicPath}`)
  } else {
    console.log(`Image: ${result.payload.images[0] ?? '(none)'}`)
  }

  if (result.warnings.length > 0) {
    console.log('\n[Warnings]')
    for (const warning of result.warnings) console.log(`  - ${warning}`)
  }

  if (result.publishIssues.length > 0) {
    console.log('\n[Remaining Publish Checks (OK for draft, required before Publish)]')
    for (const issue of result.publishIssues) console.log(`  - ${issue}`)
  } else {
    console.log('\n[Publish Readiness] All required publish checks passed.')
  }

  if (!options.commit) {
    const broadcasts = generateChannelBroadcasts(result.payload, result.payload.slug || 'draft-preview', publicSiteUrl)
    console.log('\n--- Telegram Channel Copy (Preview) ---\n' + broadcasts.telegram)
    console.log('\n--- WhatsApp Broadcast Copy (Preview) ---\n' + broadcasts.whatsapp)
    console.log('\nDry-run passed. Re-run with --commit after human confirmation to write draft.')
    return
  }

  const client = createAdminClient()
  if (!client) {
    throw new Error('缺少 NEXT_PUBLIC_SUPABASE_URL 或 SUPABASE_SERVICE_ROLE_KEY，无法连接 Supabase。')
  }

  let existingRecord: { id: string; slug: string; status: string; images: string[] | null } | null = null
  if (options.updateId) {
    const { data, error } = await client
      .from('inventory')
      .select('id, slug, status, images')
      .eq('id', options.updateId)
      .maybeSingle()
    if (error || !data) {
      throw new Error(`未找到待更新记录: ${options.updateId}`)
    }
    if (data.status !== 'draft') {
      throw new Error(`安全拦截：记录 ${data.id} 当前状态为 ${data.status}（非 draft）。请先在后台人工处理已上线/已售罄记录。`)
    }
    existingRecord = data
  }

  const id = existingRecord?.id ?? randomUUID()
  let slug = existingRecord?.slug || result.payload.slug || `inventory-${id}`

  if (!existingRecord) {
    const { data: duplicate, error: slugError } = await client
      .from('inventory')
      .select('id')
      .eq('slug', slug)
      .maybeSingle()
    if (slugError) throw new Error(`检查 slug 唯一性失败: ${slugError.message}`)
    if (duplicate) slug = `${slug}-${id.slice(0, 8)}`
  }

  const bucket = client.storage.from(inventoryImageBucket)
  if (media) {
    const upload = await bucket.upload(media.key, media.buffer, {
      contentType: media.contentType,
      upsert: false,
    })
    if (upload.error) {
      throw new Error(`主图上传至私有桶失败: ${upload.error.message}（若桶尚未创建，请先应用 20261105120000 迁移）`)
    }
  }

  const previousImageKey = media ? inventoryImageKey(existingRecord?.images?.[0] ?? null) : null
  const dbPayload = {
    ...result.payload,
    slug,
    images: media ? [media.publicPath] : (result.payload.images.length ? result.payload.images : (existingRecord?.images ?? [])),
    status: 'draft' as const,
  }

  const writeResult = existingRecord
    ? await client.from('inventory').update(dbPayload).eq('id', id).eq('status', 'draft').select('id')
    : await client.from('inventory').insert({ ...dbPayload, id }).select('id')

  const missingDraftMatch = Boolean(existingRecord && !writeResult.error && (!writeResult.data || writeResult.data.length === 0))

  if (writeResult.error || missingDraftMatch) {
    if (media) {
      const cleanup = await bucket.remove([media.key])
      if (cleanup.error) {
        console.warn(`[Cleanup Warning] 新上传图片 ${media.key} 回滚删除失败: ${cleanup.error.message}`)
      }
    }
    if (missingDraftMatch) {
      throw new Error(`并发安全拦截：记录 ${id} 状态已变更（不再是 draft），已取消覆盖并回滚新上传主图。`)
    }
    throw new Error(`写入 Supabase draft 失败: ${writeResult.error?.message ?? '未知错误'}`)
  }

  if (previousImageKey && previousImageKey !== media?.key) {
    const oldCleanup = await bucket.remove([previousImageKey])
    if (oldCleanup.error) {
      console.warn(`[Cleanup Warning] 旧主图 ${previousImageKey} 清理失败（草稿已正常保存）: ${oldCleanup.error.message}`)
    }
  }

  const broadcasts = generateChannelBroadcasts(dbPayload, slug, publicSiteUrl)
  console.log('\n=== Draft Saved Successfully ===')
  console.log(`Draft ID: ${id}`)
  console.log(`Slug: ${slug}`)
  console.log(`Status: draft (human publish required)`)
  console.log(`Admin Preview & Publish URL (Prod): ${publicSiteUrl}/admin/edit/${id}`)
  if (adminBaseUrl !== publicSiteUrl) {
    console.log(`Admin Preview & Publish URL (Local): ${adminBaseUrl}/admin/edit/${id}`)
  }
  console.log('\n--- Telegram Channel Copy (Ready after Publish) ---\n' + broadcasts.telegram)
  console.log('\n--- WhatsApp Broadcast Copy (Ready after Publish) ---\n' + broadcasts.whatsapp)
}

main().catch((error: unknown) => {
  console.error(`\n[Intake Error] ${error instanceof Error ? error.message : String(error)}`)
  process.exit(1)
})
