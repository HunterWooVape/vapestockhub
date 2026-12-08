export const inventoryImageBucket = 'inventory-main-images'
export const inventoryImageMaxBytes = 2 * 1024 * 1024
export const inventoryImageTypes = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
} as const

export function isInventoryImageType(value: string): value is keyof typeof inventoryImageTypes {
  return Object.hasOwn(inventoryImageTypes, value)
}

export function hasInventoryImageSignature(bytes: Uint8Array, type: keyof typeof inventoryImageTypes) {
  if (type === 'image/jpeg') return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff
  if (type === 'image/png') return [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a].every((b, i) => bytes[i] === b)
  const matches = (start: number, text: string) => Array.from(text).every((c, i) => bytes[start + i] === c.charCodeAt(0))
  return matches(0, 'RIFF') && matches(8, 'WEBP')
}

export function inventoryImageKey(imagePath: string | null | undefined): string | null {
  if (!imagePath) return null
  const match = /^\/images\/inventory-media\/([0-9a-f-]{36}\.(?:jpg|png|webp))$/.exec(imagePath.trim())
  return match ? match[1] : null
}
