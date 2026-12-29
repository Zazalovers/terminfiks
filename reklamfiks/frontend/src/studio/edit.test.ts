import { describe, expect, it } from 'vitest'
import { writePack } from '../ads/copybank'
import { EMPTY_BRIEF, type Brief } from '../ads/types'
import { toPack } from '../lib/brief'
import { changeBrief, changeDesign, fieldsOf, fillGaps, issuesOf, lookOf, missingFor, openPack, tagsIn, withWords, foundAnything } from './edit'

const brief: Brief = {
  ...EMPTY_BRIEF, name: 'Barber Shala', city: 'Winterthur', phone: '052 000 12 34', hours: 'Di–Sa 9–19 Uhr', offer: 'Schnitt + Bart', price: 'CHF 45',
  services: [{ label: 'Schnitt', price: 'CHF 30' }, { label: 'Bart', price: 'CHF 20' }],
}
const pack = writePack(brief, false, ['poster', 'pricetag', 'chat'])

describe('fieldsOf: only what the picture shows can be edited', () => {
  it('follows the design', () => {
    expect(fieldsOf(pack.ads[2], 2)).toEqual(['headline', 'chat', 'cta'])
    expect(fieldsOf(pack.ads[0], 1)).toEqual(['headline', 'sub', 'price'])
  })
  it('adds the call to action to the first ad, because it closes the Reel', () => {
    expect(fieldsOf(pack.ads[0], 0)).toContain('cta')
  })
  it('asks for one price on a receipt without a list', () => {
    const [receipt] = writePack(brief, false, ['receipt']).ads
    expect(fieldsOf(receipt, 1)).not.toContain('price')
    expect(fieldsOf({ ...receipt, items: [] }, 1)).toContain('price')
  })
})

describe('missingFor: a design without its facts would be half empty', () => {
  it('names what is missing', () => {
    expect(missingFor('pricetag', { ...brief, price: '' }, false)).toBe('price')
    expect(missingFor('tearoff', { ...brief, phone: '', instagram: '' }, false)).toBe('contact')
    expect(missingFor('receipt', { ...brief, price: '', services: [] }, false)).toBe('price')
    expect(missingFor('photo', brief, false)).toBe('photo')
    expect(missingFor('photo', brief, true)).toBeNull()
    expect(missingFor('poster', { ...EMPTY_BRIEF, name: 'X' }, false)).toBeNull()
  })
})

describe('changeDesign', () => {
  it('brings the words that belong to the new design', () => {
    const next = changeDesign(pack, 0, 'receipt').ads[0]
    expect(next.design).toBe('receipt')
    expect(next.headline).toBe('Die Rechnung, bitte.')
  })
  it('keeps every word that was changed by hand', () => {
    const own = { ...pack, ads: pack.ads.map((ad, i) => (i ? ad : { ...ad, headline: 'Feierabend? Bart ab.' })) }
    const next = changeDesign(own, 0, 'receipt').ads[0]
    expect(next.headline).toBe('Feierabend? Bart ab.')
    expect(next.sub).toBe('Damit du den Preis schon vorher kennst.')
  })
  it('does not say the same as another ad in the pack', () => {
    const { ads } = changeDesign(pack, 2, 'poster')
    expect(ads[2].headline).not.toBe(ads[0].headline)
  })
  it('goes there and back without losing anything', () => {
    expect(changeDesign(changeDesign(pack, 0, 'neon'), 0, 'poster')).toEqual(pack)
  })
})

describe('changeBrief: the shop details were corrected', () => {
  it('updates prices and services everywhere', () => {
    const next = changeBrief(pack, { ...brief, price: 'CHF 50' })
    expect(next.brief.price).toBe('CHF 50')
    expect(next.ads.every((ad) => ad.price === 'CHF 50')).toBe(true)
    expect(JSON.stringify(next)).not.toContain('CHF 45')
  })
  it('keeps changed words, and the fact check then finds the old price in them', () => {
    const own = { ...pack, ads: pack.ads.map((ad, i) => (i ? ad : { ...ad, headline: 'Bart ab für CHF 45.' })) }
    const next = changeBrief(own, { ...brief, price: 'CHF 50' })
    expect(next.ads[0].headline).toBe('Bart ab für CHF 45.')
    expect(issuesOf(next.ads[0], 0, next.brief)).toEqual([{ kind: 'number', text: 'CHF 45', field: 'headline' }])
  })
  it('changes nothing when nothing changed', () => {
    expect(changeBrief(pack, { ...brief })).toEqual(pack)
  })
  it('writes in the new language', () => {
    expect(changeBrief(pack, { ...brief, language: 'sq' })).toEqual(writePack({ ...brief, language: 'sq' }, false, ['poster', 'pricetag', 'chat']))
  })
})

describe('withWords: what the AI wrote', () => {
  const answer = {
    ads: [1, 2, 3].map((n) => ({ headline: `Titel ${n}`, sub: 's', cta: 'Komm', caption: 'c', hashtags: ['winterthur'], price: 'CHF 1' })),
    chat: [{ from: 'customer', text: 'Hoi' }], tip: 'Abends schalten.',
  }
  it('takes words, chat and tip, but never prices (rule A1)', () => {
    const next = withWords(pack, answer)
    expect(next.ads.map((ad) => ad.headline)).toEqual(['Titel 1', 'Titel 2', 'Titel 3'])
    expect(next.ads.every((ad) => ad.price === 'CHF 45' && ad.items.length === 2 && ad.chat[0].text === 'Hoi')).toBe(true)
    expect(next.plan?.tip).toBe('Abends schalten.')
    expect(next.source).toBe('ai')
  })
  it('keeps the old words when an answer is empty or broken', () => {
    expect(withWords(pack, { ads: [{}, null, { headline: '' }] }).ads).toEqual(pack.ads)
    expect(withWords(pack, 'oops').ads).toEqual(pack.ads)
  })
})

