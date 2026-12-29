import { useEffect, useRef, useState, type RefObject } from 'react'
import { drawAd, FORMATS, makeReel, STILL, type Format, type Photo } from '../ads/draw'
import { loadAdFonts } from '../ads/fonts'
import type { AdCopy, Brief } from '../ads/types'
import { calm } from '../lib/calm'

/** Goes up when the letters of this text can be drawn. 0 = nothing to draw with yet. */
function useAdFonts(text: string): number {
  const [version, setVersion] = useState(0)
  useEffect(() => {
    let here = true
    // Without a connection, plain letters are better than an empty box. Making the files is stricter: that stops.
    void loadAdFonts(text).catch(() => {}).then(() => here && setVersion((v) => v + 1))
    return () => {
      here = false
    }
  }, [text])
  return version
}

function useWidth(ref: RefObject<HTMLElement | null>): number {
  const [width, setWidth] = useState(0)
  useEffect(() => {
    const element = ref.current
    if (!element) return
    const observer = new ResizeObserver(([entry]) => setWidth(Math.round(entry.contentRect.width)))
    observer.observe(element)
    return () => observer.disconnect()
  }, [ref])
  return width
}

/** Sharp on every screen, but never more pixels than the finished ad has. */
function prepare(canvas: HTMLCanvasElement, width: number, format: Format): CanvasRenderingContext2D {
  const { w, h } = FORMATS[format]
  const scale = Math.min(1, (width * devicePixelRatio) / w)
  canvas.width = Math.round(w * scale)
  canvas.height = Math.round(h * scale)
  const ctx = canvas.getContext('2d')!
  ctx.scale(scale, scale)
  return ctx
}

interface AdCanvasProps {
  ad: AdCopy
  brief: Brief
  photo?: Photo | null
  format?: Format
  /** Plays the entrance once on opening, and again whenever this changes. Leave it out for a still picture. */
  play?: string | number
  /** Seconds to wait before it plays. */
  delay?: number
  /** A small picture next to its name. Screen readers only need the name. */
  thumbnail?: boolean
  className?: string
}

/** One ad, drawn with the same code that makes the final file. */
export function AdCanvas({ ad, brief, photo = null, format = 'feed', play, delay = 0, thumbnail = false, className }: AdCanvasProps) {
  const ref = useRef<HTMLCanvasElement>(null)
  const width = useWidth(ref)
  const fonts = useAdFonts(JSON.stringify([ad, brief]))
  const entrance = useRef<{ play?: string | number; start: number }>({ start: 0 })
  const { w, h } = FORMATS[format]

  useEffect(() => {
    const canvas = ref.current
    if (!canvas || !width || !fonts) return
    const ctx = prepare(canvas, width, format)
    if (play === undefined || calm()) {
      drawAd(ctx, format, ad, brief, photo, STILL)
      return
    }
    // The same entrance goes on when the words change, so typing doesn't start it again.
    if (entrance.current.play !== play) entrance.current = { play, start: performance.now() + delay * 1000 }
    const { start } = entrance.current
    let frame = 0
    const step = (now: number) => {
      const t = Math.max(0, (now - start) / 1000)
      const done = t > 2.6
      drawAd(ctx, format, ad, brief, photo, done ? STILL : t)
      if (!done) frame = requestAnimationFrame(step)
    }
    step(performance.now())
    return () => cancelAnimationFrame(frame)
  }, [ad, brief, photo, format, width, fonts, play, delay])

  const label = thumbnail ? { 'aria-hidden': true } : { role: 'img', 'aria-label': [ad.headline, ad.sub].filter(Boolean).join(' ') }
  return <canvas ref={ref} {...label} className={className} style={{ aspectRatio: `${w} / ${h}` }} />
}

interface ReelCanvasProps {
  ads: AdCopy[]
  brief: Brief
  photo?: Photo | null
  playLabel: string
  pauseLabel: string
  className?: string
}

/** The Reel, playing in a loop while it can be seen. A tap stops it. */
export function ReelCanvas({ ads, brief, photo = null, playLabel, pauseLabel, className }: ReelCanvasProps) {
  const ref = useRef<HTMLCanvasElement>(null)
  const width = useWidth(ref)
  const fonts = useAdFonts(JSON.stringify([ads, brief]))
  const [playing, setPlaying] = useState(() => !calm())
  const time = useRef(0)

  useEffect(() => {
    const canvas = ref.current
    if (!canvas || !width || !fonts) return
    const ctx = prepare(canvas, width, 'story')
    const reel = makeReel(ads, brief, photo)
    let frame = 0
    let before = 0
    // Stopped, it shows a moment where the first ad is complete.
    reel.draw(ctx, playing ? time.current % reel.seconds : 2)
    if (!playing) return
    const step = (now: number) => {
      if (before) time.current = (time.current + Math.min(0.1, (now - before) / 1000)) % reel.seconds
      before = now
      reel.draw(ctx, time.current)
      frame = requestAnimationFrame(step)
    }
    const seen = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(frame)
      before = 0
      if (entry.isIntersecting) frame = requestAnimationFrame(step)
    })
    seen.observe(canvas)
    return () => {
      seen.disconnect()
      cancelAnimationFrame(frame)
    }
  }, [ads, brief, photo, width, fonts, playing])

  return (
    <button type="button" className={`reel ${className ?? ''}`} aria-label={playing ? pauseLabel : playLabel} onClick={() => setPlaying(!playing)}>
      <canvas ref={ref} style={{ aspectRatio: '9 / 16' }} />
      {!playing && (
        <svg className="reel__play" viewBox="0 0 64 64" aria-hidden="true">
          <path d="M22 14v36l30-18z" />
        </svg>
      )}
    </button>
  )
}
