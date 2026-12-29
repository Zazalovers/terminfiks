import { describe, expect, it } from 'vitest'
import { EMPTY_BRIEF } from '../types'
import { chatTimes } from './chat'
import { contactOf, initialOf, placeOf, progress, reachOf, splitPrice, STILL, swing } from './kit'

describe('splitPrice', () => {
  it.each([
    ['CHF 45', '', 'CHF', '45'],
    ['ab CHF 129', 'ab', 'CHF', '129'],
    ['2,50 €', '', '€', '2,50'],
    ["CHF 1'290.–", '', 'CHF', "1'290"],
    ['nga 5€', 'nga', '€', '5'],
    ['1200 den', '', 'den', '1200'],
    ['20%', '', '', '20%'],
    ['-20 %', '', '', '-20 %'],
    ['CHF 10–15', '', 'CHF', '10–15'],
    ['EUR 9.-', '', 'EUR', '9'],
  ])('%s', (price, before, currency, amount) => {
    expect(splitPrice(price)).toMatchObject({ before, currency, amount })
  })

  // A wrong price in an ad is worse than an ugly one.
  it.each(['gratis', 'CHF 45 statt 60', '2 für 1', '45 CHF pro Stunde'])('prints "%s" whole instead of dropping a part', (price) => {
    expect(splitPrice(price)).toEqual({ before: '', currency: '', amount: price })
  })
})

describe('time', () => {
  it('has arrived everywhere in the still picture', () => {
    expect(progress(STILL, 5, 1)).toBe(1)
    expect(swing(STILL, 0, 0.5, 5, 1)).toBe(0)
  })

  it('stays between 0 and 1', () => {
    expect(progress(0, 1, 1)).toBe(0)
    expect(progress(1.5, 1, 1)).toBe(0.5)
    expect(progress(9, 1, 1)).toBe(1)
  })

  it('lets the shop type before it answers, but not the customer', () => {
    const times = chatTimes([{ from: 'customer', text: 'a' }, { from: 'shop', text: 'b' }, { from: 'customer', text: 'c' }])
    expect(times[0].typing).toBe(times[0].at)
    expect(times[1].at).toBeGreaterThan(times[1].typing)
    expect(times[2].at).toBeGreaterThan(times[1].at)
  })
})

describe('shop details', () => {
  const brief = { ...EMPTY_BRIEF, name: '«Çaj & Byrek»', city: 'Prizren', instagram: '@caj.byrek' }

  it('takes the best way to reach the shop', () => {
    expect(contactOf({ ...brief, phone: '044 000 123' })).toBe('044 000 123')
    expect(contactOf(brief)).toBe('@caj.byrek')
    expect(contactOf({ ...brief, instagram: '' })).toBe('Prizren')
    // Next to the place, a contact line that repeats the place would look silly.
    expect(reachOf({ ...brief, instagram: '' })).toBe('')
  })

  it('leaves out what is missing', () => {
    expect(placeOf(brief)).toBe('Prizren')
    expect(initialOf(brief)).toBe('Ç')
  })
})