describe('issuesOf', () => {
  it('ignores words that are not printed anywhere', () => {
    const chat = { ...pack.ads[2], sub: 'Seit 1999' }
    expect(issuesOf(chat, 2, brief)).toEqual([])
    expect(issuesOf({ ...chat, caption: 'Seit 1999' }, 2, brief)).toHaveLength(1)
  })
})

describe('lookOf: are the saved files still right?', () => {
  it('survives saving and loading', () => {
    expect(lookOf(toPack(JSON.parse(JSON.stringify(pack)))!, '')).toBe(lookOf(pack, ''))
  })
  it('changes with everything that can be seen, and only with that', () => {
    const edit = (change: object) => lookOf({ ...pack, ads: pack.ads.map((ad, i) => (i ? ad : { ...ad, ...change })) }, '')
    const now = lookOf(pack, '')
    expect(edit({ caption: 'anders', hashtags: [] })).toBe(now)
    expect(edit({ headline: 'anders' })).not.toBe(now)
    expect(edit({ design: 'neon' })).not.toBe(now)
    expect(lookOf({ ...pack, brief: { ...brief, accent: '#000000' } }, '')).not.toBe(now)
    expect(lookOf(pack, '2026-12-29')).not.toBe(now)
  })
})

describe('openPack: what the editor starts with', () => {
  const data = { brief, design: {}, sentAt: null, earlier: [] }
  it('writes a new pack', () => {
    const { pack: opened, isNew } = openPack(data)
    expect(isNew).toBe(true)
    expect(opened).toEqual(writePack(brief))
  })
  it('does not repeat the packs before', () => {
    const first = openPack(data).pack
    const earlier = [first.ads.map(({ design, headline }) => ({ design, headline }))]
    const second = openPack({ ...data, earlier }).pack
    expect(second.ads.some((ad) => earlier[0].some((old) => old.design === ad.design || old.headline === ad.headline))).toBe(false)
  })
  it('says something else when a design has to come back', () => {
    const cafe: Brief = { ...EMPTY_BRIEF, name: 'Café Drita', category: 'cafe', city: 'Prishtinë' }
    const packs = [openPack({ ...data, brief: cafe }).pack]
    for (let week = 2; week <= 3; week++) {
      const earlier = packs.map((p) => p.ads.map(({ design, headline }) => ({ design, headline })))
      packs.unshift(openPack({ ...data, brief: cafe, earlier }).pack)
    }
    const posters = packs.flatMap((p) => p.ads).filter((ad) => ad.design === 'poster').map((ad) => ad.headline)
    expect(new Set(posters.slice(0, 2)).size).toBe(Math.min(2, posters.length))
  })
  it('opens what was saved', () => {
    const own = { ...pack, ads: pack.ads.map((ad) => ({ ...ad, headline: 'Meins' })) }
    expect(openPack({ ...data, design: own })).toEqual({ pack: own, isNew: false })
  })
  it('takes corrected details into a draft, but never into something that was sent', () => {
    const corrected = { ...brief, price: 'CHF 50' }
    expect(openPack({ ...data, design: pack, brief: corrected }).pack.ads[0].price).toBe('CHF 50')
    expect(openPack({ ...data, design: pack, brief: corrected, sentAt: '2026-12-29T10:00:00Z' }).pack).toEqual(pack)
  })
})

describe('fillGaps: what the AI read from a screenshot', () => {
  const found = {
    name: 'BERBER SHALA', category: 'barber', city: 'Prishtinë', address: '', phone: '+383 44 000 111', instagram: 'berber.shala', hours: 'Mo–Sa 9–19',
    services: [{ label: 'Prerje', price: '€7' }], details: 'Seit 2019', accent: '#0044aa',
  }
  it('fills empty fields and never touches what was typed', () => {
    const next = fillGaps({ ...EMPTY_BRIEF, name: 'Berber Shala', category: 'other' }, found, false)
    expect(next.name).toBe('Berber Shala')
    expect(next.city).toBe('Prishtinë')
    expect(next.services).toEqual([{ label: 'Prerje', price: '€7' }])
    expect(next.category).toBe('barber')
    expect(next.accent).toBe('#0044aa')
  })
  it('keeps the kind and the colour of a shop that is already there', () => {
    const next = fillGaps({ ...brief, accent: '#112233' }, found, true)
    expect(next.accent).toBe('#112233')
    expect(next.services).toEqual(brief.services)
  })
  it('survives nonsense', () => {
    expect(fillGaps(brief, null, false)).toEqual(brief)
    expect(fillGaps(brief, 'sorry', false)).toEqual(brief)
    expect(fillGaps({ ...brief, accent: '#112233' }, { accent: 'blue' }, false).accent).toBe('#112233')
  })
})

it('tagsIn reads tags however they are typed', () => {
  expect(tagsIn('#berber prishtinë,mode  ##fade')).toEqual(['#berber', '#prishtinë', '#mode', '#fade'])
  expect(tagsIn('  # ')).toEqual([])
})

it('foundAnything knows when a picture had nothing about a shop on it', () => {
  const nothing = { name: '', category: 'other', city: '', address: '', phone: '', instagram: '', hours: '', services: [], details: '', accent: '' }
  expect(foundAnything(nothing)).toBe(false)
  expect(foundAnything(null)).toBe(false)
  expect(foundAnything({ ...nothing, hours: '9–19' })).toBe(true)
  expect(foundAnything({ ...nothing, services: [{ label: 'Bart', price: 'CHF 20' }] })).toBe(true)
})
