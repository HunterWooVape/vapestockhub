'use client'

import { useActionState, useEffect, useRef, useState, type ReactNode } from 'react'
import { Plus, Trash2, X } from 'lucide-react'
import Image from 'next/image'
import { isPlaceholderInventoryImage, productTypeOptions, formatInventoryStatusLabel } from '@/lib/admin-inventory'
import { isStudioPackshotImage, type InventoryRecord } from '@/lib/inventory'
import { buildInventoryBreakdown } from '@/lib/inventory-detail'
import { inventoryPublishIssues, readInventoryEntry } from '@/lib/inventory-entry'
import { entryPasteFields, readEntryPaste } from '@/lib/inventory-entry-paste'
import { inventoryImageMaxBytes, isInventoryImageType } from '@/lib/inventory-main-image'
import { publicInventoryPreview } from '@/lib/inventory-public-fields'
import { recommendInventoryTitles, stockTotal, type ProductParameter, type StockRow } from '@/lib/stock-entry'
import { saveInventoryEntry } from '@/app/admin/inventory/actions'
import InventoryEntryPaste from './InventoryEntryPaste'
import InventoryEntryPreview from './InventoryEntryPreview'
import StockIntake from './StockIntake'

const input =
  'w-full min-w-0 rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-teal-DEFAULT'
const secondary =
  'rounded-lg border border-border bg-background px-3 py-2 text-sm hover:border-teal-DEFAULT focus-visible:ring-2 focus-visible:ring-teal-DEFAULT disabled:opacity-50'
const primary =
  'rounded-lg bg-teal-DEFAULT px-4 py-2 text-sm font-semibold text-background hover:bg-teal-hover disabled:opacity-50'

const typeLabels: Record<string, string> = {
  'Disposable Vape': '一次性设备',
  'Vape Kit': '套装',
  'Pod System': '换弹设备',
  'Pod Kit': '换弹套装',
  Pod: '烟弹',
  'E-liquid': '烟油',
  Device: '设备',
  Accessory: '配件',
  Other: '其他',
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block min-w-0 space-y-1.5 text-sm">
      <span className="text-xs font-medium text-muted">{label}</span>
      {children}
    </label>
  )
}

function Section({ title, children, id }: { title: string; children: ReactNode; id: string }) {
  return (
    <section
      id={id}
      className="scroll-mt-24 space-y-4 rounded-xl border border-border bg-surface p-5 sm:p-6"
    >
      <h2 className="border-b border-border pb-3 text-base font-semibold">{title}</h2>
      {children}
    </section>
  )
}

function initialRows(item?: InventoryRecord | null): StockRow[] {
  if (!item) return []
  if (item.entry_version === 1) return item.stock_rows ?? []
  const breakdown = buildInventoryBreakdown(item)
  return (
    breakdown?.rows.flatMap((row) =>
      row.quantities.flatMap((quantity, index) =>
        quantity === null
          ? []
          : [
              {
                flavor: row.label,
                quantity,
                configuration:
                  breakdown.configurations.length > 1 ? breakdown.configurations[index].label : '',
                nicotine: '',
              },
            ]
      )
    ) ?? []
  )
}

