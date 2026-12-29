import { drawAd, FORMATS, makeReel, STILL, watermark, type Format, type Photo } from './draw'
import { loadAdFonts } from './fonts'
import type { AdCopy, AdPack, Brief } from './types'

// Turns a pack into files. Everything happens in the browser, so no video server has to be paid.

interface PackFile {
  /** preview = small and watermarked, final = what the owner pays for. */
  variant: 'preview' | 'final'
  /** e.g. "ad-1-feed.jpg", "reel.mp4" */
  name: string
  blob: Blob
}

function canvasOf(format: Format, width: number): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } {
  const { w, h } = FORMATS[format]
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = Math.round((h * width) / w)
  const ctx = canvas.getContext('2d')!
  ctx.scale(width / w, width / w)
  return { canvas, ctx }
}

const textOf = (ads: AdCopy[], brief: Brief) => JSON.stringify([ads, brief])

async function renderStill(
  ad: AdCopy, brief: Brief, photo: Photo | null, format: Format, options: { width: number; mark: boolean },
): Promise<Blob> {
  await loadAdFonts(textOf([ad], brief))
  const { canvas, ctx } = canvasOf(format, options.width)
  drawAd(ctx, format, ad, brief, photo, STILL)
  if (options.mark) watermark(ctx, FORMATS[format].w, FORMATS[format].h, brief.language)
  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('toBlob returned nothing'))), 'image/jpeg', options.mark ? 0.8 : 0.93),
  )
}

const REEL_FPS = 30

/** Old browsers can play videos but not make them. */
export class NoVideoError extends Error {}

/**
 * Encodes the Reel as MP4. H.264 is what Instagram wants. Browsers without an H.264 encoder
 * (some Linux builds) get VP9 in the MP4, good enough to look at; `playsOnInstagram` says which.
 */
export async function renderReel(
  ads: AdCopy[], brief: Brief, photo: Photo | null,
  options: { width: number; mark: boolean; onProgress?: (share: number) => void; signal?: AbortSignal },
): Promise<{ blob: Blob; playsOnInstagram: boolean }> {
  // The encoder is big and only needed here.
  const { BufferTarget, CanvasSource, getFirstEncodableVideoCodec, Mp4OutputFormat, Output, QUALITY_HIGH, QUALITY_MEDIUM } = await import('mediabunny')
  await loadAdFonts(textOf(ads, brief))
  const { canvas, ctx } = canvasOf('story', options.width)
  const { w, h } = FORMATS.story
  const codec = await getFirstEncodableVideoCodec(['avc', 'vp9', 'av1'], { width: canvas.width, height: canvas.height })
  if (!codec) throw new NoVideoError('This browser cannot encode video.')

  const reel = makeReel(ads, brief, photo)
  const output = new Output({ format: new Mp4OutputFormat(), target: new BufferTarget() })
  const source = new CanvasSource(canvas, { codec, quality: options.mark ? QUALITY_MEDIUM : QUALITY_HIGH, keyFrameInterval: 1 })
  output.addVideoTrack(source, { frameRate: REEL_FPS })
  await output.start()

  const frames = Math.round(reel.seconds * REEL_FPS)
  for (let i = 0; i < frames; i++) {
    if (options.signal?.aborted) {
      await output.cancel()
      throw new DOMException('Stopped', 'AbortError')
    }
    reel.draw(ctx, i / REEL_FPS)
    if (options.mark) watermark(ctx, w, h, brief.language)
    await source.add(i / REEL_FPS, 1 / REEL_FPS)
    options.onProgress?.((i + 1) / frames)
  }
  await output.finalize()
  return { blob: new Blob([output.target.buffer!], { type: 'video/mp4' }), playsOnInstagram: codec === 'avc' }
}

/** All files of a pack: small watermarked ones for the sample link, clean ones for after the payment. */
export async function renderPack(
  pack: AdPack, photo: Photo | null, onProgress: (share: number) => void, signal?: AbortSignal,
): Promise<{ files: PackFile[]; playsOnInstagram: boolean }> {
  const { ads, brief } = pack
  const files: PackFile[] = []
  // Stills take a tenth of the time, the two videos the rest.
  const stills = ads.length * 4 + 1
  const still = async (variant: PackFile['variant'], i: number, format: Format) => {
    const preview = variant === 'preview'
    const blob = await renderStill(ads[i], brief, photo, format, { width: preview ? 540 : 1080, mark: preview })
    files.push({ variant, name: `ad-${i + 1}-${format}.jpg`, blob })
    onProgress((files.length / stills) * 0.1)
  }
  // Stands in for the Reel until it plays, and iPhones that save power wait for a tap.
  await still('preview', 0, 'story')
  for (let i = 0; i < ads.length; i++) {
    signal?.throwIfAborted()
    await still('preview', i, 'feed')
    for (const format of ['feed', 'story', 'square'] as const) await still('final', i, format)
  }
  const preview = await renderReel(ads, brief, photo, { width: 360, mark: true, signal, onProgress: (p) => onProgress(0.1 + p * 0.25) })
  const final = await renderReel(ads, brief, photo, { width: 1080, mark: false, signal, onProgress: (p) => onProgress(0.35 + p * 0.65) })
  files.push({ variant: 'preview', name: 'reel.mp4', blob: preview.blob }, { variant: 'final', name: 'reel.mp4', blob: final.blob })
  return { files, playsOnInstagram: final.playsOnInstagram }
}
