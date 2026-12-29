import { pastel } from '../color'
import type { PriceLine } from '../types'
import { contactOf, fit, FONT, grain, placeOf, progress, random, scoped, shadow, STILL, write, writeLines, type Ctx, type Stage } from './kit'

const PAPER = '#fdfcf8'
const PRINT = '#26262b'

/** A till receipt with the real prices. In the video it is printed line by line. */
export function receipt(s: Stage): void {
  const { ctx, W, H, box, ad, brief, pal, t, format } = s
  ctx.fillStyle = pastel(pal.accent, 0.83, 0.1)
  ctx.fillRect(0, 0, W, H)

  const printerH = { feed: 236, square: 196, story: 640 }[format]
  const slotY = H - printerH
  const top = { feed: 78, square: 48, story: 290 }[format]
  const paper = { x: W / 2 - 390, y: top, w: 780, h: slotY - top + 30 }

  // The printer pushes the paper up in little steps.
  const steps = 26
  const p = progress(t, 0.15, 1.7)
  const out = p >= 1 ? 1 : (Math.floor(p * steps) + Math.min(1, ((p * steps) % 1) * 2.2)) / steps
  const hidden = (1 - out) * paper.h

  scoped(ctx, () => {
    ctx.beginPath()
    ctx.rect(0, 0, W, slotY + 14)
    ctx.clip()
    ctx.translate(0, hidden)
    sheet(ctx, paper)
    print(s, paper)
  })
  grain(s, 0.09)

  // Printer: a dark block with a slot. It carries the way to reach the shop.
  ctx.fillStyle = pal.deep
  ctx.beginPath()
  ctx.roundRect(-20, slotY, W + 40, printerH + 60, [44, 44, 0, 0])
  ctx.fill()
  ctx.fillStyle = 'rgba(0,0,0,.55)'
  ctx.beginPath()
  ctx.roundRect(paper.x - 34, slotY + 12, paper.w + 68, 20, 10)
  ctx.fill()
  // The last bit of paper covers the back edge of the slot.
  ctx.fillStyle = PAPER
  ctx.fillRect(paper.x, slotY - 2, paper.w, 17)
  ctx.fillStyle = 'rgba(0,0,0,.18)'
  ctx.fillRect(paper.x, slotY + 9, paper.w, 6)

  // A light that blinks while it prints.
  ctx.fillStyle = t === STILL || p >= 1 || Math.floor(t * 7) % 2 ? pal.accentOnDark : 'rgba(255,255,255,.2)'
  ctx.beginPath()
  ctx.arc(W - box.x - 14, slotY + 76, 12, 0, Math.PI * 2)
  ctx.fill()

  const contact = contactOf(brief)
  const textY = slotY + { feed: 84, square: 68, story: 104 }[format]
  const cta = fit(ctx, ad.cta, FONT.bold, { w: box.w - 60, h: 50, min: 24, max: 42, leading: 1 })
  write(ctx, ad.cta, box.x, textY + 12, { font: FONT.bold(cta.size), color: 'rgba(255,255,255,.78)' })
  const big = fit(ctx, contact, FONT.label, { w: box.w, h: 200, min: 34, max: { feed: 92, square: 74, story: 160 }[format], leading: 1 })
  write(ctx, contact, box.x, textY + 24 + big.size * 0.82, { font: FONT.label(big.size), color: '#ffffff' })
}

/** The paper: a zigzag tear at the top, slightly darker towards the sides because it curls. */
function sheet(ctx: Ctx, r: { x: number; y: number; w: number; h: number }): void {
  const teeth = 39
  ctx.beginPath()
  ctx.moveTo(r.x, r.y + r.h)
  for (let i = 0; i <= teeth * 2; i++) ctx.lineTo(r.x + (r.w * i) / (teeth * 2), r.y + (i % 2 ? 0 : 15))
  ctx.lineTo(r.x + r.w, r.y + r.h)
  ctx.closePath()
  scoped(ctx, () => {
    shadow(ctx, 'rgba(0,0,0,.26)', 50, 0, 16)
    ctx.fillStyle = PAPER
    ctx.fill()
  })
  const curl = ctx.createLinearGradient(r.x, 0, r.x + r.w, 0)
  curl.addColorStop(0, 'rgba(60,50,40,.13)')
  curl.addColorStop(0.07, 'rgba(60,50,40,0)')
  curl.addColorStop(0.93, 'rgba(60,50,40,0)')
  curl.addColorStop(1, 'rgba(60,50,40,.13)')
  ctx.fillStyle = curl
  ctx.fill()
}

function dashes(ctx: Ctx, x: number, y: number, w: number): void {
  scoped(ctx, () => {
    ctx.strokeStyle = PRINT
    ctx.lineWidth = 4
    ctx.setLineDash([16, 11])
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineTo(x + w, y)
    ctx.stroke()
  })
}

