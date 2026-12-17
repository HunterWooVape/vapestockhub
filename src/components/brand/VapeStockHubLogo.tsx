export const VSH_MARK_LEFT_PATH = 'M 0 0 H 29 L 72.5 75 L 58 100 Z'
export const VSH_MARK_RIGHT_PATH = 'M 77.25 66.81 L 63.44 43 C 72.5 25.5 84.5 0 107.5 0 H 116 Z'

export type VapeStockHubLogoVariant = 'dark' | 'light' | 'mono-white' | 'mono-dark'
export type VapeStockHubLogoSize = 'sm' | 'md' | 'lg'

type VapeStockHubMarkProps = {
  variant?: VapeStockHubLogoVariant
  height?: number
  className?: string
}

const MARK_PALETTE: Record<VapeStockHubLogoVariant, { left: string; right: string }> = {
  dark: { left: '#FFFFFF', right: '#22C7A9' },
  light: { left: '#0B0F14', right: '#10B981' },
  'mono-white': { left: '#FFFFFF', right: '#FFFFFF' },
  'mono-dark': { left: '#0B0F14', right: '#0B0F14' },
}

export function VapeStockHubMark({
  variant = 'dark',
  height = 26,
  className = '',
}: VapeStockHubMarkProps) {
  const { left, right } = MARK_PALETTE[variant]
  const width = Math.round(height * 1.16)

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 116 100"
      width={width}
      height={height}
      fill="none"
      aria-hidden="true"
      className={`shrink-0 ${className}`.trim()}
    >
      <path d={VSH_MARK_LEFT_PATH} fill={left} />
      <path d={VSH_MARK_RIGHT_PATH} fill={right} />
    </svg>
  )
}

type VapeStockHubLogoProps = {
  variant?: VapeStockHubLogoVariant
  size?: VapeStockHubLogoSize
  hideWordmarkOnMobile?: boolean
  iconOnly?: boolean
  className?: string
}

const SIZE_CONFIG: Record<
  VapeStockHubLogoSize,
  { markHeight: number; textClass: string; gapClass: string }
> = {
  sm: { markHeight: 22, textClass: 'text-base', gapClass: 'gap-2' },
  md: { markHeight: 26, textClass: 'text-lg', gapClass: 'gap-2.5' },
  lg: { markHeight: 34, textClass: 'text-2xl', gapClass: 'gap-3' },
}

const TEXT_CLASSES: Record<VapeStockHubLogoVariant, { primary: string; accent: string }> = {
  dark: { primary: 'text-white', accent: 'text-teal-DEFAULT' },
  light: { primary: 'text-[#0B0F14]', accent: 'text-status-success' },
  'mono-white': { primary: 'text-white', accent: 'text-white' },
  'mono-dark': { primary: 'text-[#0B0F14]', accent: 'text-[#0B0F14]' },
}

export function VapeStockHubLogo({
  variant = 'dark',
  size = 'md',
  hideWordmarkOnMobile = false,
  iconOnly = false,
  className = '',
}: VapeStockHubLogoProps) {
  const { markHeight, textClass, gapClass } = SIZE_CONFIG[size]
  const textColors = TEXT_CLASSES[variant]

  return (
    <span
      className={`inline-flex shrink-0 items-center select-none ${gapClass} ${className}`.trim()}
    >
      <VapeStockHubMark variant={variant} height={markHeight} />
      {!iconOnly && (
        <span
          className={`${hideWordmarkOnMobile ? 'hidden sm:inline' : 'inline'} ${textClass} font-extrabold leading-none tracking-tight ${textColors.primary}`}
        >
          VapeStock<span className={textColors.accent}>Hub</span>
        </span>
      )}
    </span>
  )
}
