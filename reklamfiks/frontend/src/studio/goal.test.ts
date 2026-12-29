import { expect, it } from 'vitest'
import { tornStrips } from './goal'

it('tornStrips: every tenth of the goal tears one strip off', () => {
  expect(tornStrips(0, 100_000)).toBe(0)
  expect(tornStrips(25_000, 100_000)).toBe(2)
  expect(tornStrips(100_000, 100_000)).toBe(10)
  expect(tornStrips(260_000, 100_000)).toBe(10)
  expect(tornStrips(5_000, 0)).toBe(0)
})

it('tornStrips: ten packs for CHF 99 are as good as CHF 1000', () => {
  expect(tornStrips(9_900, 100_000)).toBe(1)
  expect(tornStrips(99_000, 100_000)).toBe(10)
  expect(tornStrips(9_000, 100_000)).toBe(0)
})
