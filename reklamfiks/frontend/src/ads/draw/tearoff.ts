import { contactOf, fit, FONT, grain, outBack, outCubic, placeOf, progress, random, scoped, shadow, STILL, write, writeLines, type Ctx, type Rect, type Stage } from './kit'

const PAPER = '#fbfaf6'
const TABS = 8
/** Already gone when you see the ad. Somebody was faster. */
const GONE = [2]
/** This one is torn off in the video. */
const NEXT = 5

/** The notice with phone numbers to tear off, from every lamp post and laundry room. */
export function tearoff(s: Stage): void {
  const { ctx, W, H, ad, brief, pal, t, format } = s
  wall(s)

  const sheet: Rect = {
    feed: { x: 96, y: 78, w: 888, h: 860 },
    square: { x: 96, y: 56, w: 888, h: 670 },
    story: { x: 90, y: 292, w: 900, h: 930 },
  }[format]
  const tabH = { feed: 330, square: 288, story: 336 }[format]
  const drop = 1 - outBack(progress(t, 0, 0.55), 1.1)

  scoped(ctx, () => {
    ctx.translate(W / 2, sheet.y)
    ctx.rotate(-0.021 - drop * 0.12)
    ctx.translate(-W / 2, -sheet.y - drop * H * 0.9)

    tabs(s, sheet, tabH)
    scoped(ctx, () => {
      shadow(ctx, 'rgba(0,0,0,.34)', 34, 0, 14)
      ctx.fillStyle = PAPER
      ctx.fillRect(sheet.x, sheet.y, sheet.w, sheet.h)
    })
    // The shadow must not fall on the tabs, they are the same sheet.
    ctx.fillStyle = PAPER
    ctx.fillRect(sheet.x, sheet.y + sheet.h - 40, sheet.w, 41)

    // Offer
    const pad = 58
    const [x, w] = [sheet.x + pad, sheet.w - pad * 2]
    const r = ad.price ? (format === 'square' ? 104 : 128) : 0
    const bottomRow = Math.max(r * 2, 150)
    const head = fit(ctx, ad.headline, FONT.heavy, { w, h: sheet.h * (format === 'square' ? 0.36 : 0.42), min: 50, max: 168, leading: 0.98 })
    let y = writeLines(ctx, head.lines, x, sheet.y + pad + 18, head.size, 0.98, { font: FONT.heavy, color: pal.ink })
    const sub = ad.sub ? fit(ctx, ad.sub, FONT.text, { w, h: 120, min: 28, max: 46, leading: 1.2 }) : { size: 0, lines: [] }
    y = writeLines(ctx, sub.lines, x, y + 42, sub.size, 1.2, { font: FONT.text, color: pal.ink })

    // What it costs, circled with a marker.
    const rowY = sheet.y + sheet.h - 44 - bottomRow / 2
    const leftW = w - (r ? r * 2 + 50 : 0)
    const about = [brief.offer, brief.name, placeOf(brief)].filter(Boolean)
    const sizes = about.map((line, i) => fit(ctx, line, i === 0 ? FONT.heavy : FONT.text, { w: leftW, h: i === 0 ? 110 : 50, min: 24, max: i === 0 ? 54 : 38, leading: 1.08 }))
    const total = sizes.reduce((sum, f) => sum + f.lines.length * f.size * 1.08 + 12, -12)
    let line = rowY - total / 2
    sizes.forEach((f, i) => {
      writeLines(ctx, f.lines, x, line + f.size * 0.16, f.size, 1.08, { font: i === 0 ? FONT.heavy : FONT.text, color: pal.ink })
      line += f.lines.length * f.size * 1.08 + 12
    })
    if (r) circled(ctx, ad.price, x + w - r, rowY, r, pal.accentOnLight, progress(t, 0.7, 0.55))

    tape(ctx, sheet.x + sheet.w / 2, sheet.y - 4)
  })
  grain(s, 0.13)
}

/** Concrete: grey, a bit uneven, old paper scraps from last month. */
function wall({ ctx, W, H, brief }: Stage): void {
  ctx.fillStyle = '#bab7b0'
  ctx.fillRect(0, 0, W, H)
  const next = random(brief.name.length + 11)
  for (let i = 0; i < 16; i++) {
    const [x, y, r] = [next() * W, next() * H, 120 + next() * 340]
    const blot = ctx.createRadialGradient(x, y, 0, x, y, r)
    blot.addColorStop(0, i % 2 ? 'rgba(255,255,255,.16)' : 'rgba(40,36,30,.1)')
    blot.addColorStop(1, 'rgba(0,0,0,0)')
    ctx.fillStyle = blot
    ctx.fillRect(x - r, y - r, r * 2, r * 2)
  }
  for (const [x, y, turn] of [[W * 0.03, H * 0.05, 0.3], [W * 0.95, H * 0.93, -0.2], [W * 0.06, H * 0.955, 0.12]]) {
    scoped(ctx, () => {
      ctx.translate(x, y)
      ctx.rotate(turn)
      ctx.fillStyle = 'rgba(250,248,242,.72)'
      ctx.beginPath()
      ctx.moveTo(-46, -20)
      ctx.lineTo(38, -28)
      ctx.lineTo(50, 12)
      ctx.lineTo(8, 26)
      ctx.lineTo(-40, 18)
      ctx.closePath()
      ctx.fill()
    })
  }
}

