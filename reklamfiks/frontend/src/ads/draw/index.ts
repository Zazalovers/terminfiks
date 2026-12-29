import type { AdCopy, Brief, DesignId, Lang } from '../types'
import { arch } from './arch'
import { chat } from './chat'
import {
  contactOf, drawBlock, fit, FONT, FORMATS, grain, inOutCubic, makeStage, outBack, outExpo, placeOf, progress, scoped, STILL, upper, write,
  type Ctx, type Format, type Photo, type Stage,
} from './kit'
import { neon } from './neon'
import { photo } from './photo'
import { poster } from './poster'
import { pricetag } from './pricetag'
import { receipt } from './receipt'
import { tearoff } from './tearoff'

export { FORMATS, STILL, type Format, type Photo } from './kit'

const DRAW: Record<DesignId, (stage: Stage) => void> = { poster, receipt, tearoff, pricetag, neon, chat, photo, arch }

/** Draws one ad, 1080 px wide. `t` in seconds for the video, or STILL for the picture. */
export function drawAd(ctx: Ctx, format: Format, ad: AdCopy, brief: Brief, image: Photo | null, t: number = STILL): void {
  const stage = makeStage(ctx, format, ad, brief, image, t)
  scoped(ctx, () => {
    ctx.beginPath()
    ctx.rect(0, 0, stage.W, stage.H)
    ctx.clip()
    // A photo ad without a photo would be an empty box.
    DRAW[ad.design === 'photo' && !image ? 'poster' : ad.design](stage)
  })
}

/** Seconds an ad needs until everything has arrived and could be read. */
export const sceneSeconds = (ad: AdCopy) => (ad.design === 'chat' ? 4.2 : ad.design === 'tearoff' || ad.design === 'receipt' ? 3.7 : 3.2)
export const END_SECONDS = 2.4
const WIPE = 0.36
/** The Reel starts a moment in: the first frame is also the cover, so it can't be an empty wall. */
const HEAD_START = 0.45

/** The last picture of a Reel: who, where, and how to reach them. */
function endCard(ctx: Ctx, ad: AdCopy, brief: Brief, t: number): void {
  const s = makeStage(ctx, 'story', ad, brief, null, t)
  const { W, H, box, pal } = s
  ctx.fillStyle = pal.deep
  ctx.fillRect(0, 0, W, H)
  const { bottom } = drawBlock(ctx, upper(brief.name, brief), { x: box.x, y: box.y + 60, w: box.w, h: 560 }, 24, '#ffffff', {
    maxLines: 3, reveal: (i) => outExpo(progress(t, 0.1 + i * 0.09, 0.6)),
  })
  const rows = [placeOf(brief), brief.hours, contactOf(brief)].filter((v, i, all) => v && all.indexOf(v) === i)
  rows.forEach((row, i) => {
    const p = outExpo(progress(t, 0.4 + i * 0.1, 0.5))
    const last = i === rows.length - 1
    const { size } = fit(ctx, row, last ? FONT.label : FONT.text, { w: box.w, h: 90, min: 30, max: last ? 104 : 52, leading: 1 })
    scoped(ctx, () => {
      ctx.globalAlpha = p
      write(ctx, row, box.x, bottom + 104 + i * 76 + (last ? 46 : 0), { font: (last ? FONT.label : FONT.text)(size), color: last ? pal.accentOnDark : 'rgba(255,255,255,.88)' })
    })
  })
  const pop = outBack(progress(t, 0.8, 0.4))
  if (pop > 0 && ad.cta) {
    scoped(ctx, () => {
      const y = bottom + 104 + rows.length * 76 + 70
      ctx.font = FONT.bold(54)
      const w = Math.min(box.w, ctx.measureText(ad.cta).width + 110)
      ctx.translate(box.x, y + 62)
      ctx.scale(pop, pop)
      ctx.beginPath()
      ctx.roundRect(0, -62, w, 124, 62)
      ctx.fillStyle = pal.accent
      ctx.fill()
      const { size } = fit(ctx, ad.cta, FONT.bold, { w: w - 90, h: 70, min: 28, max: 54, leading: 1 })
      write(ctx, ad.cta, w / 2, size * 0.34, { font: FONT.bold(size), color: pal.onAccent, align: 'center' })
    })
  }
  grain(s, 0.1)
}

export interface Reel {
  seconds: number
  draw: (ctx: Ctx, t: number) => void
}

/** All ads after each other plus the end card, as one 9:16 video. */
export function makeReel(ads: AdCopy[], brief: Brief, image: Photo | null): Reel {
  // cuts[i] = when scene i is fully on. The next scene pushes in from below just before that.
  const cuts: number[] = [-HEAD_START]
  for (const ad of ads) cuts.push(cuts[cuts.length - 1] + sceneSeconds(ad))
  const { w: W, h: H } = FORMATS.story

  const scene = (ctx: Ctx, i: number, t: number) => {
    // Scenes already start to move while they are being pushed in.
    const local = Math.max(0, t - cuts[i] + (i > 0 ? WIPE * 0.7 : 0))
    if (i < ads.length) drawAd(ctx, 'story', ads[i], brief, image, local)
    else endCard(ctx, ads[0], brief, local)
  }

  return {
    seconds: cuts[ads.length] + END_SECONDS,
    draw(ctx, t) {
      const i = cuts.filter((cut) => t >= cut).length - 1
      const next = cuts[i + 1]
      const p = next === undefined ? 0 : progress(t, next - WIPE, WIPE)
      if (p <= 0) return scene(ctx, i, t)
      const edge = H * (1 - inOutCubic(p))
      scoped(ctx, () => {
        ctx.translate(0, (edge - H) * 0.35)
        scene(ctx, i, t)
      })
      scoped(ctx, () => {
        ctx.beginPath()
        ctx.rect(0, edge, W, H - edge)
        ctx.clip()
        ctx.translate(0, edge)
        scene(ctx, i + 1, t)
      })
    },
  }
}

const SAMPLE: Record<Lang, string> = {
  sq: 'MOSTËR', de: 'MUSTER', en: 'SAMPLE', fr: 'EXEMPLE', it: 'ESEMPIO', mk: 'ПРИМЕР', tr: 'ÖRNEK', sr: 'PRIMER',
}

/** Diagonal text over the whole picture. For everything that leaves the studio before it is paid (rule A6). */
export function watermark(ctx: Ctx, W: number, H: number, language: Lang): void {
  const word = SAMPLE[language]
  scoped(ctx, () => {
    ctx.translate(W / 2, H / 2)
    ctx.rotate(-Math.PI / 7)
    ctx.font = FONT.heavy(74)
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    const step = ctx.measureText(word).width + 120
    const reach = Math.hypot(W, H) / 2
    for (let row = -Math.ceil(reach / 230); row <= reach / 230; row++) {
      for (let col = -Math.ceil(reach / step); col <= reach / step; col++) {
        const [x, y] = [(col + (row % 2 ? 0.5 : 0)) * step, row * 230]
        ctx.strokeStyle = 'rgba(0,0,0,.2)'
        ctx.lineWidth = 5
        ctx.strokeText(word, x, y)
        ctx.fillStyle = 'rgba(255,255,255,.34)'
        ctx.fillText(word, x, y)
      }
    }
  })
}
