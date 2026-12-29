import { alpha, tone } from '../color'
import { contactOf, fit, FONT, grain, placeOf, random, scoped, STILL, write, writeLines, type Ctx, type Stage } from './kit'

/** The sign in the window at night: open, and until when. */
export function neon(s: Stage): void {
  const { ctx, W, box, brief, pal, t, format } = s
  const lit = brightness(t)
  const { off, on } = signFor(s)
  ctx.drawImage(off, 0, 0)
  if (lit > 0) {
    ctx.globalAlpha = lit
    ctx.drawImage(on, 0, 0)
    ctx.globalAlpha = 1
  }

  // Name and address stay readable without the light.
  const bottom = format === 'story' ? box.y + 1180 : box.y + box.h
  const lines = [brief.name, [placeOf(brief), contactOf(brief)].filter((v, i, all) => v && all.indexOf(v) === i).join('  ')].filter(Boolean)
  const first = fit(ctx, lines[0], FONT.heavy, { w: box.w, h: 80, min: 30, max: 62, leading: 1 }).size
  const second = lines[1] ? fit(ctx, lines[1], FONT.text, { w: box.w, h: 60, min: 24, max: 40, leading: 1 }).size : 0
  write(ctx, lines[0], W / 2, bottom - second * 1.6, { font: FONT.heavy(first), color: '#ffffff', align: 'center' })
  if (second) write(ctx, lines[1], W / 2, bottom - 6, { font: FONT.text(second), color: alpha(tone(pal.accent, 0.92, 0.03), 0.86), align: 'center' })
  grain(s, 0.1)
}

/** Off, a few nervous flashes, on, and a tiny hum afterwards. */
function brightness(t: number): number {
  if (t === STILL) return 1
  if (t < 0.25) return 0
  if (t < 0.33) return 0.8
  if (t < 0.45) return 0.08
  if (t < 0.5) return 0.55
  if (t < 0.72) return 0.05
  if (t < 0.78) return 1
  if (t < 0.84) return 0.4
  return 0.96 + 0.04 * Math.sin(t * 40)
}

interface Sign {
  off: HTMLCanvasElement
  on: HTMLCanvasElement
}
const cache = new Map<string, Sign>()

/** Glow is slow to draw, so the sign is drawn twice, dark and lit, and then only blended. */
function signFor(s: Stage): Sign {
  const key = JSON.stringify([s.format, s.ad.headline, s.ad.sub, s.pal.accent, s.brief.language])
  const known = cache.get(key)
  if (known) return known
  if (cache.size > 6) cache.clear()
  const sign = { off: paint(s, false), on: paint(s, true) }
  cache.set(key, sign)
  return sign
}

function paint({ W, H, ad, pal, format }: Stage, lit: boolean): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')!
  const cy = { feed: 560, square: 430, story: 780 }[format]
  bricks(ctx, W, H, pal.accent, lit, cy)

  const widest = { feed: { w: 860, h: 640 }, square: { w: 820, h: 500 }, story: { w: 900, h: 720 } }[format]
  const inner = widest.w - 130
  const sub = ad.sub ? fit(ctx, ad.sub, FONT.neon, { w: inner, h: widest.h * 0.27, min: 34, max: 74, leading: 1.2 }) : { size: 0, lines: [] }
  const subH = sub.lines.length * sub.size * 1.2
  const head = fit(ctx, ad.headline, FONT.neon, { w: inner, h: widest.h - subH - 150, min: 70, max: 330, leading: 1 })
  const headH = head.lines.length * head.size
  const frame = { w: widest.w, h: Math.max(widest.h * 0.72, headH + subH + 230) }
  const [x, y] = [(W - frame.w) / 2, cy - frame.h / 2]
  const warm = '#fff3dc'

  // Cables up to the ceiling
  ctx.strokeStyle = 'rgba(0,0,0,.75)'
  ctx.lineWidth = 7
  for (const side of [0.2, 0.8]) {
    ctx.beginPath()
    ctx.moveTo(x + frame.w * side, 0)
    ctx.lineTo(x + frame.w * side, y)
    ctx.stroke()
  }

  const colour = tone(pal.accent, 0.72, 0.2)
  const core = tone(pal.accent, 0.93, 0.06)
  tube(ctx, lit, warm, '#fffdf6', () => {
    ctx.beginPath()
    ctx.roundRect(x, y, frame.w, frame.h, 90)
  }, 13)

  const start = cy - (headH + subH + (subH ? 44 : 0)) / 2
  glowText(ctx, lit, head.lines, W / 2, start + head.size * 0.1, head.size, 1, colour, core)
  if (subH) glowText(ctx, lit, sub.lines, W / 2, start + headH + 44, sub.size, 1.2, warm, '#fffdf6')
  return canvas
}

function tube(ctx: Ctx, lit: boolean, colour: string, core: string, path: () => void, width: number): void {
  scoped(ctx, () => {
    path()
    if (!lit) {
      ctx.strokeStyle = 'rgba(255,255,255,.13)'
      ctx.lineWidth = width
      return ctx.stroke()
    }
    ctx.lineWidth = width
    ctx.strokeStyle = colour
    for (const blur of [90, 44, 18]) {
      ctx.shadowColor = colour
      ctx.shadowBlur = blur
      ctx.stroke()
    }
    ctx.shadowColor = 'transparent'
    ctx.strokeStyle = core
    ctx.lineWidth = width * 0.5
    ctx.stroke()
  })
}

function glowText(ctx: Ctx, lit: boolean, lines: string[], x: number, top: number, size: number, leading: number, colour: string, core: string): void {
  scoped(ctx, () => {
    const draw = (color: string) => writeLines(ctx, lines, x, top, size, leading, { font: FONT.neon, color, align: 'center' })
    if (!lit) return void draw('rgba(255,255,255,.15)')
    for (const blur of [size * 0.55, size * 0.28, size * 0.1]) {
      ctx.shadowColor = colour
      ctx.shadowBlur = blur
      draw(colour)
    }
    ctx.shadowColor = 'transparent'
    draw(core)
  })
}

/** A brick wall in the shop's colour, lit by the sign. */
function bricks(ctx: Ctx, W: number, H: number, accent: string, lit: boolean, cy: number): void {
  ctx.fillStyle = tone(accent, 0.13, 0.03)
  ctx.fillRect(0, 0, W, H)
  const next = random(3)
  const [bw, bh, gap] = [150, 58, 7]
  for (let row = 0; row * bh < H; row++) {
    for (let col = -1; col * bw < W; col++) {
      ctx.fillStyle = tone(accent, 0.185 + next() * 0.035, 0.04)
      ctx.fillRect(col * bw + (row % 2 ? bw / 2 : 0) + gap / 2, row * bh + gap / 2, bw - gap, bh - gap)
    }
  }
  const light = ctx.createRadialGradient(W / 2, cy, 60, W / 2, cy, W * 0.86)
  light.addColorStop(0, lit ? alpha(tone(accent, 0.62, 0.2), 0.5) : 'rgba(0,0,0,.1)')
  light.addColorStop(0.5, lit ? alpha(tone(accent, 0.5, 0.2), 0.16) : 'rgba(0,0,0,.35)')
  light.addColorStop(1, 'rgba(0,0,0,.6)')
  ctx.fillStyle = light
  ctx.fillRect(0, 0, W, H)
}
