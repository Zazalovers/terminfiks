import { alpha, pastel } from '../color'
import type { ChatLine } from '../types'
import { contactOf, fit, FONT, grain, initialOf, measurer, outBack, outCubic, progress, scoped, shadow, STILL, write, writeLines, type Ctx, type Stage } from './kit'
import { wrap } from '../text'

/** How easy it is: two messages and you have a slot. Neutral bubbles, no app is imitated. */
export function chat(s: Stage): void {
  const { ctx, W, H, box, ad, pal, t, format } = s
  ctx.fillStyle = pal.soft
  ctx.fillRect(0, 0, W, H)
  // Lower half in the brand colour, cut at an angle.
  ctx.fillStyle = pastel(pal.accent, 0.88, 0.08)
  ctx.beginPath()
  ctx.moveTo(0, H * 0.42)
  ctx.lineTo(W, H * 0.3)
  ctx.lineTo(W, H)
  ctx.lineTo(0, H)
  ctx.closePath()
  ctx.fill()

  const bottom = format === 'story' ? box.y + 1130 : box.y + box.h
  const headH = format === 'square' ? 150 : 230
  const head = fit(ctx, ad.headline, FONT.heavy, { w: box.w, h: headH, min: 54, max: 124, leading: 1 })
  const rise = 1 - outCubic(progress(t, 0, 0.45))
  const headEnd = scopedRise(ctx, rise, () => writeLines(ctx, head.lines, box.x, box.y + 8, head.size, 1, { font: FONT.heavy, color: pal.ink }))

  // Field at the bottom, with the real number in it.
  const fieldH = format === 'square' ? 96 : 118
  const fieldY = bottom - fieldH
  field(s, { x: box.x, y: fieldY, w: box.w, h: fieldH }, outCubic(progress(t, 0.2, 0.45)))

  bubbles(s, headEnd + (format === 'square' ? 34 : 60), fieldY - (format === 'square' ? 30 : 54))
  grain(s, 0.06)
}

function scopedRise(ctx: Ctx, rise: number, draw: () => number): number {
  let result = 0
  scoped(ctx, () => {
    ctx.globalAlpha = 1 - rise
    ctx.translate(0, rise * 40)
    result = draw()
  })
  return result
}

interface Bubble extends ChatLine {
  lines: string[]
  w: number
  h: number
}

/** When each message arrives, and when the dots before it start. */
export function chatTimes(lines: ChatLine[]): { typing: number; at: number }[] {
  let clock = 0.45
  return lines.map((line, i) => {
    const typing = clock
    if (line.from === 'shop' && i > 0) clock += 0.45
    const at = clock
    clock += 0.42
    return { typing, at }
  })
}

