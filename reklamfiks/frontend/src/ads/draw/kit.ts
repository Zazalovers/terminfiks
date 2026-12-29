import { palette, type Palette } from '../color'
import { blockLines, fitText, type BlockLine, type FitBox, type Measure } from '../text'
import type { AdCopy, Brief } from '../types'

// The toolbox every design is drawn with. One unit = one pixel of a 1080 px wide ad.

export type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D

export const FORMATS = {
  /** Feed post, 4:5 */
  feed: { w: 1080, h: 1350 },
  /** Story and Reel, 9:16 */
  story: { w: 1080, h: 1920 },
  /** Facebook, Google, WhatsApp, 1:1 */
  square: { w: 1080, h: 1080 },
} as const
export type Format = keyof typeof FORMATS

export interface Rect {
  x: number
  y: number
  w: number
  h: number
}

export interface Photo {
  source: CanvasImageSource
  w: number
  h: number
}

/** The finished picture: every movement has arrived. */
export const STILL = Number.POSITIVE_INFINITY

export interface Stage {
  ctx: Ctx
  W: number
  H: number
  /** Where the important things go. In 9:16, Instagram covers the top 14% and the bottom 20%. */
  box: Rect
  format: Format
  ad: AdCopy
  brief: Brief
  pal: Palette
  photo: Photo | null
  /** Seconds since this ad came on, or STILL. */
  t: number
}

export function makeStage(ctx: Ctx, format: Format, ad: AdCopy, brief: Brief, photo: Photo | null, t: number): Stage {
  const { w: W, h: H } = FORMATS[format]
  const box = {
    feed: { x: 64, y: 64, w: 952, h: 1222 },
    square: { x: 56, y: 56, w: 968, h: 968 },
    story: { x: 64, y: 270, w: 952, h: 1266 },
  }[format]
  return { ctx, W, H, box, format, ad, brief, pal: palette(brief.accent), photo, t }
}

// ---------- time ----------

/** 0 before `start`, 1 after `start + duration`. */
export const progress = (t: number, start: number, duration: number) =>
  t === STILL ? 1 : Math.min(1, Math.max(0, (t - start) / duration))

export const outCubic = (p: number) => 1 - (1 - p) ** 3
export const outExpo = (p: number) => (p >= 1 ? 1 : 1 - 2 ** (-10 * p))
export const inOutCubic = (p: number) => (p < 0.5 ? 4 * p ** 3 : 1 - (-2 * p + 2) ** 3 / 2)
/** Shoots a little past the end and comes back. */
export const outBack = (p: number, over = 1.70158) => 1 + (over + 1) * (p - 1) ** 3 + over * (p - 1) ** 2

/** A swing that dies down: `amount` at the start, 0 when still. */
export const swing = (t: number, start: number, amount: number, speed: number, damping: number) =>
  t === STILL ? 0 : t < start ? amount : amount * Math.exp(-damping * (t - start)) * Math.cos(speed * (t - start))

// ---------- type ----------

export const FONT = {
  poster: (size: number) => `900 ${size}px "Sofia Sans Extra Condensed", "Arial Narrow", sans-serif`,
  label: (size: number) => `800 ${size}px "Sofia Sans Extra Condensed", "Arial Narrow", sans-serif`,
  heavy: (size: number) => `900 ${size}px "Sofia Sans", Arial, sans-serif`,
  bold: (size: number) => `700 ${size}px "Sofia Sans", Arial, sans-serif`,
  text: (size: number) => `500 ${size}px "Sofia Sans", Arial, sans-serif`,
  mono: (size: number) => `500 ${size}px "IBM Plex Mono", monospace`,
  monoBold: (size: number) => `700 ${size}px "IBM Plex Mono", monospace`,
  neon: (size: number) => `400 ${size}px "Tilt Neon", "Sofia Sans", sans-serif`,
  hand: (size: number) => `700 ${size}px "Caveat", cursive`,
  serif: (size: number) => `400 ${size}px "Yeseva One", serif`,
}
export type FontFn = (size: number) => string