function print({ ctx, ad, brief, format }: Stage, r: { x: number; y: number; w: number; h: number }): void {
  const pad = 56
  const [x, w] = [r.x + pad, r.w - pad * 2]
  const middle = r.x + r.w / 2
  const tight = format === 'square'

  // Shop
  let y = r.y + (tight ? 46 : 64)
  const name = fit(ctx, brief.name, FONT.monoBold, { w, h: tight ? 70 : 130, min: 30, max: tight ? 52 : 64, leading: 1.1 })
  y = writeLines(ctx, name.lines, middle, y, name.size, 1.1, { font: FONT.monoBold, color: PRINT, align: 'center' })
  // Street and town on one line if they fit, otherwise on two. Never "Main Street / 12, Town".
  const oneLine = placeOf(brief).length * 30 * 0.6 <= w
  const place = oneLine || tight ? [placeOf(brief)] : [brief.address, brief.city]
  for (const line of [...place, tight ? '' : brief.hours].filter(Boolean)) {
    const { size, lines: rows } = fit(ctx, line, FONT.mono, { w, h: 38, min: 18, max: 30, leading: 1.25 })
    y = writeLines(ctx, rows, middle, y + 20, size, 1.25, { font: FONT.mono, color: PRINT, align: 'center' })
  }
  y += tight ? 30 : 42
  dashes(ctx, x, y, w)
  y += tight ? 32 : 46

  // Barcode at the very bottom, headline above it.
  const codeH = tight ? 0 : 92
  const codeY = r.y + r.h - 30 - codeH - 34
  const headline = fit(ctx, ad.headline, FONT.monoBold, { w, h: tight ? 60 : 150, min: 30, max: tight ? 46 : 62, leading: 1.12 })
  const sub = ad.sub ? fit(ctx, ad.sub, FONT.mono, { w, h: 84, min: 20, max: 30, leading: 1.3 }) : { size: 0, lines: [] }
  const messageH = headline.lines.length * headline.size * 1.12 + sub.lines.length * sub.size * 1.3 + 16
  const messageY = codeY - messageH - (tight ? 6 : 34)

  // Prices fill what is left between the two dashed lines.
  const items: PriceLine[] = ad.items.length > 1 ? ad.items.slice(0, tight ? 5 : 8) : [{ label: brief.offer || ad.sub, price: ad.price }]
  const room = messageY - (tight ? 34 : 50) - y
  const rowH = Math.min(items.length > 5 ? 74 : 92, room / Math.max(1, items.length))
  if (items.length === 1) {
    const [{ label, price }] = items
    const big = price ? Math.min(room * 0.42, 150, w / (price.length * 0.6)) : 0
    const what = fit(ctx, label, FONT.monoBold, { w, h: room - big - 30, min: 24, max: 58, leading: 1.15 })
    const start = y + (room - what.lines.length * what.size * 1.15 - big * 0.95) / 2
    const end = writeLines(ctx, what.lines, middle, start, what.size, 1.15, { font: FONT.monoBold, color: PRINT, align: 'center' })
    if (price) write(ctx, price, middle, end + 34 + big * 0.7, { font: FONT.monoBold(big), color: PRINT, align: 'center' })
    items.length = 0
  }
  const longest = Math.max(1, ...items.map((i) => i.label.length + i.price.length + 4))
  const size = Math.min(rowH * 0.56, 44, w / (longest * 0.6))
  y += (room - rowH * items.length) / 2
  for (const item of items) {
    const base = y + rowH / 2 + size * 0.34
    write(ctx, item.label, x, base, { font: FONT.mono(size), color: PRINT })
    write(ctx, item.price, x + w, base, { font: FONT.monoBold(size), color: PRINT, align: 'right' })
    ctx.font = FONT.mono(size)
    const start = x + ctx.measureText(`${item.label} `).width
    ctx.font = FONT.monoBold(size)
    const end = x + w - ctx.measureText(` ${item.price}`).width
    const step = size * 0.6
    for (let dot = end - step * 0.5; dot > start; dot -= step) {
      ctx.fillStyle = 'rgba(38,38,43,.45)'
      ctx.fillRect(dot, base - 4, 5, 5)
    }
    y += rowH
  }
  dashes(ctx, x, messageY - (tight ? 22 : 40), w)

  const after = writeLines(ctx, headline.lines, middle, messageY, headline.size, 1.12, { font: FONT.monoBold, color: PRINT, align: 'center' })
  writeLines(ctx, sub.lines, middle, after + 22, sub.size, 1.3, { font: FONT.mono, color: PRINT, align: 'center' })

  if (codeH) {
    const next = random(brief.name.length * 97 + brief.phone.length)
    ctx.fillStyle = PRINT
    for (let bx = x + 40; bx < x + w - 40; ) {
      const bar = 3 + Math.floor(next() * 4) * 3
      ctx.fillRect(bx, codeY, Math.min(bar, x + w - 40 - bx), codeH)
      bx += bar + 3 + Math.floor(next() * 3) * 3
    }
  }
}

