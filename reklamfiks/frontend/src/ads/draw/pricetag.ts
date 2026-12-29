import { alpha, tone } from '../color'
import { button, contactOf, fit, FONT, grain, outBack, outCubic, placeOf, POSTER_CAP, progress, scoped, shadow, splitPrice, swing, upper, write, writeLines, type Ctx, type Stage } from './kit'

/** One giant price tag on a string. For offers where the price is the argument. */
export function pricetag(s: Stage): void {
  const { ctx, W, H, box, ad, brief, pal, t, format } = s
  ctx.fillStyle = pal.soft
  ctx.fillRect(0, 0, W, H)
  rays(s)

  const tag = {
    feed: { w: 800, h: 950, y: 142 },
    square: { w: 680, h: 770, y: 92 },
    story: { w: 800, h: 940, y: 300 },
  }[format]
  const cx = W / 2
  const holeY = tag.y + 84
  const pivotY = -260
  const turn = -0.045 + swing(t, 0.05, 0.36, 5.2, 1.7)

  scoped(ctx, () => {
    ctx.translate(cx, pivotY)
    ctx.rotate(turn)
    ctx.translate(-cx, -pivotY)
    // String
    ctx.strokeStyle = tone(pal.accent, 0.34, 0.05)
    ctx.lineWidth = 9
    for (const side of [-1, 1]) {
      ctx.beginPath()
      ctx.moveTo(cx + side * 46, pivotY)
      ctx.quadraticCurveTo(cx + side * 34, holeY - 180, cx + side * 5, holeY)
      ctx.stroke()
    }
    tagShape(ctx, cx - tag.w / 2, tag.y, tag.w, tag.h, pal.accent)
    tagText(s, cx - tag.w / 2, tag.y, tag.w, tag.h)
  })
  grain(s, 0.1)

  // Below the tag: what to do now.
  const late = outCubic(progress(t, 1, 0.4))
  const y = format === 'story' ? tag.y + tag.h + 96 : box.y + box.h - (format === 'square' ? 84 : 104)
  scoped(ctx, () => {
    ctx.globalAlpha = late
    const h = format === 'square' ? 84 : 104
    const used = button(ctx, ad.cta, box.x, y, h, { fill: pal.ink, color: '#ffffff', maxW: box.w * 0.52 })
    const contact = contactOf(brief)
    const left = box.w - used - 36
    const { size } = fit(ctx, contact, FONT.label, { w: left, h, min: 24, max: 74, leading: 1 })
    write(ctx, contact, box.x + box.w, y + h / 2 + size * 0.25, { font: FONT.label(size), color: pal.ink, align: 'right' })
  })
}

/** Quiet rays behind the tag, so the background isn't empty. */
function rays({ ctx, W, H, pal }: Stage): void {
  const count = 18
  ctx.fillStyle = alpha(pal.accent, 0.09)
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2
    ctx.beginPath()
    ctx.moveTo(W / 2, H * 0.44)
    ctx.lineTo(W / 2 + Math.cos(a) * 1600, H * 0.44 + Math.sin(a) * 1600)
    ctx.lineTo(W / 2 + Math.cos(a + Math.PI / count) * 1600, H * 0.44 + Math.sin(a + Math.PI / count) * 1600)
    ctx.closePath()
    ctx.fill()
  }
}