export default function InventoryEntryForm({
  item,
  isAdmin,
  knownBrands = [],
  returnTo = '',
}: {
  item?: InventoryRecord | null
  isAdmin: boolean
  knownBrands?: string[]
  returnTo?: string
}) {
  const [state, action, pending] = useActionState(saveInventoryEntry, { errors: [] })
  const form = useRef<HTMLFormElement>(null)
  const [title, setTitle] = useState(item?.title ?? '')
  const [rows, setRows] = useState<StockRow[]>(() => initialRows(item))
  const [quantity, setQuantity] = useState(item?.quantity == null ? '' : String(item.quantity))
  const [price, setPrice] = useState(item?.price && item.price > 0 ? String(item.price) : '')
  const [moq, setMoq] = useState(item?.moq != null && item.moq > 0 ? String(item.moq) : '')
  const [contactVisibility, setContactVisibility] = useState<'public' | 'contact_required'>(
    item?.contact_visibility ?? 'contact_required'
  )
  const [moqPublic, setMoqPublic] = useState(item ? item.moq_public !== false : false)
  const [stockMode, setStockMode] = useState<'detailed' | 'on_request'>(
    item?.stock_mode ?? 'detailed'
  )
  const [parameters, setParameters] = useState<ProductParameter[]>(item?.product_parameters ?? [])
  const [titles, setTitles] = useState<string[]>([])
  const [preview, setPreview] = useState<InventoryRecord | null>(null)
  const [previewMobile, setPreviewMobile] = useState(false)
  const [localError, setLocalError] = useState('')
  const [mainImageUrl, setMainImageUrl] = useState('')
  const previewButton = useRef<HTMLButtonElement>(null)
  const dialog = useRef<HTMLDialogElement>(null)
  const legacy = item && item.entry_version !== 1 ? buildInventoryBreakdown(item) : null
  const notes = item?.entry_version === 1 ? item.stock_notes ?? '' : legacy?.notes ?? item?.description ?? ''

  const storedImageSrc = item?.images?.[0] ?? ''
  const displayedImageSrc = mainImageUrl || storedImageSrc
  const hasRealDisplayedImage = Boolean(
    displayedImageSrc && !isPlaceholderInventoryImage(displayedImageSrc)
  )
  const studioPackshot = Boolean(
    hasRealDisplayedImage && !mainImageUrl && isStudioPackshotImage(displayedImageSrc)
  )

  useEffect(() => {
    if (preview) {
      dialog.current?.showModal()
      document.body.style.overflow = 'hidden'
    }
    return () => {
      document.body.style.overflow = ''
    }
  }, [preview])

  useEffect(
    () => () => {
      if (mainImageUrl) URL.revokeObjectURL(mainImageUrl)
    },
    [mainImageUrl]
  )

  function conflicts(packet: ReturnType<typeof readEntryPaste>, apply = false, replace = false) {
    if (!form.current) return []
    const found: string[] = []
    if (packet.stockMode) {
      const conflict =
        packet.stockMode !== stockMode && Boolean(item || rows.length || quantity !== '')
      if (conflict) found.push('库存模式')
      if (apply && (!conflict || replace)) setStockMode(packet.stockMode)
    }
    for (const [key, value] of packet.fields) {
      const field = form.current.elements.namedItem(key) as
        | HTMLInputElement
        | HTMLSelectElement
        | HTMLTextAreaElement
        | null
      if (!field) continue
      const conflict = Boolean(field.value && field.value !== value)
      if (conflict) found.push(entryPasteFields[key][0])
      if (apply && (!conflict || replace)) {
        if (key === 'title') setTitle(value)
        else field.value = value
      }
    }
    if (packet.rows.length) {
      const conflict =
        (rows.length > 0 && JSON.stringify(rows) !== JSON.stringify(packet.rows)) ||
        (quantity !== '' && Number(quantity) !== packet.total)
      if (conflict) found.push('库存明细与总量')
      if (apply && (!conflict || replace)) {
        setRows(packet.rows)
        setQuantity(String(packet.total))
      }
    }
    if (packet.parameters.length) {
      const conflict =
        parameters.length > 0 && JSON.stringify(parameters) !== JSON.stringify(packet.parameters)
      if (conflict) found.push('补充参数')
      if (apply && (!conflict || replace)) setParameters(packet.parameters)
    }
    return found
  }

  const hasRowTotalMismatch = rows.length > 0 && Number(quantity) !== stockTotal(rows)
  const hasOnRequestCarryover =
    stockMode === 'on_request' &&
    Boolean(
      rows.length > 0 ||
        quantity !== '' ||
        price !== '' ||
        moq !== '' ||
        contactVisibility === 'public' ||
        moqPublic
    )

  function clearOnRequestCarryover() {
    setRows([])
    setQuantity('')
    setPrice('')
    setMoq('')
    setContactVisibility('contact_required')
    setMoqPublic(false)
    setLocalError('')
  }

  function closePreview() {
    dialog.current?.close()
    setPreview(null)
    previewButton.current?.focus()
  }

  function recommend() {
    if (!form.current) return
    const values = new FormData(form.current)
    const read = (key: string) => String(values.get(key) ?? '')
    setTitles(
      recommendInventoryTitles({
        brand: read('brand'),
        model: read('model_name'),
        productType: read('product_type'),
        puff: read('puff'),
        eLiquid: read('e_liquid'),
        nicotine: read('nicotine'),
        highlight: read('product_highlight'),
      })
    )
  }

  function openPreview() {
    if (!form.current) return
    try {
      const values = readInventoryEntry(new FormData(form.current), item)
      if (mainImageUrl) values.images = [mainImageUrl]
      const now = new Date().toISOString()
      setPreview(
        publicInventoryPreview({
          ...values,
          id: item?.id ?? 'preview',
          slug: values.slug || 'preview',
          status: item?.status === 'sold' ? 'sold' : 'active',
          created_at: item?.created_at ?? now,
          updated_at: now,
        })
      )
      setLocalError('')
    } catch (error) {
      setLocalError(error instanceof SyntaxError ? '请检查明细数据。' : (error as Error).message)
    }
  }

  function editRow(index: number, field: keyof StockRow, value: string) {
    setRows((current) =>
      current.map((row, rowIndex) =>
        rowIndex === index
          ? {
              ...row,
              [field]: field === 'quantity' ? (value === '' ? NaN : Number(value)) : value,
            }
          : row
      )
    )
  }

  const stockTableContent = (
    <>
      <StockIntake
        onApply={(nextRows) => {
          setRows(nextRows)
          setQuantity(String(stockTotal(nextRows)))
        }}
        hasRows={rows.length > 0}
      />
      {rows.length > 0 && (
        <div className="overflow-x-auto rounded-lg border border-border">
          <table className="w-full min-w-[590px] text-left text-xs">
            <thead className="bg-background text-muted">
              <tr>
                {['口味', '规格／配置', '浓度', '数量', ''].map((value, index) => (
                  <th key={index} className="px-3 py-2.5 font-medium">
                    {value}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, index) => (
                <tr key={index} className="border-t border-border">
                  <td className="w-[30%] p-2">
                    <input
                      aria-label={`口味 ${index + 1}`}
                      value={row.flavor}
                      onChange={(event) => editRow(index, 'flavor', event.target.value)}
                      className={input}
                    />
                  </td>
                  <td className="w-[25%] p-2">
                    <input
                      aria-label={`规格 ${index + 1}`}
                      value={row.configuration}
                      onChange={(event) => editRow(index, 'configuration', event.target.value)}
                      className={input}
                    />
                  </td>
                  <td className="w-[18%] p-2">
                    <input
                      aria-label={`浓度 ${index + 1}`}
                      value={row.nicotine}
                      onChange={(event) => editRow(index, 'nicotine', event.target.value)}
                      className={input}
                    />
                  </td>
                  <td className="p-2">
                    <input
                      aria-label={`数量 ${index + 1}`}
                      type="number"
                      min="0"
                      step="1"
                      value={Number.isFinite(row.quantity) ? row.quantity : ''}
                      onChange={(event) => editRow(index, 'quantity', event.target.value)}
                      className={input}
                    />
                  </td>
                  <td className="p-2">
                    <button
                      type="button"
                      aria-label={`删除明细 ${index + 1}`}
                      onClick={() => setRows((current) => current.filter((_, i) => i !== index))}
                      className={secondary}
                    >
                      <Trash2 size={14} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() =>
            setRows((current) => [
              ...current,
              { flavor: '', configuration: '', nicotine: '', quantity: 0 },
            ])
          }
          className={`${secondary} inline-flex items-center gap-2`}
        >
          <Plus size={15} />
          添加明细
        </button>
        {rows.length > 0 && (
          <>
            <span className="text-sm tabular-nums">
              明细合计{' '}
              {Number.isFinite(stockTotal(rows)) ? stockTotal(rows).toLocaleString() : '待补齐'}
            </span>
            <button
              type="button"
              onClick={() => setQuantity(String(stockTotal(rows)))}
              disabled={!Number.isFinite(stockTotal(rows))}
              className={secondary}
            >
              同步总量
            </button>
          </>
        )}
      </div>
      {hasRowTotalMismatch && (
        <p role="status" className="text-xs font-medium text-amber-300">
          明细合计与总量不一致，请同步总量后保存。
        </p>
      )}
    </>
  )

  return (
    <>
      <form
        ref={form}
        action={action}
        className="space-y-5"
        onReset={(event) => event.preventDefault()}
        onSubmit={() => setLocalError('')}
      >
        <input type="hidden" name="id" value={item?.id ?? ''} />
        <input type="hidden" name="return_to" value={returnTo} />
        <input type="hidden" name="slug" value={item?.slug ?? ''} />
        <input type="hidden" name="image_url" value={storedImageSrc} />
        <input type="hidden" name="stock_mode" value={stockMode} />
        <input type="hidden" name="stock_rows" value={JSON.stringify(rows)} />
        <input type="hidden" name="product_parameters" value={JSON.stringify(parameters)} />

        {(state.errors.length > 0 || localError) && (
          <div
            role="alert"
            className="rounded-xl border border-red-400/40 bg-red-400/5 p-4 text-sm text-red-200"
          >
            <ul className="space-y-1">
              {[...state.errors, ...(localError ? [localError] : [])].map((error) => (
                <li key={error}>{error}</li>
              ))}
            </ul>
          </div>
        )}

        <Section title="核心产品与主图" id="product-data">
          <InventoryEntryPaste
            getConflicts={conflicts}
            onApply={(packet, replace) => {
              conflicts(packet, true, replace)
            }}
          />

          <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
            <div className="w-full shrink-0 space-y-2.5 sm:w-52">
              <div className="relative aspect-square w-44 overflow-hidden rounded-xl border border-border bg-[#0B111A] sm:w-52">
                {displayedImageSrc ? (
                  <Image
                    unoptimized
                    src={displayedImageSrc}
                    alt={title || '主图预览'}
                    fill
                    sizes="208px"
                    className={studioPackshot ? 'object-cover' : 'object-contain p-3'}
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-xs text-muted">
                    暂无主图
                  </div>
                )}
              </div>

              <label className="block space-y-1 text-xs">
                <span className="font-medium text-muted">替换主图（JPG / PNG / WebP ≤ 2MB）</span>
                <input
                  name="main_image"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="block w-full text-xs text-muted file:mr-2.5 file:cursor-pointer file:rounded-lg file:border file:border-border file:bg-background file:px-2.5 file:py-1.5 file:text-xs file:font-medium file:text-foreground hover:file:border-teal-DEFAULT"
                  onChange={(event) => {
                    const file = event.currentTarget.files?.[0] ?? null
                    if (
                      file &&
                      (!isInventoryImageType(file.type) || file.size > inventoryImageMaxBytes)
                    ) {
                      event.currentTarget.value = ''
                      setMainImageUrl('')
                      setLocalError('主图须为 2 MB 以内的 JPG、PNG 或 WebP。')
                    } else {
                      setMainImageUrl(file ? URL.createObjectURL(file) : '')
                      setLocalError('')
                    }
                  }}
                />
              </label>
            </div>

            <div className="min-w-0 flex-1 space-y-4">
              <div className="grid gap-3 sm:grid-cols-3">
                <Field label="品牌">
                  <input
                    name="brand"
                    list="entry-brands"
                    defaultValue={item?.brand ?? ''}
                    className={input}
                  />
                </Field>
                <Field label="型号">
                  <input
                    name="model_name"
                    defaultValue={item?.model_name ?? ''}
                    className={input}
                  />
                </Field>
                <Field label="产品类型">
                  <select
                    name="product_type"
                    defaultValue={item?.product_type ?? ''}
                    className={input}
                  >
                    <option value="">请选择</option>
                    {(item?.product_type &&
                    !productTypeOptions.includes(
                      item.product_type as (typeof productTypeOptions)[number]
                    )
                      ? [item.product_type, ...productTypeOptions]
                      : productTypeOptions
                    ).map((type) => (
                      <option key={type} value={type}>
                        {typeLabels[type] ?? type}
                      </option>
                    ))}
                  </select>
                </Field>
              </div>

              <div className="space-y-2">
                <div className="flex items-end gap-2">
                  <div className="min-w-0 flex-1">
                    <Field label="标题">
                      <input
                        name="title"
                        value={title}
                        onChange={(event) => setTitle(event.target.value)}
                        className={input}
                      />
                    </Field>
                  </div>
                  <button type="button" onClick={recommend} className={`${secondary} shrink-0`}>
                    推荐标题
                  </button>
                </div>
                {titles.length > 0 && (
                  <div className="grid gap-1.5">
                    {titles.map((candidate) => (
                      <button
                        key={candidate}
                        type="button"
                        onClick={() => {
                          setTitle(candidate)
                          setTitles([])
                        }}
                        className="rounded-lg border border-border bg-background px-3 py-2 text-left text-xs hover:border-teal-DEFAULT"
                      >
                        {candidate}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <details className="rounded-lg border border-border bg-background/40 p-3.5">
                <summary className="cursor-pointer text-xs font-medium text-muted hover:text-foreground">
                  产品参数（口数 / 尼古丁 / 油仓 / 亮点）
                </summary>
                <div className="mt-3 space-y-3">
                  <div className="grid gap-3 sm:grid-cols-3">
                    <Field label="口数">
                      <input
                        name="puff"
                        type="number"
                        min="0"
                        step="1"
                        defaultValue={item?.puff ?? ''}
                        className={input}
                      />
                    </Field>
                    <Field label="尼古丁">
                      <input
                        name="nicotine"
                        defaultValue={item?.nicotine ?? ''}
                        className={input}
                      />
                    </Field>
                    <Field label="烟油容量">
                      <input
                        name="e_liquid"
                        defaultValue={item?.e_liquid ?? ''}
                        className={input}
                      />
                    </Field>
                  </div>
                  <Field label="产品亮点">
                    <input
                      name="product_highlight"
                      defaultValue={item?.product_highlight ?? ''}
                      className={input}
                    />
                  </Field>
                  {parameters.map((pair, index) => (
                    <div
                      key={index}
                      className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] gap-2"
                    >
                      <input
                        aria-label={`参数名称 ${index + 1}`}
                        value={pair.name}
                        onChange={(event) =>
                          setParameters((current) =>
                            current.map((value, i) =>
                              i === index ? { ...value, name: event.target.value } : value
                            )
                          )
                        }
                        placeholder="参数名称（英文）"
                        className={input}
                      />
                      <input
                        aria-label={`参数值 ${index + 1}`}
                        value={pair.value}
                        onChange={(event) =>
                          setParameters((current) =>
                            current.map((value, i) =>
                              i === index ? { ...value, value: event.target.value } : value
                            )
                          )
                        }
                        placeholder="参数值"
                        className={input}
                      />
                      <button
                        type="button"
                        aria-label={`删除参数 ${index + 1}`}
                        onClick={() =>
                          setParameters((current) => current.filter((_, i) => i !== index))
                        }
                        className={secondary}
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  ))}
                  <button
                    type="button"
                    disabled={parameters.length >= 40}
                    onClick={() =>
                      setParameters((current) => [...current, { name: '', value: '' }])
                    }
                    className={secondary}
                  >
                    添加参数
                  </button>
                </div>
              </details>
            </div>
          </div>
        </Section>

        <Section title="库存模式与仓位报价" id="stock-data">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs font-medium text-muted">库存模式</span>
            <div className="flex flex-wrap items-center gap-2">
              {hasOnRequestCarryover && (
                <button
                  type="button"
                  onClick={clearOnRequestCarryover}
                  className="rounded-md border border-amber-400/40 bg-amber-400/10 px-2.5 py-1 text-xs font-medium text-amber-200 hover:bg-amber-400/20"
                >
                  清空明细与公开报价
                </button>
              )}
              <div className="inline-flex rounded-lg border border-border bg-background p-1">
                <button
                  type="button"
                  aria-pressed={stockMode === 'detailed'}
                  onClick={() => setStockMode('detailed')}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                    stockMode === 'detailed'
                      ? 'bg-teal-DEFAULT text-background'
                      : 'text-muted hover:text-foreground'
                  }`}
                >
                  有库存明细 (detailed)
                </button>
                <button
                  type="button"
                  aria-pressed={stockMode === 'on_request'}
                  onClick={() => setStockMode('on_request')}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                    stockMode === 'on_request'
                      ? 'bg-sky-400 text-background'
                      : 'text-muted hover:text-foreground'
                  }`}
                >
                  库存需询问 (on_request)
                </button>
              </div>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Field label="仓库位置">
              <input
                name="warehouse_location"
                defaultValue={item?.warehouse_location ?? ''}
                className={input}
              />
            </Field>
            <Field label="库存总量">
              <input
                name="quantity"
                type="number"
                min="0"
                step="1"
                value={quantity}
                onChange={(event) => setQuantity(event.target.value)}
                className={input}
              />
            </Field>
            <Field label="单价（美元）">
              <input
                name="price"
                type="number"
                min="0.01"
                step="0.01"
                value={price}
                onChange={(event) => setPrice(event.target.value)}
                className={input}
              />
            </Field>
            <Field label="起订量（MOQ）">
              <input
                name="moq"
                type="number"
                min="1"
                step="1"
                value={moq}
                onChange={(event) => setMoq(event.target.value)}
                className={input}
              />
            </Field>
          </div>

          {stockMode === 'detailed' ? (
            <div className="space-y-4">{stockTableContent}</div>
          ) : (
            <div className="space-y-3">
              {hasRowTotalMismatch && (
                <div
                  role="status"
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-400/40 bg-amber-400/10 px-3 py-2 text-xs text-amber-200"
                >
                  <span>
                    当前仍有 {rows.length} 行口味明细（合计 {stockTotal(rows).toLocaleString()}），与总量不一致将无法保存。
                  </span>
                  <button
                    type="button"
                    onClick={() => setRows([])}
                    className="rounded border border-amber-400/40 px-2 py-0.5 font-medium hover:bg-amber-400/20"
                  >
                    仅清空明细
                  </button>
                </div>
              )}
              <details className="rounded-lg border border-border bg-background/40 p-3.5">
                <summary className="cursor-pointer text-xs font-medium text-muted hover:text-foreground">
                  口味明细表（on_request 模式下前台不公开）
                </summary>
                <div className="mt-3 space-y-4">{stockTableContent}</div>
              </details>
            </div>
          )}

          <Field label="公开库存说明">
            <textarea
              name="stock_notes"
              defaultValue={notes}
              className={`${input} min-h-28 whitespace-pre-wrap`}
              placeholder="英文公开说明（混款/箱规/起订条件）"
            />
          </Field>
        </Section>

        <Section title="发布设置" id="publish-settings">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="价格公开方式">
              <select
                name="contact_visibility"
                value={contactVisibility}
                onChange={(event) =>
                  setContactVisibility(
                    event.target.value === 'public' ? 'public' : 'contact_required'
                  )
                }
                className={input}
              >
                <option value="contact_required">控盘询价 (contact_required)</option>
                <option value="public">公开价格 (public)</option>
              </select>
            </Field>
            <Field label="库存状态">
              {isAdmin ? (
                <select
                  name="status"
                  defaultValue={item?.status ?? 'draft'}
                  className={input}
                >
                  {['draft', 'active', 'reserved', 'sold', 'expired']
                    .filter((value) => value !== 'active' || item?.status === 'active')
                    .map((status) => (
                      <option key={status} value={status}>
                        {formatInventoryStatusLabel(status as InventoryRecord['status'])}
                      </option>
                    ))}
                </select>
              ) : (
                <>
                  <input name="status" type="hidden" value={item?.status ?? 'draft'} />
                  <span className="block py-2 text-sm">
                    {formatInventoryStatusLabel(item?.status ?? 'draft')}
                  </span>
                </>
              )}
            </Field>
          </div>

          <div className="flex flex-wrap gap-x-6 gap-y-3 pt-1 text-sm">
            <label className="flex items-center gap-2">
              <input
                name="moq_public"
                type="checkbox"
                checked={moqPublic}
                onChange={(event) => setMoqPublic(event.target.checked)}
                className="accent-[#22C7A9]"
              />
              公开显示 MOQ
            </label>
            <label className="flex items-center gap-2">
              <input
                name="is_featured"
                type="checkbox"
                defaultChecked={item?.is_featured ?? false}
                className="accent-[#22C7A9]"
              />
              精选
            </label>
            <label className="flex items-center gap-2">
              <input
                name="is_urgent_clearance"
                type="checkbox"
                defaultChecked={item?.is_urgent_clearance ?? false}
                className="accent-[#22C7A9]"
              />
              紧急清仓
            </label>
          </div>
        </Section>

        <details className="rounded-xl border border-border bg-surface p-4">
          <summary className="cursor-pointer text-xs font-medium text-muted hover:text-foreground">
            低频与历史字段（市场 / 报价备注 / 日期 / 口味标签）
          </summary>
          <div className="mt-4 space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="口味标签（逗号分隔）">
                <input name="flavor" defaultValue={item?.flavor ?? ''} className={input} />
              </Field>
              <Field label="最近确认日期">
                <input
                  name="verified_date"
                  type="date"
                  defaultValue={item?.last_verified_at?.slice(0, 10) ?? ''}
                  className={input}
                />
              </Field>
              <Field label="生产时间">
                <input
                  name="production_date_text"
                  defaultValue={item?.production_date_text ?? ''}
                  className={input}
                />
              </Field>
              <Field label="目标市场（已弃用）">
                <input name="market" defaultValue={item?.market ?? ''} className={input} />
              </Field>
              <Field label="主推市场（逗号分隔，已弃用）">
                <input
                  name="featured_markets"
                  defaultValue={item?.featured_markets?.join(', ') ?? ''}
                  className={input}
                />
              </Field>
            </div>
            <Field label="市场限制说明">
              <textarea
                name="market_access_note"
                defaultValue={item?.market_access_note ?? ''}
                className={`${input} min-h-20`}
              />
            </Field>
            <Field label="报价备注">
              <textarea
                name="pricing_note"
                defaultValue={item?.pricing_note ?? ''}
                className={`${input} min-h-20`}
              />
            </Field>
          </div>
        </details>

        <div className="sticky bottom-3 z-20 flex flex-wrap items-center justify-end gap-3 rounded-xl border border-border bg-background/95 p-3 shadow-lg backdrop-blur-sm">
          <button ref={previewButton} type="button" onClick={openPreview} className={secondary}>
            预览详情页
          </button>
          <button type="submit" name="intent" value="save" disabled={pending} className={secondary}>
            {pending ? '正在保存…' : item?.status === 'active' ? '保存更新' : '保存草稿'}
          </button>
          {isAdmin && item?.status !== 'active' && (
            <button type="submit" name="intent" value="publish" disabled={pending} className={primary}>
              发布
            </button>
          )}
        </div>

        <datalist id="entry-brands">
          {knownBrands.map((brand) => (
            <option key={brand} value={brand} />
          ))}
        </datalist>
      </form>

      {preview && (
        <dialog
          ref={dialog}
          onCancel={closePreview}
          aria-label="前台详情预览"
          className="fixed inset-0 m-auto h-[94dvh] max-h-none w-[96vw] max-w-[1400px] rounded-xl border border-border bg-background p-0 text-foreground backdrop:bg-black/75"
        >
          <div className="sticky top-0 z-30 flex flex-wrap items-center justify-between gap-3 border-b border-border bg-surface px-4 py-3">
            <span className="text-sm font-semibold">前台预览</span>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setPreviewMobile(false)}
                className={`${secondary} ${!previewMobile ? 'text-teal-DEFAULT' : ''}`}
              >
                电脑
              </button>
              <button
                type="button"
                onClick={() => setPreviewMobile(true)}
                className={`${secondary} ${previewMobile ? 'text-teal-DEFAULT' : ''}`}
              >
                手机
              </button>
              <button
                type="button"
                aria-label="关闭预览"
                onClick={closePreview}
                className={secondary}
              >
                <X size={17} />
              </button>
            </div>
          </div>
          {inventoryPublishIssues(preview).length > 0 && (
            <div className="border-b border-border px-5 py-3 text-xs text-amber-300">
              待补齐：{inventoryPublishIssues(preview).join(' ')}
            </div>
          )}
          <InventoryEntryPreview item={preview} mobile={previewMobile} />
        </dialog>
      )}
    </>
  )
}