/** Height of a capital letter, as a share of the font size, in the poster font. */
export const POSTER_CAP = 0.7

export function measurer(ctx: Ctx, font: FontFn): Measure {
  const widths = new Map<string, number>()
  return (text, size) => {
    let unit = widths.get(text)
    if (unit === undefined) {
      ctx.font = font(100)
      unit = ctx.measureText(text).width / 100
      widths.set(text, unit)
    }
    return unit * size
  }
}

export function fit(ctx: Ctx, text: string, font: FontFn, box: FitBox) {
  return fitText(text, box, measurer(ctx, font))
}

export function block(ctx: Ctx, text: string, w: number, h: number, gap: number, maxLines = 5): BlockLine[] {
  return blockLines(text, { w, h, gap, capHeight: POSTER_CAP, maxLines }, measurer(ctx, FONT.poster))
}

export const upper = (text: string, brief: Brief) => text.toLocaleUpperCase(brief.language)

/**
 * Poster type that fills the box. Uses the real height of every line, so the dots of an Ë
 * never touch the line above. `reveal` (0–1 per line) lets a line rise out of a slot.
 * Returns the y below the last line.
 */
export function drawBlock(
  ctx: Ctx, text: string, r: Rect, gap: number, color: string,
  options: { maxLines?: number; align?: 'left' | 'center'; valign?: 'top' | 'bottom'; reveal?: (line: number) => number } = {},
): { top: number; bottom: number } {
  const metrics = (line: BlockLine) => {
    ctx.font = FONT.poster(line.size)
    ctx.textBaseline = 'alphabetic'
    const m = ctx.measureText(line.text)
    return { up: Math.max(m.actualBoundingBoxAscent, line.size * POSTER_CAP), down: Math.max(0, m.actualBoundingBoxDescent - line.size * 0.03) }
  }
  let lines = block(ctx, text, r.w, r.h, gap, options.maxLines)
  const heightOf = (all: BlockLine[]) =>
    all.map(metrics).reduce((sum, m, i) => sum + m.up + (i < all.length - 1 ? m.down : 0), 0) + gap * (all.length - 1)
  const height = heightOf(lines)
  if (height > r.h) {
    const scale = r.h / height
    lines = lines.map((l) => ({ ...l, size: l.size * scale }))
  }
  const top = options.valign === 'bottom' ? r.y + r.h - heightOf(lines) : r.y
  let y = top
  lines.forEach((line, i) => {
    const { up, down } = metrics(line)
    const p = options.reveal ? options.reveal(i) : 1
    if (p > 0) {
      scoped(ctx, () => {
        if (p < 1) {
          ctx.beginPath()
          ctx.rect(r.x - 200, y - 8, r.w + 400, up + down + 16)
          ctx.clip()
        }
        const x = options.align === 'center' ? r.x + r.w / 2 : r.x
        write(ctx, line.text, x, y + up + (1 - p) * (up + down + 20), {
          font: FONT.poster(line.size), color, align: options.align ?? 'left',
        })
      })
    }
    y += up + (i < lines.length - 1 ? down + gap : 0)
  })
  return { top, bottom: y }
}

interface TextStyle {
  font: string
  color: string
  align?: CanvasTextAlign
  baseline?: CanvasTextBaseline
}

export function write(ctx: Ctx, text: string, x: number, y: number, style: TextStyle): void {
  ctx.font = style.font
  ctx.fillStyle = style.color
  ctx.textAlign = style.align ?? 'left'
  ctx.textBaseline = style.baseline ?? 'alphabetic'
  ctx.fillText(text, x, y)
}

/** Several lines from the top of the first capital letter. Returns the y below the last line. */
export function writeLines(
  ctx: Ctx, lines: string[], x: number, top: number, size: number, leading: number,
  style: Omit<TextStyle, 'font'> & { font: FontFn; cap?: number },
): number {
  const cap = style.cap ?? 0.7
  lines.forEach((line, i) => {
    write(ctx, line, x, top + size * cap + i * size * leading, { ...style, font: style.font(size) })
  })
  return top + size * cap + (lines.length - 1) * size * leading
}

