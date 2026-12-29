import { drawBlock, fit, FONT, grain, outBack, outCubic, outExpo, progress, scoped, signature, sticker, upper, writeLines, type Stage } from './kit'

/** Screen-printed street poster: one sentence, as big as the paper allows. */
export function poster(s: Stage): void {
  const { ctx, W, H, box, ad, brief, pal, t } = s
  ctx.fillStyle = pal.accent
  ctx.fillRect(0, 0, W, H)

  const bottom = box.y + box.h
  const footH = 92
  // The line below the headline and the sticker share one row. The headline gets the rest.
  const rowH = ad.price ? 270 : ad.sub ? 170 : 0
  const { bottom: typeEnd } = drawBlock(
    ctx, upper(ad.headline, brief),
    { x: box.x, y: box.y, w: box.w, h: box.h - footH - rowH - 24 }, 30, pal.onAccent,
    { reveal: (i) => outExpo(progress(t, 0.08 + i * 0.1, 0.75)) },
  )
  const room = bottom - footH - typeEnd
  const r = Math.min(190, (room / 2) * 0.98)
  const sub = ad.sub
    ? fit(ctx, ad.sub, FONT.heavy, { w: ad.price ? box.w - r * 2 - 30 : box.w, h: room * 0.74, min: 28, max: 96, leading: 1.04 })
    : { size: 0, lines: [] }
  const subH = sub.lines.length * sub.size * 1.04

  const late = outCubic(progress(t, 0.75, 0.4))
  scoped(ctx, () => {
    ctx.globalAlpha = late
    writeLines(ctx, sub.lines, box.x, typeEnd + (room - subH) / 2 + sub.size * 0.17, sub.size, 1.04, { font: FONT.heavy, color: pal.onAccent })
    ctx.fillStyle = pal.onAccent
    ctx.fillRect(box.x, bottom - footH, box.w * late, 9)
    signature(ctx, brief, { x: box.x, y: bottom - 60, w: box.w, h: 54 }, pal.onAccent)
  })
  grain(s, 0.14)
  sticker(
    ctx, ad.price, box.x + box.w - r + 16, typeEnd + room / 2, r,
    pal.onAccent === '#ffffff' ? '#ffffff' : pal.ink, pal.onAccent === '#ffffff' ? pal.ink : '#ffffff',
    -0.17, outBack(progress(t, 1.05, 0.45)),
  )
}
