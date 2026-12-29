import { expect, it } from 'vitest'
import { handleOf, instagramChat } from './instagram'

it('finds the account in whatever people paste', () => {
  expect(handleOf('@berber.shala')).toBe('berber.shala')
  expect(handleOf(' berber_shala ')).toBe('berber_shala')
  expect(handleOf('https://www.instagram.com/berber.shala/?hl=de')).toBe('berber.shala')
  expect(handleOf('instagram.com/berber.shala')).toBe('berber.shala')
})
it('is empty for anything else', () => {
  expect(handleOf('')).toBe('')
  expect(handleOf('Berber Shala Prishtinë')).toBe('')
  expect(handleOf('a'.repeat(31))).toBe('')
})
it('opens the chat', () => {
  expect(instagramChat('berber.shala')).toBe('https://ig.me/m/berber.shala')
})
