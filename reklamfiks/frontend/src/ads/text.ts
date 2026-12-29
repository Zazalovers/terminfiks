// Text layout for the canvas. `measure` is passed in, so the logic can be tested without a browser.

export type Measure = (text: string, size: number) => number

/** Breaks text into lines. A word that is wider than a whole line is split with a hyphen. */
export function wrap(text: string, maxWidth: number, size: number, measure: Measure): string[] {
  const lines: string[] = []
  for (const paragraph of text.split('\n')) {
    let line = ''
    for (const word of paragraph.split(/\s+/).filter(Boolean)) {
      const next = line ? `${line} ${word}` : word
      if (measure(next, size) <= maxWidth) {
        line = next
        continue
      }
      if (line) lines.push(line)
      line = word
      while (measure(line, size) > maxWidth && line.length > 2) {
        let cut = line.length - 1
        while (cut > 1 && measure(`${line.slice(0, cut)}-`, size) > maxWidth) cut--
        lines.push(`${line.slice(0, cut)}-`)
        line = line.slice(cut)
      }
    }
    if (line) lines.push(line)
  }
  return lines
}

export interface FitBox {
  w: number
  h: number
  min: number
  max: number
  /** Line height as a multiple of the font size. */
  leading: number
}

/** The biggest font size at which the text fits the box without splitting a word. */
export function fitText(text: string, box: FitBox, measure: Measure): { size: number; lines: string[] } {
  const words = text.split(/\s+/).filter(Boolean)
  const fits = (size: number) =>
    words.every((w) => measure(w, size) <= box.w) &&
    wrap(text, box.w, size, measure).length * size * box.leading <= box.h
  let low = Math.floor(box.min)
  let high = Math.floor(box.max)
  while (low < high) {
    const mid = Math.ceil((low + high) / 2)
    if (fits(mid)) low = mid
    else high = mid - 1
  }
  return { size: low, lines: balance(text, box.w, low, measure) }
}

/** Same number of lines, but of similar length, so no single word is left alone at the end. */
function balance(text: string, maxWidth: number, size: number, measure: Measure): string[] {
  const lines = wrap(text, maxWidth, size, measure)
  if (lines.length < 2) return lines
  let best = lines
  for (let width = maxWidth * 0.97; width > maxWidth * 0.45; width -= maxWidth * 0.03) {
    const narrower = wrap(text, width, size, measure)
    if (narrower.length > lines.length || narrower.some((l) => l.endsWith('-') && !text.includes(l))) break
    best = narrower
  }
  return best
}

export interface BlockLine {
  text: string
  size: number
}

/**
 * Poster type: the words are split into lines so that every line, set as wide as the poster,
 * fills the height as well as possible.
 */
export function blockLines(
  text: string,
  box: { w: number; h: number; gap: number; capHeight: number; maxLines?: number },
  measure: Measure,
): BlockLine[] {
  const words = text.split(/\s+/).filter(Boolean)
  if (words.length === 0) return []
  const maxLines = Math.min(words.length, box.maxLines ?? 6)

  let best: { lines: BlockLine[]; score: number } | null = null
  const consider = (texts: string[]) => {
    const lines = texts.map((t) => ({ text: t, size: box.w / measure(t, 1) }))
    const gaps = box.gap * (lines.length - 1)
    const height = lines.reduce((sum, l) => sum + l.size * box.capHeight, 0)
    const scale = Math.min(1, (box.h - gaps) / height)
    const sizes = lines.map((l) => l.size)
    const contrast = Math.max(...sizes) / Math.min(...sizes)
    // Full height is good, shrinking is bad, one giant line next to a tiny one is bad.
    const score = (Math.min(height + gaps, box.h) / box.h) * scale ** 2 - Math.max(0, contrast - 2.6) * 0.12
    if (!best || score > best.score) {
      best = { lines: lines.map((l) => ({ text: l.text, size: l.size * scale })), score }
    }
  }

  const split = (start: number, done: string[]) => {
    if (start === words.length) return consider(done)
    if (done.length === maxLines) return
    // Long texts: at least two words a line, or the number of splits explodes.
    const shortest = words.length > 12 ? 2 : 1
    for (let end = start + shortest; end <= words.length; end++) {
      split(end, [...done, words.slice(start, end).join(' ')])
    }
  }
  split(0, [])
  if (!best) consider([words.join(' ')])
  return best!.lines
}
