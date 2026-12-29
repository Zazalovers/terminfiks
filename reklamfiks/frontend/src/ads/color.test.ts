import { describe, expect, it } from 'vitest'
import { contrast, palette } from './color'

describe('palette', () => {
  it('knows black on white', () => {
    expect(contrast('#000000', '#ffffff')).toBeCloseTo(21, 1)
  })
  it('keeps text readable on any brand colour', () => {
    const colours = ['#f2541b', '#ffe600', '#0057ff', '#777777', '#00a86b', '#111111', '#ffffff', '#ff69b4', '#8b0000']
    for (const c of colours) {
      const p = palette(c)
      expect(contrast(p.accent, p.onAccent), `on ${c}`).toBeGreaterThanOrEqual(4.3)
      expect(contrast(p.deep, p.onDeep), `deep ${c}`).toBeGreaterThanOrEqual(7)
      expect(contrast(p.soft, p.ink), `soft ${c}`).toBeGreaterThanOrEqual(7)
      expect(contrast(p.accentOnLight, '#ffffff'), `light ${c}`).toBeGreaterThanOrEqual(3)
    }
  })
  it('falls back to a usable colour when the input is broken', () => {
    expect(palette('kaputt').accent).toBe('#f2541b')
  })
})