// ---------- shapes ----------

/** Runs `draw` with its own transform and style, then puts everything back. */
export function scoped(ctx: Ctx, draw: () => void): void {
  ctx.save()
  draw()
  ctx.restore()
}

export function shadow(ctx: Ctx, color: string, blur: number, dx = 0, dy = 0): void {
  // Canvas shadows ignore the current scale, so correct for it.
  const { a, b } = ctx.getTransform()
  const scale = Math.hypot(a, b)
  ctx.shadowColor = color
  ctx.shadowBlur = blur * scale
  ctx.shadowOffsetX = dx * scale
  ctx.shadowOffsetY = dy * scale
}

export function noShadow(ctx: Ctx): void {
  ctx.shadowColor = 'transparent'
  ctx.shadowBlur = 0
  ctx.shadowOffsetX = 0
  ctx.shadowOffsetY = 0
}

export function roundRect(ctx: Ctx, x: number, y: number, w: number, h: number, r: number | number[]): void {
  ctx.beginPath()
  ctx.roundRect(x, y, w, h, r)
}

/** Fills a rectangle with the photo, like CSS `object-fit: cover`. `zoom` ≥ 1. */
export function cover(ctx: Ctx, photo: Photo, r: Rect, zoom = 1, focusY = 0.42): void {
  const scale = Math.max(r.w / photo.w, r.h / photo.h) * zoom
  const [w, h] = [photo.w * scale, photo.h * scale]
  ctx.drawImage(photo.source, r.x + (r.w - w) / 2, r.y + (r.h - h) * focusY, w, h)
}

/** Repeatable random numbers, so a design looks the same in every frame. */
export function random(seed: number): () => number {
  let s = seed >>> 0
  return () => {
    s = (s + 0x6d2b79f5) >>> 0
    let x = Math.imul(s ^ (s >>> 15), 1 | s)
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296
  }
}

let grainTile: HTMLCanvasElement | null = null

/** Paper grain over everything drawn so far. Takes the "computer" out of flat colour. */
export function grain(stage: Stage, strength: number): void {
  const { ctx, W, H } = stage
  if (!grainTile) {
    grainTile = document.createElement('canvas')
    grainTile.width = grainTile.height = 256
    const g = grainTile.getContext('2d')!
    const image = g.createImageData(256, 256)
    const next = random(7)
    for (let i = 0; i < image.data.length; i += 4) {
      const v = next() * 255
      image.data[i] = image.data[i + 1] = image.data[i + 2] = v
      image.data[i + 3] = 255
    }
    g.putImageData(image, 0, 0)
  }
  scoped(ctx, () => {
    ctx.globalAlpha = strength
    ctx.globalCompositeOperation = 'overlay'
    ctx.fillStyle = ctx.createPattern(grainTile!, 'repeat')!
    ctx.fillRect(0, 0, W, H)
  })
}

// ---------- parts that several designs share ----------

const NUMBER = String.raw`\d[\d'’.,]*`
const MONEY = String.raw`CHF|Fr\.?|EUR|€|\$|£|den\.?|MKD|lekë?|ALL|TL|₺|RSD|KM|BAM`
const PRICE = new RegExp(
  String.raw`^(?:(?!(?:${MONEY})\b)(\p{L}{2,6})\s+)?` + // ab, from, nga
    String.raw`(${MONEY})?\s*` +
    String.raw`((?:[-–−]\s?)?${NUMBER}(?:\s?[-–]\s?${NUMBER})?(?:\s?%)?)` + // 45, 10–15, -20 %
    String.raw`\s*(${MONEY})?[\s.,–-]*$`,
  'iu',
)

/**
 * "ab CHF 45" → before: "ab", currency: "CHF", amount: "45", so the number can be printed big.
 * Anything that doesn't fit this pattern comes back whole: a price must never lose a part.
 */
export function splitPrice(price: string): { before: string; currency: string; amount: string } {
  const match = price.trim().match(PRICE)
  if (!match) return { before: '', currency: '', amount: price }
  const [, before = '', left, amount, right] = match
  return { before, currency: left ?? right ?? '', amount: amount.replace(/[.,]$/, '') }
}

