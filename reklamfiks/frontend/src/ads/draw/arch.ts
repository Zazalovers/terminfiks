import { pastel, tone } from '../color'
import { contactOf, cover, fit, FONT, grain, initialOf, inOutCubic, outBack, outCubic, placeOf, progress, scoped, sticker, STILL, write, writeLines, type Ctx, type Stage } from './kit'

/** A doorway into the shop. Quiet and warm, for salons, cafés and boutiques. */
export function arch(s: Stage): void {
  const { ctx, W, H, box, ad, brief, pal, t, format } = s
  ctx.fillStyle = pal.soft
  ctx.fillRect(0, 0, W, H)
  const ink = tone(pal.accent, 0.27, 0.07)

  const bottom = format === 'story' ? box.y + 1150 : box.y + box.h
  const info = [brief.name, [placeOf(brief), contactOf(brief)].filter((v, i, all) => v && all.indexOf(v) === i).join('  ')].filter(Boolean)
  const infoH = info.length * 50
  const head = fit(ctx, ad.headline, FONT.serif, { w: box.w, h: format === 'square' ? 150 : 230, min: 46, max: 112, leading: 1.08 })
  const headH = head.lines.length * head.size * 1.08
  const sub = ad.sub ? fit(ctx, ad.sub, FONT.text, { w: box.w * 0.86, h: 96, min: 26, max: 40, leading: 1.24 }) : { size: 0, lines: [] }
  const subH = sub.lines.length * sub.size * 1.24

  // Door: everything above the text.
  const doorTop = box.y
  const doorH = bottom - infoH - subH - headH - (format === 'square' ? 74 : 112) - doorTop
  const doorW = Math.min(format === 'square' ? 560 : 660, doorH * 0.92)
  const open = outCubic(progress(t, 0.05, 0.85))
  door(s, W / 2 - doorW / 2, doorTop, doorW, doorH, open)
  const r = format === 'square' ? 96 : 122
  sticker(ctx, ad.price, W / 2 + doorW / 2 + r * 0.1, doorTop + doorH - r * 0.95, r, ink, '#ffffff', -0.14, outBack(progress(t, 1.05, 0.45)))

  const step = (start: number) => outCubic(progress(t, start, 0.5))
  let y = doorTop + doorH + (format === 'square' ? 34 : 52)
  const rows: [number, () => void][] = [
    [0.5, () => writeLines(ctx, head.lines, W / 2, y, head.size, 1.08, { font: FONT.serif, color: ink, align: 'center' })],
    [0.7, () => writeLines(ctx, sub.lines, W / 2, y + headH + 12, sub.size, 1.24, { font: FONT.text, color: ink, align: 'center' })],
    [0.85, () => {
      const sizes = info.map((line, i) => fit(ctx, line, i === 0 ? FONT.heavy : FONT.text, { w: box.w, h: 50, min: 22, max: i === 0 ? 40 : 34, leading: 1 }).size)
      info.forEach((line, i) => write(ctx, line, W / 2, bottom - (info.length - 1 - i) * 48 - 4, { font: (i === 0 ? FONT.heavy : FONT.text)(sizes[i]), color: ink, align: 'center' }))
    }],
  ]
  for (const [start, draw] of rows) {
    scoped(ctx, () => {
      ctx.globalAlpha = step(start)
      ctx.translate(0, (1 - step(start)) * 26)
      draw()
    })
  }
  grain(s, 0.08)
}

function archPath(ctx: Ctx, x: number, y: number, w: number, h: number): void {
  const r = w / 2
  ctx.beginPath()
  ctx.moveTo(x, y + h)
  ctx.lineTo(x, y + r)
  ctx.arc(x + r, y + r, r, Math.PI, 0)
  ctx.lineTo(x + w, y + h)
  ctx.closePath()
}

function door({ ctx, brief, pal, photo, t }: Stage, x: number, y: number, w: number, h: number, open: number): void {
  scoped(ctx, () => {
    ctx.beginPath()
    ctx.rect(x - 60, y + h * (1 - open), w + 120, h * open + 2)
    ctx.clip()
    archPath(ctx, x, y, w, h)
    ctx.fillStyle = pal.accent
    ctx.fill()
    if (photo) {
      scoped(ctx, () => {
        const m = 20
        archPath(ctx, x + m, y + m, w - m * 2, h - m)
        ctx.clip()
        cover(ctx, photo, { x: x + m, y: y + m, w: w - m * 2, h: h - m }, t === STILL ? 1 : 1.12 - 0.12 * inOutCubic(progress(t, 0, 3.2)))
      })
      return
    }
    // Without a photo: doors behind doors, and the shop's letter in the last one.
    const rings = 5
    for (let i = 1; i <= rings; i++) {
      const m = (w / 2) * (i / (rings + 1.6))
      archPath(ctx, x + m, y + m, w - m * 2, h - m)
      ctx.fillStyle = pastel(pal.accent, 0.62 + (0.33 * i) / rings, 0.16 - (0.12 * i) / rings)
      ctx.fill()
    }
    const size = w * 0.42
    write(ctx, initialOf(brief), x + w / 2, y + h - h * 0.16, { font: FONT.serif(size), color: tone(pal.accent, 0.4, 0.13), align: 'center' })
  })
}
