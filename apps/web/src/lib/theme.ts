import type { CSSProperties } from 'react'

export const DEFAULT_BACKGROUND_COLOR = '#0a0a0a'
export const DEFAULT_ACCENT_COLOR = '#ffffff'

export type ThemePreset = {
  name: string
  backgroundColor: string
  accentColor: string
}

export const STORE_THEME_PRESETS: ThemePreset[] = [
  { name: 'Midnight', backgroundColor: '#0a0a0a', accentColor: '#ffffff' },
  { name: 'Graphite', backgroundColor: '#171717', accentColor: '#f97316' },
  { name: 'Ocean', backgroundColor: '#0b1f33', accentColor: '#38bdf8' },
  { name: 'Forest', backgroundColor: '#0c1a12', accentColor: '#4ade80' },
  { name: 'Plum', backgroundColor: '#1a0f24', accentColor: '#c084fc' },
  { name: 'Cream', backgroundColor: '#f5f1e8', accentColor: '#1c1917' },
  { name: 'White', backgroundColor: '#ffffff', accentColor: '#0f172a' },
]

const HEX_COLOR = /^#[0-9a-fA-F]{6}$/
const DARK_TEXT = '#0a0a0a'
const LIGHT_TEXT = '#ffffff'

export function isValidHexColor(value: string) {
  return HEX_COLOR.test(value.trim())
}

function parseHex(hex: string): [number, number, number] | null {
  if (!HEX_COLOR.test(hex)) return null
  return [
    Number.parseInt(hex.slice(1, 3), 16),
    Number.parseInt(hex.slice(3, 5), 16),
    Number.parseInt(hex.slice(5, 7), 16),
  ]
}

function channelToLinear(value: number) {
  const channel = value / 255
  return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4
}

function luminance([r, g, b]: [number, number, number]) {
  return 0.2126 * channelToLinear(r) + 0.7152 * channelToLinear(g) + 0.0722 * channelToLinear(b)
}

/** Picks dark or light text, whichever has more contrast on `background`. */
export function getContrastColor(background: string) {
  const rgb = parseHex(background)
  if (!rgb) return LIGHT_TEXT

  const bgLum = luminance(rgb)
  const darkLum = luminance(parseHex(DARK_TEXT)!)
  const lightLum = luminance(parseHex(LIGHT_TEXT)!)
  const lightContrast = (lightLum + 0.05) / (bgLum + 0.05)
  const darkContrast = (bgLum + 0.05) / (darkLum + 0.05)

  return darkContrast >= lightContrast ? DARK_TEXT : LIGHT_TEXT
}

/** CSS variables consumed by storefront components via `var(--shop-*)`. */
export function getThemeStyle(backgroundColor: string, accentColor: string): CSSProperties {
  const background = isValidHexColor(backgroundColor)
    ? backgroundColor.trim().toLowerCase()
    : DEFAULT_BACKGROUND_COLOR
  const accent = isValidHexColor(accentColor)
    ? accentColor.trim().toLowerCase()
    : DEFAULT_ACCENT_COLOR

  return {
    '--shop-bg': background,
    '--shop-fg': getContrastColor(background),
    '--shop-muted': 'color-mix(in srgb, var(--shop-fg) 62%, var(--shop-bg))',
    '--shop-subtle': 'color-mix(in srgb, var(--shop-fg) 42%, var(--shop-bg))',
    '--shop-surface': 'color-mix(in srgb, var(--shop-fg) 6%, var(--shop-bg))',
    '--shop-surface-hover': 'color-mix(in srgb, var(--shop-fg) 10%, var(--shop-bg))',
    '--shop-border': 'color-mix(in srgb, var(--shop-fg) 14%, var(--shop-bg))',
    '--shop-accent': accent,
    '--shop-accent-fg': getContrastColor(accent),
    '--shop-accent-glow': 'color-mix(in srgb, var(--shop-accent) 16%, transparent)',
  } as CSSProperties
}