function tagShape(ctx: Ctx, x: number, y: number, w: number, h: number, fill: string): void {
  const cut = w * 0.23
  const path = (inset: number) => {
    const [l, t, r, b] = [x + inset, y + inset, x + w - inset, y + h - inset]
    ctx.beginPath()
    ctx.moveTo(l + cut, t)
    ctx.arcTo(r - cut * 0.98, t, r, t + cut, 26)
    ctx.arcTo(r, t + cut, r, b, 34)
    ctx.arcTo(r, b, l, b, 34 - inset * 0.5)
    ctx.arcTo(l, b, l, t + cut, 34 - inset * 0.5)
    ctx.arcTo(l, t + cut, l + cut, t, 34)
    ctx.arcTo(l + cut * 0.98, t, r, t, 26)
    ctx.closePath()
  }
  scoped(ctx, () => {
    shadow(ctx, 'rgba(0,0,0,.3)', 60, 10, 28)
    path(0)
    ctx.arc(x + w / 2, y + 84, 30, 0, Math.PI * 2, true)
    ctx.fillStyle = fill
    ctx.fill()
  })
  ctx.strokeStyle = 'rgba(255,255,255,.55)'
  ctx.lineWidth = 4
  path(24)
  ctx.stroke()
  // Metal ring around the hole
  ctx.strokeStyle = '#d8d4c8'
  ctx.lineWidth = 13
  ctx.beginPath()
  ctx.arc(x + w / 2, y + 84, 36, 0, Math.PI * 2)
  ctx.stroke()
  ctx.strokeStyle = 'rgba(0,0,0,.22)'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.arc(x + w / 2, y + 84, 43, 0, Math.PI * 2)
  ctx.stroke()
}

function tagText({ ctx, ad, brief, pal, t }: Stage, x: number, y: number, w: number, h: number): void {
  const pad = 66
  const cx = x + w / 2
  const inner = w - pad * 2
  const color = pal.onAccent

  const head = fit(ctx, upper(ad.headline, brief), FONT.label, { w: inner, h: h * 0.24, min: 40, max: 118, leading: 0.92 })
  const headY = y + 162
  const headEnd = writeLines(ctx, head.lines, cx, headY, head.size, 0.92, { font: FONT.label, color, align: 'center' })

  // Shop at the foot of the tag
  const foot = [brief.name, placeOf(brief)].filter(Boolean)
  const footSizes = foot.map((line, i) => fit(ctx, line, i === 0 ? FONT.heavy : FONT.text, { w: inner, h: 60, min: 22, max: i === 0 ? 46 : 34, leading: 1 }).size)
  let footY = y + h - 58
  for (let i = foot.length - 1; i >= 0; i--) {
    write(ctx, foot[i], cx, footY, { font: (i === 0 ? FONT.heavy : FONT.text)(footSizes[i]), color, align: 'center' })
    footY -= footSizes[i] * 1.24
  }
  const ruleY = footY - 8

  // The price takes everything in between, with a small currency at its shoulder.
  const { before, currency, amount } = splitPrice(ad.price)
  const small = [before, currency].filter(Boolean).join('\n')
  const top = headEnd + 46
  const room = ruleY - 44 - top
  const size = Math.min((room * 0.97) / POSTER_CAP, 700)
  ctx.font = FONT.poster(100)
  const amountUnit = ctx.measureText(amount).width / 100
  const rows = small ? small.split('\n') : []
  ctx.font = FONT.heavy(100)
  const smallUnit = rows.length > 0 ? Math.max(...rows.map((row) => ctx.measureText(row).width)) / 100 : 0
  // Currency is a fifth as big as the number.
  const unit = amountUnit + (smallUnit ? smallUnit * 0.2 + 0.05 : 0)
  const big = Math.min(size, (inner + 56) / unit)
  const cap = big * POSTER_CAP
  const base = top + (room + cap) / 2
  const start = cx - (unit * big) / 2
  const pop = 0.8 + 0.2 * outBack(progress(t, 0.35, 0.5))
  scoped(ctx, () => {
    ctx.translate(cx, base - cap / 2)
    ctx.scale(pop, pop)
    ctx.translate(-cx, -(base - cap / 2))
    rows.forEach((row, i) => write(ctx, row, start, base - cap + big * (0.145 + i * 0.2), { font: FONT.heavy(big * 0.2), color }))
    write(ctx, amount, start + (smallUnit ? (smallUnit * 0.2 + 0.05) * big : 0), base, { font: FONT.poster(big), color })
  })
}
