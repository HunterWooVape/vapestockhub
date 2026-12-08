import sharp from 'sharp'

export const PACKSHOT_STANDARD = {
  size: 1200,
  maxBytes: 115 * 1024, // Target <= 115 KB (safely under 120 KB SOP ceiling and 2 MB bucket cap)
  fillRatio: 0.78,
} as const

export type PackshotSkin = 'dark-studio' | 'transparent'

export interface CutoutOptions {
  /** Minimum RGB channel value considered near-white background (default 244). */
  bgThreshold?: number
  /** Max RGB channel spread considered neutral/achromatic background (default 14). */
  chromaThreshold?: number
  /** Skip BFS flood-fill when source already has clean alpha borders (auto-detected by default). */
  forcePreserveAlpha?: boolean
}

export interface ProductCutoutResult {
  pngBuffer: Buffer
  width: number
  height: number
  bottomWidthRatio: number
  bgRemovedRatio: number
  usedExistingAlpha: boolean
}

export interface PackshotRenderOptions extends CutoutOptions {
  skin?: PackshotSkin
  size?: number
  maxBytes?: number
  fillRatio?: number
}

/**
 * Extracts a clean, tightly-cropped transparent PNG cutout from a product photo
 * on a white/light studio background (or preserves existing transparent alpha).
 */
export async function extractProductCutout(
  input: Buffer,
  options: CutoutOptions = {}
): Promise<ProductCutoutResult> {
  const bgThreshold = options.bgThreshold ?? 244
  const chromaThreshold = options.chromaThreshold ?? 14

  const { data, info } = await sharp(input)
    .rotate()
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true })

  const w = info.width
  const h = info.height
  const totalPixels = w * h

  let borderPixels = 0
  let transparentBorderPixels = 0
  for (let x = 0; x < w; x++) {
    borderPixels += 2
    if (data[x * 4 + 3] < 20) transparentBorderPixels++
    if (data[((h - 1) * w + x) * 4 + 3] < 20) transparentBorderPixels++
  }
  for (let y = 1; y < h - 1; y++) {
    borderPixels += 2
    if (data[y * w * 4 + 3] < 20) transparentBorderPixels++
    if (data[(y * w + (w - 1)) * 4 + 3] < 20) transparentBorderPixels++
  }
  const borderTransparentRatio = transparentBorderPixels / Math.max(1, borderPixels)
  const usedExistingAlpha = Boolean(options.forcePreserveAlpha || borderTransparentRatio >= 0.85)

  const out = Buffer.from(data)
  let bgRemovedCount = 0

  if (usedExistingAlpha) {
    for (let i = 0; i < totalPixels; i++) {
      if (out[i * 4 + 3] < 20) bgRemovedCount++
    }
  } else {
    const visited = new Uint8Array(totalPixels)
    const isBg = new Uint8Array(totalPixels)

    const isNearWhite = (idx: number): boolean => {
      const p = idx * 4
      const r = data[p]
      const g = data[p + 1]
      const b = data[p + 2]
      const a = data[p + 3]
      if (a < 20) return true
      const minC = Math.min(r, g, b)
      const maxC = Math.max(r, g, b)
      return minC >= bgThreshold && maxC - minC <= chromaThreshold
    }

    const queue = new Int32Array(totalPixels)
    let head = 0
    let tail = 0

    const trySeed = (x: number, y: number) => {
      const idx = y * w + x
      if (visited[idx]) return
      if (isNearWhite(idx)) {
        visited[idx] = 1
        isBg[idx] = 1
        queue[tail++] = idx
      }
    }

    for (let x = 0; x < w; x++) {
      trySeed(x, 0)
      trySeed(x, h - 1)
    }
    for (let y = 0; y < h; y++) {
      trySeed(0, y)
      trySeed(w - 1, y)
    }

    while (head < tail) {
      const idx = queue[head++]
      const x = idx % w
      const y = (idx - x) / w

      if (x > 0) {
        const n = idx - 1
        if (!visited[n]) {
          visited[n] = 1
          if (isNearWhite(n)) {
            isBg[n] = 1
            queue[tail++] = n
          }
        }
      }
      if (x + 1 < w) {
        const n = idx + 1
        if (!visited[n]) {
          visited[n] = 1
          if (isNearWhite(n)) {
            isBg[n] = 1
            queue[tail++] = n
          }
        }
      }
      if (y > 0) {
        const n = idx - w
        if (!visited[n]) {
          visited[n] = 1
          if (isNearWhite(n)) {
            isBg[n] = 1
            queue[tail++] = n
          }
        }
      }
      if (y + 1 < h) {
        const n = idx + w
        if (!visited[n]) {
          visited[n] = 1
          if (isNearWhite(n)) {
            isBg[n] = 1
            queue[tail++] = n
          }
        }
      }
    }

    bgRemovedCount = tail

    for (let i = 0; i < totalPixels; i++) {
      if (isBg[i]) out[i * 4 + 3] = 0
    }

    // 1px anti-halo fringe softening so white edges do not glow on dark studio backgrounds
    const edgeSoften = new Uint8Array(totalPixels)
    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        const idx = y * w + x
        if (isBg[idx]) continue
        let bgCount = 0
        if (isBg[idx - 1]) bgCount++
        if (isBg[idx + 1]) bgCount++
        if (isBg[idx - w]) bgCount++
        if (isBg[idx + w]) bgCount++
        if (bgCount > 0) edgeSoften[idx] = bgCount
      }
    }

    for (let i = 0; i < totalPixels; i++) {
      const bgNeighbors = edgeSoften[i]
      if (bgNeighbors > 0) {
        const p = i * 4
        const r = out[p]
        const g = out[p + 1]
        const b = out[p + 2]
        const luma = 0.299 * r + 0.587 * g + 0.114 * b
        const maxC = Math.max(r, g, b)
        const minC = Math.min(r, g, b)
        if (luma > 218 && maxC - minC < 24) {
          const factor = Math.max(0, Math.min(1, (246 - luma) / 28))
          out[p + 3] = Math.round(out[p + 3] * factor * (bgNeighbors >= 3 ? 0.5 : 0.78))
        } else {
          out[p + 3] = Math.round(out[p + 3] * (bgNeighbors >= 3 ? 0.75 : 0.92))
        }
      }
    }
  }

  let minX = w
  let maxX = -1
  let minY = h
  let maxY = -1
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (out[(y * w + x) * 4 + 3] > 24) {
        if (x < minX) minX = x
        if (x > maxX) maxX = x
        if (y < minY) minY = y
        if (y > maxY) maxY = y
      }
    }
  }

  if (maxX < minX || maxY < minY) {
    minX = 0
    minY = 0
    maxX = w - 1
    maxY = h - 1
  }

  const cropW = Math.max(1, maxX - minX + 1)
  const cropH = Math.max(1, maxY - minY + 1)

  const bottomBandTop = Math.max(minY, maxY - Math.round(cropH * 0.12))
  let bMinX = maxX
  let bMaxX = minX
  for (let y = bottomBandTop; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      if (out[(y * w + x) * 4 + 3] > 40) {
        if (x < bMinX) bMinX = x
        if (x > bMaxX) bMaxX = x
      }
    }
  }
  const bottomWidthRatio =
    bMaxX >= bMinX ? Math.max(0.35, Math.min(1.0, (bMaxX - bMinX + 1) / cropW)) : 0.6

  const pngBuffer = await sharp(out, {
    raw: { width: w, height: h, channels: 4 },
  })
    .extract({ left: minX, top: minY, width: cropW, height: cropH })
    .png({ compressionLevel: 8 })
    .toBuffer()

  return {
    pngBuffer,
    width: cropW,
    height: cropH,
    bottomWidthRatio,
    bgRemovedRatio: bgRemovedCount / Math.max(1, totalPixels),
    usedExistingAlpha,
  }
}

