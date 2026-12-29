// Colours for the ads, made from one brand colour. Everything is checked for contrast,
// because owners pick yellow on white all the time.

export interface Palette {
  accent: string
  /** Text on the brand colour. */
  onAccent: string
  /** Very dark version of the brand colour, for backgrounds. */
  deep: string
  onDeep: string
  /** Very light version of the brand colour, for backgrounds. */
  soft: string
  ink: string
  /** Brand colour, dark enough for big type on white. */
  accentOnLight: string
  /** Brand colour, light enough to glow on `deep`. */
  accentOnDark: string
}

const INK = '#14161c'
const FALLBACK = '#f2541b'

type Rgb = [number, number, number]

function toRgb(hex: string): Rgb {
  const n = Number.parseInt(hex.slice(1), 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

function toHex(rgb: Rgb): string {
  return `#${rgb.map((v) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, '0')).join('')}`
}

const linear = (v: number) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4)
const gamma = (v: number) => 255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055)

function luminance(hex: string): number {
  const [r, g, b] = toRgb(hex).map(linear)
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

/** WCAG contrast ratio, 1 to 21. */
export function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}

/** Same hue, new lightness (0–1), chroma capped. Works in OKLCH so tints don't turn muddy. */
export function tone(hex: string, lightness: number, maxChroma: number): string {
  const [r, g, b] = toRgb(hex).map(linear)
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b)
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b)
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s
  const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s
  const chroma = Math.min(Math.hypot(A, B), maxChroma)
  const hue = Math.atan2(B, A)

  // Lower the chroma until the colour exists on a screen.
  for (let c = chroma; ; c -= 0.005) {
    const [a2, b2] = [Math.max(0, c) * Math.cos(hue), Math.max(0, c) * Math.sin(hue)]
    const L = (lightness + 0.3963377774 * a2 + 0.2158037573 * b2) ** 3
    const M = (lightness - 0.1055613458 * a2 - 0.0638541728 * b2) ** 3
    const S = (lightness - 0.0894841775 * a2 - 1.291485548 * b2) ** 3
    const rgb: Rgb = [
      gamma(4.0767416621 * L - 3.3077115913 * M + 0.2309699292 * S),
      gamma(-1.2684380046 * L + 2.6097574011 * M - 0.3413193965 * S),
      gamma(-0.0041960863 * L - 0.7034186147 * M + 1.707614701 * S),
    ]
    if (c <= 0 || rgb.every((v) => v >= -0.5 && v <= 255.5)) return toHex(rgb)
  }
}

/** Light background in the shop's colour. Yellow needs more light and chroma, or it turns khaki. */
export function pastel(hex: string, lightness: number, chroma: number): string {
  const [r, g, b] = toRgb(hex)
  const [max, min] = [Math.max(r, g, b), Math.min(r, g, b)]
  // 1 for pure yellow, 0 for everything that isn't: red and green are high, blue is low.
  const yellow = max === 0 || b !== min ? 0 : Math.max(0, 1 - Math.abs(r - g) / 110) * ((max - min) / max)
  return tone(hex, lightness + (0.94 - lightness) * 0.75 * yellow, chroma * (1 + 0.55 * yellow))
}

/** Moves a colour's lightness step by step until it has enough contrast. */
function until(hex: string, against: string, ratio: number, direction: 1 | -1): string {
  let result = hex
  for (let l = direction === 1 ? 0.5 : 0.75; contrast(result, against) < ratio && l > 0 && l < 1; l += direction * 0.02) {
    result = tone(hex, l, 0.4)
  }
  return result
}

export function palette(brand: string): Palette {
  const accent = /^#[0-9a-f]{6}$/i.test(brand) ? brand.toLowerCase() : FALLBACK
  const deep = tone(accent, 0.2, 0.05)
  return {
    accent,
    onAccent: contrast(accent, INK) >= contrast(accent, '#ffffff') ? INK : '#ffffff',
    deep,
    onDeep: '#ffffff',
    soft: pastel(accent, 0.95, 0.035),
    ink: INK,
    accentOnLight: until(accent, '#ffffff', 3, -1),
    accentOnDark: until(accent, deep, 5, 1),
  }
}

/** #rrggbb + alpha → rgba() */
export function alpha(hex: string, a: number): string {
  const [r, g, b] = toRgb(hex)
  return `rgba(${r},${g},${b},${a})`
}
