import { describe, expect, it } from 'vitest'
import { blockLines, fitText, wrap } from './text'

// A fake font: every character is half as wide as the font size.
const measure = (text: string, size: number) => text.length * size * 0.5

describe('wrap', () => {
  it('breaks at spaces', () => {
    expect(wrap('eins zwei drei', 100, 20, measure)).toEqual(['eins zwei', 'drei'])
  })
  it('keeps manual line breaks', () => {
    expect(wrap('eins\nzwei', 1000, 20, measure)).toEqual(['eins', 'zwei'])
  })
  it('splits a word that is wider than the line, with a hyphen', () => {
    const lines = wrap('Fahrzeugaufbereitung', 100, 20, measure)
    expect(lines.length).toBeGreaterThan(1)
    expect(lines.every((l) => measure(l, 20) <= 100)).toBe(true)
    expect(lines.slice(0, -1).every((l) => l.endsWith('-'))).toBe(true)
    expect(lines.join('').replaceAll('-', '')).toBe('Fahrzeugaufbereitung')
  })
  it('gives no lines for empty text', () => {
    expect(wrap('  ', 100, 20, measure)).toEqual([])
  })
})

describe('fitText', () => {
  it('uses the biggest size that fits the box', () => {
    const { size, lines } = fitText('Hallo', { w: 500, h: 1000, min: 10, max: 400, leading: 1 }, measure)
    expect(lines).toEqual(['Hallo'])
    expect(size).toBe(200)
  })
  it('stays inside the box in both directions', () => {
    const box = { w: 300, h: 200, min: 8, max: 300, leading: 1.1 }
    const { size, lines } = fitText('Heute kochst du nicht, komm lieber zu uns', box, measure)
    expect(lines.length * size * 1.1).toBeLessThanOrEqual(200)
    expect(lines.every((l) => measure(l, size) <= 300)).toBe(true)
  })
  it('never breaks a word just to make the text bigger', () => {
    const { lines } = fitText('Fahrzeugaufbereitung', { w: 300, h: 900, min: 8, max: 300, leading: 1 }, measure)
    expect(lines).toEqual(['Fahrzeugaufbereitung'])
  })
})

describe('blockLines (poster type: every line fills the width)', () => {
  it('returns lines that each fill the width and fit the height', () => {
    const lines = blockLines('Haare wachsen. Wir schneiden.', { w: 900, h: 1000, gap: 10, capHeight: 0.7 }, measure)
    const height = lines.reduce((sum, l) => sum + l.size * 0.7, 0) + 10 * (lines.length - 1)
    expect(height).toBeLessThanOrEqual(1000.001)
    expect(lines.map((l) => l.text).join(' ')).toBe('Haare wachsen. Wir schneiden.')
    expect(lines.every((l) => measure(l.text, l.size) <= 900.001)).toBe(true)
  })
  it('scales down instead of overflowing when the text is one short word', () => {
    const [line] = blockLines('Ja', { w: 900, h: 300, gap: 0, capHeight: 0.7 }, measure)
    expect(line.size * 0.7).toBeLessThanOrEqual(300.001)
  })
})
