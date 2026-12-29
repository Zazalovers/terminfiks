import { describe, expect, it } from 'vitest'
import { currencyOf, dialCodeIn, digitsOf, showNumber } from './phone'

describe('digitsOf', () => {
  it('adds the country code to a local number', () => {
    expect(digitsOf('079 000 12 34', '41')).toBe('41790001234')
    expect(digitsOf('044 123 456', '383')).toBe('38344123456')
    expect(digitsOf('070/123-456', '389')).toBe('38970123456')
  })

  it('keeps a country code that is already there', () => {
    expect(digitsOf('+41 79 000 12 34', '383')).toBe('41790001234')
    expect(digitsOf('0041 79 000 12 34', '383')).toBe('41790001234')
    expect(digitsOf('+41 (0)79 000 12 34', '41')).toBe('41790001234')
    expect(digitsOf('41790001234', '41')).toBe('41790001234')
  })

  it('says no to things that are not a phone number', () => {
    expect(digitsOf('', '41')).toBe('')
    expect(digitsOf('call me', '41')).toBe('')
    expect(digitsOf('12', '41')).toBe('')
    expect(digitsOf('+41 79 000 12 34 56 78 90', '41')).toBe('')
  })

  it('notices a number that belongs to another country, so no stranger gets the message', () => {
    expect(digitsOf('044 000 123', '41')).toBe('') // Kosovo, but Switzerland is chosen
    expect(digitsOf('079 000 12 34', '383')).toBe('') // the other way round
    expect(digitsOf('+383 44 000 123', '41')).toBe('38344000123')
    expect(digitsOf('069 123 4567', '355')).toBe('355691234567')
    expect(digitsOf('0151 12345678', '49')).toBe('4915112345678')
    expect(digitsOf('0664 1234567', '43')).toBe('436641234567')
    expect(digitsOf('+33 6 12 34 56 78', '41')).toBe('33612345678')
  })
})

describe('dialCodeIn', () => {
  it('reads the country from a number that was copied from Instagram or Google', () => {
    expect(dialCodeIn('+383 44 000 123')).toBe('383')
    expect(dialCodeIn('0041 79 000 12 34')).toBe('41')
    expect(dialCodeIn(' +389')).toBe('389')
  })
  it('says nothing for local numbers and for countries we do not know', () => {
    for (const number of ['', '044 000 123', '+3', '+33 6 12 34 56 78', '41 79 000 12 34']) expect(dialCodeIn(number)).toBeUndefined()
  })
})

it('knows the money of a country', () => {
  expect(currencyOf('41')).toBe('CHF')
  expect(currencyOf('383')).toBe('EUR')
})

describe('showNumber', () => {
  it('puts spaces where people expect them', () => {
    expect(showNumber('41790001234')).toBe('+41 79 000 12 34')
    expect(showNumber('38344123456')).toBe('+383 44 123 456')
  })
  it('leaves other countries readable', () => {
    expect(showNumber('4915112345678')).toBe('+49 15112345678')
    expect(showNumber('33612345678')).toBe('+33612345678')
  })
})
