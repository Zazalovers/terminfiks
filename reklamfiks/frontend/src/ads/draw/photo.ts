import { contactOf, cover, drawBlock, fit, FONT, grain, inOutCubic, outBack, outCubic, outExpo, placeOf, progress, scoped, sticker, STILL, upper, write, writeLines, type Stage } from './kit'

/** The owner's own photo, full size, with the sentence on top. */
export function photo(s: Stage): void {
  const { ctx, W, H, box, ad, brief, pal, t } = s
  ctx.fillStyle = pal.deep
  ctx.fillRect(0, 0, W, H)
  if (s.photo) cover(ctx, s.photo, { x: 0, y: 0, w: W, h: H }, t === STILL ? 1 : 1.14 - 0.14 * inOutCubic(progress(t, 0, 3.4)))

  // Darker towards the text, so white type is readable on any photo.
  const bottom = box.y + box.h
  const shade = ctx.createLinearGradient(0, H * 0.28, 0, bottom)
  shade.addColorStop(0, 'rgba(0,0,0,0)')
  shade.addColorStop(0.5, 'rgba(0,0,0,.5)')
  shade.addColorStop(1, 'rgba(0,0,0,.86)')
  ctx.fillStyle = shade
  ctx.fillRect(0, 0, W, H)

  // Name on a strip of the brand colour, like a shop sign.
  const name = fit(ctx, brief.name, FONT.label, { w: box.w * 0.6, h: 80, min: 30, max: 62, leading: 1 })
  ctx.font = FONT.label(name.size)
  const nameW = ctx.measureText(brief.name).width + 48
  const slide = outExpo(progress(t, 0.15, 0.6))
  scoped(ctx, () => {
    ctx.beginPath()
    ctx.rect(box.x, box.y, nameW * slide, name.size * 1.4)
    ctx.clip()
    ctx.fillStyle = pal.accent
    ctx.fillRect(box.x, box.y, nameW, name.size * 1.4)
    write(ctx, brief.name, box.x + 24, box.y + name.size * 1.05, { font: FONT.label(name.size), color: pal.onAccent })
  })

  const late = outCubic(progress(t, 0.9, 0.4))
  const info = [placeOf(brief), contactOf(brief)].filter((v, i, all) => v && all.indexOf(v) === i)
  const infoSize = 38
  const infoH = info.length * infoSize * 1.3
  const sub = ad.sub ? fit(ctx, ad.sub, FONT.bold, { w: box.w, h: 120, min: 28, max: 54, leading: 1.14 }) : { size: 0, lines: [] }
  const subH = sub.lines.length * sub.size * 1.14
  scoped(ctx, () => {
    ctx.globalAlpha = late
    writeLines(ctx, sub.lines, box.x, bottom - infoH - subH - 14, sub.size, 1.14, { font: FONT.bold, color: '#ffffff' })
    writeLines(ctx, info, box.x, bottom - infoH + 14, infoSize, 1.3, { font: FONT.text, color: 'rgba(255,255,255,.86)' })
  })

  const typeBottom = bottom - infoH - subH - 52
  const typeH = s.format === 'story' ? 560 : s.format === 'square' ? 330 : 470
  drawBlock(ctx, upper(ad.headline, brief), { x: box.x, y: typeBottom - typeH, w: box.w, h: typeH }, 22, '#ffffff', {
    valign: 'bottom', maxLines: 3, reveal: (i) => outExpo(progress(t, 0.3 + i * 0.1, 0.75)),
  })
  grain(s, 0.08)
  const r = s.format === 'square' ? 112 : 138
  sticker(ctx, ad.price, box.x + box.w - r, box.y + r + 6, r, pal.accent, pal.onAccent, 0.16, outBack(progress(t, 1.1, 0.45)))
}
