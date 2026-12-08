import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'

import { normalizePackshotBuffer, PACKSHOT_STANDARD, type PackshotSkin } from '../src/lib/packshot-normalizer'

type CliOptions = {
  inputPath: string
  slug: string
  outputPath: string | null
  masterPath: string | null
  skin: PackshotSkin
  bgThreshold?: number
  chromaThreshold?: number
  forcePreserveAlpha: boolean
}

function parseArgs(argv: string[]): CliOptions {
  let inputPath = ''
  let slug = ''
  let outputPath: string | null = null
  let masterPath: string | null = null
  let skin: PackshotSkin = 'dark-studio'
  let bgThreshold: number | undefined
  let chromaThreshold: number | undefined
  let forcePreserveAlpha = false

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]
    if (arg === '--input' || arg === '-i') inputPath = argv[++i] ?? ''
    else if (arg === '--slug' || arg === '-s') slug = argv[++i] ?? ''
    else if (arg === '--output' || arg === '-o') outputPath = argv[++i] ?? null
    else if (arg === '--master') masterPath = argv[++i] ?? null
    else if (arg === '--skin') {
      const value = argv[++i]
      if (value !== 'dark-studio' && value !== 'transparent') {
        throw new Error(`Unsupported --skin: ${value} (expected dark-studio or transparent)`)
      }
      skin = value
    } else if (arg === '--bg-threshold') bgThreshold = Number(argv[++i])
    else if (arg === '--chroma-threshold') chromaThreshold = Number(argv[++i])
    else if (arg === '--preserve-alpha') forcePreserveAlpha = true
    else if (arg === '--help' || arg === '-h') {
      console.log(
        'Usage: npx tsx scripts/normalize-packshot.ts --input <raw-image> --slug <slug> [--output <out.webp>] [--skin dark-studio|transparent] [--bg-threshold 244] [--chroma-threshold 14]'
      )
      process.exit(0)
    } else {
      throw new Error(`Unknown option: ${arg}`)
    }
  }

  if (!inputPath) throw new Error('Missing --input <raw-image>')
  if (!slug && !outputPath) throw new Error('Provide --slug <slug> or --output <path>')
  if (slug && !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
    throw new Error('Slug must be lowercase letters, numbers, and hyphens.')
  }

  return { inputPath, slug, outputPath, masterPath, skin, bgThreshold, chromaThreshold, forcePreserveAlpha }
}

async function main() {
  const opts = parseArgs(process.argv.slice(2))
  const resolvedInput = path.resolve(opts.inputPath)
  const resolvedOutput = path.resolve(
    opts.outputPath ?? path.join('.local/inventory-reference/main-images', `${opts.slug}.webp`)
  )
  const resolvedMaster = path.resolve(
    opts.masterPath ?? path.join('.local/inventory-reference/masters', `${opts.slug || path.parse(resolvedOutput).name}.png`)
  )

  const rawBuffer = readFileSync(resolvedInput)
  const { webpBuffer, cutout } = await normalizePackshotBuffer(rawBuffer, {
    skin: opts.skin,
    bgThreshold: opts.bgThreshold,
    chromaThreshold: opts.chromaThreshold,
    forcePreserveAlpha: opts.forcePreserveAlpha,
  })

  mkdirSync(path.dirname(resolvedMaster), { recursive: true })
  mkdirSync(path.dirname(resolvedOutput), { recursive: true })
  writeFileSync(resolvedMaster, cutout.pngBuffer)
  writeFileSync(resolvedOutput, webpBuffer)

  console.log('=== VapeStockHub Dark Studio Packshot Normalized ===')
  console.log(`Source: ${resolvedInput}`)
  console.log(`Cutout Master: ${resolvedMaster} (${cutout.width}x${cutout.height}, alpha=${cutout.usedExistingAlpha ? 'preserved' : `bg-removed ${(cutout.bgRemovedRatio * 100).toFixed(1)}%`})`)
  console.log(`Rendered WebP: ${resolvedOutput} (${PACKSHOT_STANDARD.size}x${PACKSHOT_STANDARD.size}, ${(webpBuffer.length / 1024).toFixed(1)} KB, skin=${opts.skin})`)
}

main().catch((error: unknown) => {
  console.error(`[Packshot Error] ${error instanceof Error ? error.message : String(error)}`)
  process.exit(1)
})