function bubbles({ ctx, box, ad, brief, pal, t }: Stage, top: number, bottom: number): void {
  const avatar = 84
  const pad = 34
  const maxW = box.w * 0.74
  const gapFor = (a: ChatLine, b?: ChatLine) => (b && b.from === a.from ? 14 : 30)

  // Biggest size at which the whole conversation fits. Old messages go first if it can't.
  let messages = ad.chat
  let size = 52
  let list: Bubble[] = []
  const layout = () => {
    const measure = measurer(ctx, FONT.text)
    list = messages.map((m) => {
      const lines = wrap(m.text, maxW - pad * 2, size, measure)
      return { ...m, lines, w: Math.max(...lines.map((l) => measure(l, size))) + pad * 2, h: lines.length * size * 1.2 + pad * 1.3 }
    })
    return list.reduce((sum, b, i) => sum + b.h + (i < list.length - 1 ? gapFor(b, list[i + 1]) : 0), 0)
  }
  let height = layout()
  while (height > bottom - top && messages.length > 0) {
    if (size > 34) size -= 1
    else messages = messages.slice(1)
    height = layout()
  }

  const times = chatTimes(messages)
  let y = top + (bottom - top - height) / 2
  list.forEach((b, i) => {
    const shop = b.from === 'shop'
    const x = shop ? box.x + avatar + 18 : box.x + box.w - b.w
    const last = list[i + 1]?.from !== b.from
    const p = progress(t, times[i].at, 0.32)
    if (shop && last && progress(t, times[i].typing, 0.01) > 0) face(ctx, box.x, y + b.h - avatar, avatar, initialOf(brief), pal.accent, pal.onAccent)
    if (p > 0) {
      const grow = 0.7 + 0.3 * outBack(p, 1.2)
      scoped(ctx, () => {
        const [ax, ay] = [shop ? x : x + b.w, y + b.h]
        ctx.translate(ax, ay)
        ctx.scale(grow, grow)
        ctx.translate(-ax, -ay)
        ctx.globalAlpha = Math.min(1, p * 3)
        const [big, small] = [40, 10]
        ctx.beginPath()
        ctx.roundRect(x, y, b.w, b.h, shop ? [big, big, big, last ? small : big] : [big, big, last ? small : big, big])
        scoped(ctx, () => {
          shadow(ctx, 'rgba(0,0,0,.1)', 24, 0, 8)
          ctx.fillStyle = shop ? '#ffffff' : pal.accent
          ctx.fill()
        })
        writeLines(ctx, b.lines, x + pad, y + pad * 0.65 + size * 0.25, size, 1.2, { font: FONT.text, color: shop ? pal.ink : pal.onAccent })
      })
    } else if (shop && progress(t, times[i].typing, 0.01) > 0 && t !== STILL) {
      dots(ctx, x, y + b.h - 84, t)
    }
    y += b.h + gapFor(b, list[i + 1])
  })
}

function face(ctx: Ctx, x: number, y: number, d: number, letter: string, fill: string, color: string): void {
  ctx.fillStyle = fill
  ctx.beginPath()
  ctx.arc(x + d / 2, y + d / 2, d / 2, 0, Math.PI * 2)
  ctx.fill()
  write(ctx, letter, x + d / 2, y + d * 0.68, { font: FONT.heavy(d * 0.52), color, align: 'center' })
}

function dots(ctx: Ctx, x: number, y: number, t: number): void {
  ctx.fillStyle = '#ffffff'
  ctx.beginPath()
  ctx.roundRect(x, y, 158, 84, [40, 40, 40, 10])
  ctx.fill()
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = `rgba(20,22,28,${0.3 + 0.4 * Math.max(0, Math.sin(t * 9 - i * 0.9))})`
    ctx.beginPath()
    ctx.arc(x + 48 + i * 31, y + 42, 10, 0, Math.PI * 2)
    ctx.fill()
  }
}

function field({ ctx, ad, brief, pal }: Stage, r: { x: number; y: number; w: number; h: number }, p: number): void {
  scoped(ctx, () => {
    ctx.globalAlpha = p
    ctx.beginPath()
    ctx.roundRect(r.x, r.y, r.w, r.h, r.h / 2)
    ctx.fillStyle = '#ffffff'
    ctx.fill()
    ctx.strokeStyle = alpha(pal.ink, 0.12)
    ctx.lineWidth = 3
    ctx.stroke()
    // Send button
    const d = r.h - 22
    const [cx, cy] = [r.x + r.w - 11 - d / 2, r.y + r.h / 2]
    ctx.fillStyle = pal.accent
    ctx.beginPath()
    ctx.arc(cx, cy, d / 2, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = pal.onAccent
    ctx.beginPath()
    const k = d / 100
    ctx.moveTo(cx - 24 * k, cy - 26 * k)
    ctx.lineTo(cx + 30 * k, cy)
    ctx.lineTo(cx - 24 * k, cy + 26 * k)
    ctx.lineTo(cx - 16 * k, cy)
    ctx.closePath()
    ctx.fill()
    const text = [ad.cta, contactOf(brief)].filter(Boolean).join(': ')
    const { size } = fit(ctx, text, FONT.bold, { w: r.w - d - 90, h: r.h, min: 24, max: 50, leading: 1 })
    write(ctx, text, r.x + 48, cy + size * 0.34, { font: FONT.bold(size), color: pal.ink })
  })
}
