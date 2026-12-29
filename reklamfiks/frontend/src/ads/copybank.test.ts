import { describe, expect, it } from 'vitest'
import { chooseDesigns, writePack } from './copybank'
import { checkFacts } from './facts'
import { CATEGORIES, DESIGNS, EMPTY_BRIEF, OFFLINE_LANGS, type Brief } from './types'

const full: Brief = {
  ...EMPTY_BRIEF,
  name: 'Studio Drita', city: 'Winterthur', address: 'Marktgasse 12', phone: '+41 79 123 45 67',
  instagram: 'studio.drita', hours: 'Di–Sa 9:00–18:30', offer: 'Waschen, Schneiden, Föhnen', price: 'CHF 78',
  services: [{ label: 'Schneiden', price: 'CHF 62' }, { label: 'Farbe', price: 'CHF 95' }],
}
const bare: Brief = { ...EMPTY_BRIEF, name: 'Studio Drita', city: 'Winterthur' }

const every = OFFLINE_LANGS.flatMap((language) =>
  CATEGORIES.flatMap((category) =>
    [full, bare].map((b) => ({ ...b, language, category }))),
)

describe('writePack: the built-in texts', () => {
  it('makes 3 different ads for every kind of shop in every built-in language', () => {
    for (const brief of every) {
      const { ads } = writePack(brief)
      expect(ads).toHaveLength(3)
      expect(new Set(ads.map((a) => a.design)).size, `${brief.language}/${brief.category}`).toBe(3)
      expect(new Set(ads.map((a) => a.headline)).size, `${brief.language}/${brief.category}`).toBe(3)
    }
  })
  it('never invents a number or a claim (rule A1)', () => {
    for (const brief of every) {
      for (const ad of writePack(brief).ads) expect(checkFacts(ad, brief), `${brief.language}/${brief.category}`).toEqual([])
    }
  })
  it('fits the designs: short headline, short button', () => {
    for (const brief of every) {
      for (const ad of writePack(brief).ads) {
        expect(ad.headline.length, ad.headline).toBeLessThanOrEqual(42)
        expect(ad.cta.length, ad.cta).toBeLessThanOrEqual(22)
      }
    }
  })
  it('leaves no holes when the shop told us almost nothing', () => {
    for (const brief of every) {
      for (const ad of writePack(brief).ads) {
        for (const text of [ad.headline, ad.sub, ad.cta, ad.caption, ...ad.chat.map((c) => c.text)]) {
          expect(text.trim(), ad.design).not.toBe('')
          expect(text).not.toMatch(/undefined|null|NaN|: *$|, *$|\{|\}| {2}|\n{3}/)
        }
      }
    }
  })
  it('writes another caption for every ad, or the profile looks like a mistake', () => {
    for (const language of OFFLINE_LANGS) {
      for (const category of CATEGORIES) {
        const { ads } = writePack({ ...full, language, category })
        expect(new Set(ads.map((ad) => ad.caption)).size).toBe(ads.length)
      }
    }
  })

  it('writes captions with the name and clean hashtags', () => {
    for (const brief of every) {
      for (const ad of writePack(brief).ads) {
        expect(ad.caption).toContain('Studio Drita')
        expect(ad.hashtags.length).toBeGreaterThanOrEqual(3)
        expect(ad.hashtags.every((h) => /^#[\p{L}\p{N}_]+$/u.test(h)), ad.hashtags.join(' ')).toBe(true)
      }
    }
  })
  it('uses Swiss spelling in German', () => {
    const german = every.filter((b) => b.language === 'de').map((b) => JSON.stringify(writePack(b)))
    expect(german.some((s) => s.includes('ß'))).toBe(false)
  })
})

describe('chooseDesigns: one ad to stop the thumb, one with the offer, one to act', () => {
  it('only picks designs the shop has facts for', () => {
    const designs = chooseDesigns(bare, false)
    expect(designs).not.toContain('pricetag')
    expect(designs).not.toContain('receipt')
    expect(designs).not.toContain('tearoff')
    expect(designs).not.toContain('neon')
    expect(designs).not.toContain('photo')
  })
  it('starts with the photo when there is one', () => {
    expect(['photo', 'arch']).toContain(chooseDesigns(full, true)[0])
  })
  it('shows the price when there is one', () => {
    expect(chooseDesigns(full, false).some((d) => d === 'pricetag' || d === 'receipt')).toBe(true)
  })
  it('does not give every shop in town the same three ads', () => {
    const names = ['Arbeni', 'Drita', 'Besa', 'Liri', 'Fade Lab', 'Kreshta', 'Salon 7', 'Vesa']
    const sets = new Set(names.map((name) => chooseDesigns({ ...full, name }, false).join()))
    expect(sets.size).toBeGreaterThanOrEqual(3)
  })
  it('gives a weekly shop other designs than last time, as far as there are any', () => {
    const first = chooseDesigns(full, false)
    const second = chooseDesigns(full, false, [first])
    expect(second.filter((d) => first.includes(d))).toEqual([])
    // Everything was used once, so the oldest comes back first.
    expect(chooseDesigns(full, false, [second, first])).toEqual(first)
  })
  it('finds something new every week, even for a shop with few details', () => {
    const few: Brief = { ...bare, category: 'barber', offer: 'Schnitt + Bart', price: 'CHF 45', phone: '079 000 12 34' }
    for (const name of ['Arbeni', 'Drita', 'Besa', 'Liri', 'Fade Lab', 'Kreshta', 'Salon 7', 'Vesa']) {
      const weeks: string[][] = []
      for (let week = 0; week < 6; week++) weeks.unshift(chooseDesigns({ ...few, name }, false, weeks))
      for (let i = 0; i < 5; i++) expect(weeks[i].filter((d) => weeks[i + 1].includes(d)).length, `${name}: ${weeks[i + 1]} then ${weeks[i]}`).toBeLessThanOrEqual(1)
    }
  })
  it('uses every design somewhere', () => {
    const used = new Set<string>()
    for (const photo of [true, false]) {
      for (const category of CATEGORIES) {
        for (const name of ['Arbeni', 'Drita', 'Besa', 'Liri', 'Fade Lab', 'Kreshta', 'Salon 7', 'Vesa']) {
          for (const d of chooseDesigns({ ...full, name, category }, photo)) used.add(d)
        }
      }
    }
    expect([...used].sort()).toEqual([...DESIGNS].sort())
  })
})