function tabs({ ctx, brief, pal, t }: Stage, sheet: Rect, h: number): void {
  const w = sheet.w / TABS
  const top = sheet.y + sheet.h
  const contact = contactOf(brief)
  const next = random(23)
  for (let i = 0; i < TABS; i++) {
    const lean = (next() - 0.5) * 0.05
    if (GONE.includes(i)) {
      stub(ctx, sheet.x + i * w, top, w, i)
      continue
    }
    const torn = i === NEXT ? progress(t === STILL ? 0 : t, 1.75, 0.95) : 0
    if (torn > 0) stub(ctx, sheet.x + i * w, top, w, i)
    if (torn >= 1) continue
    scoped(ctx, () => {
      // Tabs move a little in the wind; the torn one is pulled down and falls.
      const wind = t === STILL ? 0 : Math.sin(t * 3 + i * 0.9) * 0.012
      const pull = torn < 0.35 ? outCubic(torn / 0.35) * 0.12 : 0.12 + ((torn - 0.35) / 0.65) * 1.1
      const fall = torn < 0.35 ? outCubic(torn / 0.35) * 26 : 26 + ((torn - 0.35) / 0.65) ** 2 * 1100
      ctx.translate(sheet.x + i * w + w / 2 + (torn > 0 ? pull * 60 : 0), top + fall)
      ctx.rotate(lean + wind + pull * (torn > 0 ? 1 : 0))
      shadow(ctx, 'rgba(0,0,0,.3)', 14, 0, 6)
      ctx.fillStyle = PAPER
      ctx.fillRect(-w / 2 + 2, -2, w - 4, h)
      ctx.shadowColor = 'transparent'
      const fold = ctx.createLinearGradient(0, 0, 0, 46)
      fold.addColorStop(0, 'rgba(60,50,40,.16)')
      fold.addColorStop(1, 'rgba(60,50,40,0)')
      ctx.fillStyle = fold
      ctx.fillRect(-w / 2 + 2, 0, w - 4, 46)
      ctx.rotate(-Math.PI / 2)
      const long = h - 40
      const phone = fit(ctx, contact, FONT.bold, { w: long, h: 60, min: 16, max: 42, leading: 1 })
      const name = fit(ctx, brief.name, FONT.text, { w: long, h: 40, min: 14, max: 27, leading: 1 })
      write(ctx, brief.name, -h + 20, -12, { font: FONT.text(name.size), color: pal.ink })
      write(ctx, contact, -h + 20, 30, { font: FONT.bold(phone.size), color: pal.ink })
    })
  }
}

/** What stays behind when a tab is gone: a short, ragged edge. */
function stub(ctx: Ctx, x: number, y: number, w: number, seed: number): void {
  const next = random(seed + 5)
  ctx.fillStyle = PAPER
  ctx.beginPath()
  ctx.moveTo(x + 2, y - 4)
  ctx.lineTo(x + 2, y + 10 + next() * 14)
  for (let i = 1; i < 9; i++) ctx.lineTo(x + 2 + ((w - 4) * i) / 9, y + 6 + next() * 20)
  ctx.lineTo(x + w - 2, y + 8 + next() * 12)
  ctx.lineTo(x + w - 2, y - 4)
  ctx.closePath()
  ctx.fill()
}

function tape(ctx: Ctx, x: number, y: number): void {
  scoped(ctx, () => {
    ctx.translate(x, y)
    ctx.rotate(0.035)
    ctx.fillStyle = 'rgba(236,222,176,.82)'
    ctx.beginPath()
    ctx.moveTo(-118, -34)
    ctx.lineTo(118, -34)
    for (let i = 0; i <= 6; i++) ctx.lineTo(118 - (i % 2 ? 9 : 0), -34 + (68 * i) / 6)
    for (let i = 0; i <= 6; i++) ctx.lineTo(-118 + (i % 2 ? 9 : 0), 34 - (68 * i) / 6)
    ctx.closePath()
    ctx.fill()
    ctx.fillStyle = 'rgba(255,255,255,.22)'
    ctx.fillRect(-108, -24, 216, 12)
  })
}

/** Handwritten price with a marker circle that doesn't quite close. */
function circled(ctx: Ctx, price: string, x: number, y: number, r: number, color: string, p: number): void {
  if (p <= 0) return
  scoped(ctx, () => {
    ctx.translate(x, y)
    ctx.rotate(-0.09)
    const { size, lines } = fit(ctx, price, FONT.hand, { w: r * 1.55, h: r * 1.24, min: 24, max: r * 0.94, leading: 0.78 })
    lines.forEach((line, i) => {
      write(ctx, line, 0, size * 0.27 + (i - (lines.length - 1) / 2) * size * 0.78, { font: FONT.hand(size), color, align: 'center' })
    })
    ctx.strokeStyle = color
    ctx.lineWidth = 9
    ctx.lineCap = 'round'
    ctx.beginPath()
    const from = -2.2
    const to = from + Math.PI * 2.16 * outCubic(p)
    for (let a = from; a <= to; a += 0.05) {
      const k = 1 + (a - from) * 0.013
      const [px, py] = [Math.cos(a) * r * 1.06 * k, Math.sin(a) * r * 0.76 * k]
      if (a === from) ctx.moveTo(px, py)
      else ctx.lineTo(px, py)
    }
    ctx.stroke()
  })
}
