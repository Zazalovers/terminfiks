import { describe, expect, it } from 'vitest'
import { checkFacts, numbersIn } from './facts'
import { EMPTY_BRIEF, type AdCopy, type Brief } from './types'

const brief: Brief = {
  ...EMPTY_BRIEF,
  name: 'Barber Arbeni', city: 'Zürich', phone: '+41 79 123 45 67', hours: 'Di–Sa 9:00–18:30',
  offer: 'Schnitt + Bart', price: 'CHF 45',
  services: [{ label: 'Schnitt', price: 'CHF 32.50' }],
}
const ad: AdCopy = {
  design: 'poster', headline: '', sub: '', cta: '', caption: '', hashtags: [], price: '', items: [], chat: [],
}

describe('numbersIn', () => {
  it('reads the same price in every way people write it', () => {
    for (const s of ['45', 'CHF 45', '45.–', '45.-', '45.00', '45,00 €', "€45"]) {
      expect(numbersIn(s), s).toEqual(['45'])
    }
  })
  it('keeps cents and times apart from whole numbers', () => {
    expect(numbersIn('32.50')).toEqual(['32.5'])
    expect(numbersIn('17:30')).toEqual(['17:30'])
    expect(numbersIn('9–19 Uhr')).toEqual(['9', '19'])
  })
  it('understands Swiss and Albanian thousands', () => {
    expect(numbersIn("1'200")).toEqual(['1200'])
    expect(numbersIn('1’200')).toEqual(['1200'])
  })
})

describe('checkFacts (rule A1)', () => {
  it('accepts numbers that come from the brief', () => {
    expect(checkFacts({ ...ad, headline: 'Schnitt + Bart 45.–', sub: 'Offen bis 18:30', caption: '+41 79 123 45 67' }, brief)).toEqual([])
  })
  it('flags an invented discount', () => {
    expect(checkFacts({ ...ad, headline: '20% auf alles' }, brief)).toEqual([
      { kind: 'number', text: '20%', field: 'headline' },
    ])
  })
  it('flags invented prices on the receipt and in the chat', () => {
    const issues = checkFacts({
      ...ad,
      items: [{ label: 'Schnitt', price: 'CHF 29' }],
      chat: [{ from: 'shop', text: 'Kostet nur 15.' }],
    }, brief)
    expect(issues.map((i) => i.text)).toEqual(['CHF 29', '15'])
  })
  it('flags superlatives in German, Albanian and English', () => {
    for (const [headline, word] of [
      ['Der beste Barber', 'beste'], ['Nr. 1 in Zürich', 'Nr. 1'], ['Garantiert schön', 'Garantiert'],
      ['Berberi më i mirë', 'më i mirë'], ['The best cut', 'best'], ['Guaranteed fresh', 'Guaranteed'],
    ]) {
      expect(checkFacts({ ...ad, headline }, brief).filter((i) => i.kind === 'claim').map((i) => i.text), headline).toEqual([word])
    }
  })
  it('does not trip over harmless words', () => {
    for (const headline of ['Am besten kurz anrufen', 'Bestell jetzt', 'Bestätigt', 'Eja sa më shpejt']) {
      expect(checkFacts({ ...ad, headline }, brief), headline).toEqual([])
    }
  })
  it('allows a claim the owner wrote themselves', () => {
    expect(checkFacts({ ...ad, sub: '2 Jahre Garantie' }, { ...brief, details: 'Wir geben 2 Jahre Garantie' })).toEqual([])
  })
})

describe('phone numbers are not prices', () => {
  const withPhone = { ...brief, phone: '+41 79 120 20 20' }
  it('still flags a number that only appears in the phone number', () => {
    expect(checkFacts({ ...ad, headline: '20% auf alles' }, withPhone).map((i) => i.text)).toEqual(['20%'])
  })
  it('accepts the phone number in the local spelling', () => {
    expect(checkFacts({ ...ad, caption: 'Ruf an: 079 120 20 20.' }, withPhone)).toEqual([])
  })
})

describe('prices (rule A1)', () => {
  const brief = { ...EMPTY_BRIEF, name: 'Barber Shala', price: 'CHF 45', hours: 'Di–Sa 9–19 Uhr', address: 'Marktgasse 20', details: 'Kinder 25 Franken', services: [{ label: 'Bart', price: 'CHF 20.–' }] }
  const found = (part: Partial<AdCopy>) => checkFacts({ ...ad, ...part }, brief).map((issue) => issue.text)

  it('an opening hour or a house number is not a price', () => {
    expect(found({ headline: 'Bart ab für 19 Franken' })).toEqual(['19 Franken'])
    expect(found({ caption: 'Nur €9 statt CHF 45' })).toEqual(['€9'])
    expect(found({ price: '19' })).toEqual(['19'])
    expect(found({ items: [{ label: 'Bart', price: '9' }] })).toEqual(['9'])
    expect(found({ sub: 'Jetzt 19 % günstiger' })).toEqual(['19 %'])
  })

  it('prices from the shop are fine, wherever it wrote them', () => {
    expect(found({ headline: 'Bart für 20.–', sub: '45 Franken', caption: 'Kinder: CHF 25. Offen bis 19 Uhr, Marktgasse 20.', price: 'CHF 45' })).toEqual([])
  })

  it('a number the shop never named is reported once', () => {
    expect(found({ headline: 'Nur 12 Euro' })).toEqual(['12 Euro'])
  })
})
