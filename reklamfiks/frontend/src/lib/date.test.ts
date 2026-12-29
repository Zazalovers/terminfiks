import { expect, it } from 'vitest'
import { dayMonth } from './date'

it('writes a day the way people say it', () => {
  expect(dayMonth('2027-01-28T12:00:00Z', 'sq')).toBe('28 janar')
  expect(dayMonth('2027-01-28T12:00:00Z', 'de')).toBe('28. Januar')
  expect(dayMonth('2027-01-28T12:00:00Z', 'en')).toBe('28 January')
})
