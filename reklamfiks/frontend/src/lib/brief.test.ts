import { describe, expect, it } from 'vitest'
import { EMPTY_BRIEF } from '../ads/types'
import { toBrief, toPack } from './brief'

// Requests from the landing page can contain anything. They must not break the studio.
describe('toBrief', () => {
  it('fills what is missing', () => {
    expect(toBrief({ name: 'Kafe Rrapi' })).toEqual({ ...EMPTY_BRIEF, name: 'Kafe Rrapi' })
  })

  it.each([null, undefined, 7, 'text', [], { name: { evil: true }, services: 'x', accent: 'red;}' }])('survives %j', (input) => {
    expect(toBrief(input)).toEqual(EMPTY_BRIEF)
  })

  it('only accepts known words and real colours', () => {
    const brief = toBrief({ category: 'spaceship', language: 'xx', accent: '#12ab9F' })
    expect(brief.category).toBe('other')
    expect(brief.language).toBe('de')
    expect(brief.accent).toBe('#12ab9f')
  })

  it('cuts very long texts and lists', () => {
    const brief = toBrief({ name: 'x'.repeat(500), services: Array.from({ length: 50 }, () => ({ label: 'a', price: '1' })) })
    expect(brief.name).toHaveLength(80)
    expect(brief.services).toHaveLength(8)
  })

  it('drops services without a name', () => {
    expect(toBrief({ services: [{ label: ' ', price: '3' }, { label: 'Schnitt', price: 'CHF 30' }, null] }).services).toEqual([{ label: 'Schnitt', price: 'CHF 30' }])
  })
})

describe('toPack', () => {
  it('is null for a pack that was never designed', () => {
    expect(toPack({})).toBeNull()
    expect(toPack({ ads: [] })).toBeNull()
  })

  it('repairs what it can', () => {
    const pack = toPack({ brief: { name: 'Rrapi' }, ads: [{ design: 'hologram', headline: 5, hashtags: ['#a', 3], chat: [{ from: 'boss', text: 'hi' }] }] })!
    expect(pack.ads[0]).toMatchObject({ design: 'poster', headline: '', hashtags: ['#a'], chat: [{ from: 'shop', text: 'hi' }], items: [] })
    expect(pack.source).toBe('builtin')
    expect(pack.plan).toBeNull()
  })
})