/**
 * VapeStockHub Signature Backdrop — Dark Clearance Studio
 * Deep charcoal spotlight (#182433 -> #0D141E -> #080C11) + subtle trading-desk grid
 * + teal (#22C7A9) precision registration hairlines + soft teal floor reflection + dual-layer shadow.
 */
export function buildDarkStudioBackdropSvg(
  size: number,
  shadowCx: number,
  shadowCy: number,
  shadowRx: number,
  shadowRy: number
): string {
  const step = Math.round(size / 20) // 60px grid on 1200x1200
  const m = Math.round(size * 0.045)
  const tick = Math.round(size * 0.018)

  return `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <radialGradient id="darkBg" cx="50%" cy="42%" r="68%">
        <stop offset="0%" stop-color="#1A2636"/>
        <stop offset="56%" stop-color="#0E1520"/>
        <stop offset="100%" stop-color="#070B10"/>
      </radialGradient>
      <pattern id="deskGrid" width="${step}" height="${step}" patternUnits="userSpaceOnUse">
        <path d="M ${step} 0 L 0 0 0 ${step}" fill="none" stroke="#CBD5E1" stroke-width="1" stroke-opacity="0.06"/>
      </pattern>
      <radialGradient id="gridMaskGrad" cx="50%" cy="48%" r="54%">
        <stop offset="0%" stop-color="white" stop-opacity="0.95"/>
        <stop offset="70%" stop-color="white" stop-opacity="0.45"/>
        <stop offset="100%" stop-color="white" stop-opacity="0.04"/>
      </radialGradient>
      <mask id="gridMask">
        <rect width="${size}" height="${size}" fill="url(#gridMaskGrad)"/>
      </mask>
      <radialGradient id="tealRim" cx="50%" cy="84%" r="44%">
        <stop offset="0%" stop-color="#22C7A9" stop-opacity="0.14"/>
        <stop offset="60%" stop-color="#22C7A9" stop-opacity="0.04"/>
        <stop offset="100%" stop-color="#22C7A9" stop-opacity="0"/>
      </radialGradient>
      <radialGradient id="topKeyLight" cx="50%" cy="18%" r="48%">
        <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.06"/>
        <stop offset="100%" stop-color="#FFFFFF" stop-opacity="0"/>
      </radialGradient>
      <filter id="blurWide" x="-40%" y="-80%" width="180%" height="260%">
        <feGaussianBlur stdDeviation="${Math.round(size * 0.024)}"/>
      </filter>
      <filter id="blurTight" x="-40%" y="-80%" width="180%" height="260%">
        <feGaussianBlur stdDeviation="${Math.round(size * 0.008)}"/>
      </filter>
    </defs>
    <rect width="${size}" height="${size}" fill="url(#darkBg)"/>
    <rect width="${size}" height="${size}" fill="url(#deskGrid)" mask="url(#gridMask)"/>
    <rect width="${size}" height="${size}" fill="url(#topKeyLight)"/>
    <rect width="${size}" height="${size}" fill="url(#tealRim)"/>
    <g stroke="#22C7A9" stroke-opacity="0.28" stroke-width="1.8" fill="none">
      <path d="M ${m} ${m + tick} L ${m} ${m} L ${m + tick} ${m}"/>
      <path d="M ${size - m - tick} ${m} L ${size - m} ${m} L ${size - m} ${m + tick}"/>
      <path d="M ${m} ${size - m - tick} L ${m} ${size - m} L ${m + tick} ${size - m}"/>
      <path d="M ${size - m - tick} ${size - m} L ${size - m} ${size - m} L ${size - m} ${size - m - tick}"/>
    </g>
    <rect x="${m + 12}" y="${m - 2}" width="${Math.round(size * 0.028)}" height="4" rx="2" fill="#22C7A9" fill-opacity="0.85"/>
    <ellipse cx="${shadowCx}" cy="${shadowCy + Math.round(size * 0.012)}" rx="${Math.round(shadowRx * 1.42)}" ry="${Math.round(shadowRy * 1.95)}" fill="#000000" fill-opacity="0.48" filter="url(#blurWide)"/>
    <ellipse cx="${shadowCx}" cy="${shadowCy}" rx="${Math.round(shadowRx * 0.92)}" ry="${Math.round(shadowRy * 0.85)}" fill="#000000" fill-opacity="0.72" filter="url(#blurTight)"/>
  </svg>`
}