/** A round price sticker with a zigzag edge. (x, y) is its centre. */
export function sticker(ctx: Ctx, price: string, x: number, y: number, r: number, fill: string, color: string, turn: number, grow = 1): void {
  if (!price || grow <= 0) return
  const { before, currency, amount } = splitPrice(price)
  scoped(ctx, () => {
    ctx.translate(x, y)
    ctx.rotate(turn)
    ctx.scale(grow, grow)
    ctx.beginPath()
    const teeth = 26
    for (let i = 0; i < teeth * 2; i++) {
      const radius = i % 2 ? r * 0.93 : r
      const angle = (i / (teeth * 2)) * Math.PI * 2
      ctx.lineTo(Math.cos(angle) * radius, Math.sin(angle) * radius)
    }
    ctx.closePath()
    scoped(ctx, () => {
      shadow(ctx, 'rgba(0,0,0,.28)', r * 0.18, 0, r * 0.07)
      ctx.fillStyle = fill
      ctx.fill()
    })
    const small = [before, currency].filter(Boolean).join(' ')
    const { size } = fit(ctx, amount, FONT.poster, { w: r * 1.45, h: r * 1.2, min: 20, max: r * 1.25, leading: 1 })
    const cap = size * POSTER_CAP
    const smallSize = r * 0.3
    const total = cap + (small ? smallSize * 1.05 : 0)
    if (small) write(ctx, small, 0, -total / 2 + smallSize * 0.72, { font: FONT.bold(smallSize), color, align: 'center' })
    write(ctx, amount, 0, total / 2, { font: FONT.poster(size), color, align: 'center' })
  })
}

/** Rounded button with the call to action. Returns its width. */
export function button(
  ctx: Ctx, text: string, x: number, y: number, h: number,
  style: { fill: string; color: string; align?: 'left' | 'center' | 'right'; maxW?: number },
): number {
  const maxText = (style.maxW ?? 900) - h * 0.9
  const { size } = fit(ctx, text, FONT.bold, { w: maxText, h: h * 0.62, min: 16, max: h * 0.44, leading: 1 })
  ctx.font = FONT.bold(size)
  const w = ctx.measureText(text).width + h * 0.9
  const left = style.align === 'center' ? x - w / 2 : style.align === 'right' ? x - w : x
  roundRect(ctx, left, y, w, h, h / 2)
  ctx.fillStyle = style.fill
  ctx.fill()
  write(ctx, text, left + w / 2, y + h / 2 + size * 0.34, { font: FONT.bold(size), color: style.color, align: 'center' })
  return w
}

/** Phone or Instagram name, if we know one. */
export const reachOf = (brief: Brief): string => brief.phone || (brief.instagram && `@${brief.instagram.replace(/^@/, '')}`)

/** How to find the shop, shortest useful form. */
export const contactOf = (brief: Brief): string => reachOf(brief) || brief.address || brief.city

export function placeOf(brief: Brief): string {
  return [brief.address, brief.city].filter(Boolean).join(', ')
}

/** "Berber Shala" → "B". The shop's letter, for avatars and the arch. */
export function initialOf(brief: Brief): string {
  return upper(brief.name.match(/[\p{L}\p{N}]/u)?.[0] ?? '', brief)
}

/** Name on the left, phone on the right, on one line. The end of most designs. */
export function signature(ctx: Ctx, brief: Brief, r: Rect, color: string, max = 58): void {
  const contact = contactOf(brief)
  const gap = 36
  const measure = measurer(ctx, FONT.label)
  const natural = measure(brief.name, max) + (contact ? measure(contact, max) + gap : 0)
  const size = Math.max(26, Math.min(max, (max * r.w) / natural))
  const y = r.y + r.h
  write(ctx, brief.name, r.x, y, { font: FONT.label(size), color })
  if (contact) write(ctx, contact, r.x + r.w, y, { font: FONT.label(size), color, align: 'right' })
}
