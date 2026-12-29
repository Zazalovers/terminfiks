import { describe, expect, it } from 'vitest'
import { centsOf, inCurrency, money, tidyPrice } from './money'

describe('money', () => {
  it('prints whole amounts without cents', () => {
    expect(money(9900, 'CHF')).toBe('CHF\u00a099')
    expect(money(3900, 'EUR')).toBe('€39')
    expect(money(4950, 'EUR')).toBe('€49.50')
    expect(money(0, 'CHF')).toBe('CHF\u00a00')
  })
  it('separates thousands with a thin space', () => {
    expect(money(1234500, 'CHF')).toBe('CHF\u00a012\u202f345')
  })
  it('keeps the number and the currency on one line', () => {
    expect(money(9900, 'CHF')).not.toContain(' ') // only no-break spaces
  })
})

describe('tidyPrice', () => {
  it('adds the currency to a bare number and leaves the rest alone', () => {
    expect(tidyPrice('45', 'CHF')).toBe('CHF\u00a045')
    expect(tidyPrice(' 7,50 ', 'EUR')).toBe('€7.50')
    expect(tidyPrice('ab CHF 45', 'EUR')).toBe('ab CHF 45')
    expect(tidyPrice('10–15 €', 'CHF')).toBe('10–15 €')
    expect(tidyPrice('', 'CHF')).toBe('')
  })
})

describe('inCurrency (the shop turns out to be in another country)', () => {
  it('keeps the number and changes the money', () => {
    expect(inCurrency(tidyPrice('2.50', 'CHF'), 'CHF', 'EUR')).toBe('€2.50')
    expect(inCurrency('CHF 45', 'CHF', 'EUR')).toBe('€45') // typed by hand, with a normal space
    expect(inCurrency("CHF 1'200", 'CHF', 'EUR')).toBe('€1\u202f200')
    expect(inCurrency('€7', 'EUR', 'CHF')).toBe('CHF\u00a07')
  })
  it('leaves alone what somebody wrote in their own way', () => {
    for (const price of ['', '45', 'ab CHF 45', '10–15 €', '€45', 'gratis']) expect(inCurrency(price, 'CHF', 'EUR')).toBe(price)
  })
  it('does nothing when the money stays the same', () => {
    expect(inCurrency('€7', 'EUR', 'EUR')).toBe('€7')
  })
})

describe('centsOf', () => {
  it('reads what people type', () => {
    expect(centsOf('99')).toBe(9900)
    expect(centsOf('49,5')).toBe(4950)
    expect(centsOf("1'200.50")).toBe(120050)
    expect(centsOf(' CHF 80 ')).toBe(8000)
  })
  it('is null when there is no amount', () => {
    expect(centsOf('')).toBeNull()
    expect(centsOf('free')).toBeNull()
    expect(centsOf('0')).toBeNull()
    expect(centsOf('-5')).toBeNull()
  })
})