async function encodeAdaptiveWebp(pipeline: sharp.Sharp, maxBytes: number): Promise<Buffer> {
  const qualities = [86, 80, 74, 68, 62, 56]
  let lastBuf: Buffer | null = null
  for (const quality of qualities) {
    const buf = await pipeline.clone().webp({ quality, effort: 5 }).toBuffer()
    lastBuf = buf
    if (buf.length <= maxBytes) return buf
  }
  return lastBuf!
}

export async function renderPackshotFromCutout(
  cutout: Pick<ProductCutoutResult, 'pngBuffer' | 'width' | 'height' | 'bottomWidthRatio'>,
  options: Pick<PackshotRenderOptions, 'skin' | 'size' | 'maxBytes' | 'fillRatio'> = {}
): Promise<Buffer> {
  const skin: PackshotSkin = options.skin ?? 'dark-studio'
  const size = options.size ?? PACKSHOT_STANDARD.size
  const maxBytes = options.maxBytes ?? PACKSHOT_STANDARD.maxBytes
  const fillRatio = options.fillRatio ?? PACKSHOT_STANDARD.fillRatio

  const maxContent = Math.round(size * fillRatio)
  const scale = Math.min(maxContent / cutout.width, maxContent / cutout.height)
  const targetW = Math.max(1, Math.round(cutout.width * scale))
  const targetH = Math.max(1, Math.round(cutout.height * scale))

  const resizedCutout = await sharp(cutout.pngBuffer)
    .resize(targetW, targetH, { kernel: sharp.kernel.lanczos3 })
    .png()
    .toBuffer()

  if (skin === 'transparent') {
    const transparentStage = sharp({
      create: {
        width: size,
        height: size,
        channels: 4,
        background: { r: 0, g: 0, b: 0, alpha: 0 },
      },
    }).composite([{ input: resizedCutout, gravity: 'center' }])
    return encodeAdaptiveWebp(transparentStage, maxBytes)
  }

  const left = Math.round((size - targetW) / 2)
  const top = Math.round((size - targetH) / 2 - size * 0.016)
  const bottomY = top + targetH

  const shadowCx = Math.round(size / 2)
  const shadowCy = bottomY - Math.round(size * 0.004)
  const shadowRx = Math.max(
    Math.round(size * 0.1),
    Math.round(targetW * cutout.bottomWidthRatio * 0.54)
  )
  const shadowRy = Math.round(size * 0.022)

  const svg = buildDarkStudioBackdropSvg(size, shadowCx, shadowCy, shadowRx, shadowRy)
  const stage = sharp(Buffer.from(svg)).composite([{ input: resizedCutout, left, top }])
  return encodeAdaptiveWebp(stage, maxBytes)
}

export async function normalizePackshotBuffer(
  input: Buffer,
  options: PackshotRenderOptions = {}
): Promise<{ webpBuffer: Buffer; cutout: ProductCutoutResult }> {
  const cutout = await extractProductCutout(input, options)
  const webpBuffer = await renderPackshotFromCutout(cutout, options)
  return { webpBuffer, cutout }
}
