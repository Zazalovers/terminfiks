import { describe, expect, it } from 'vitest'
import { instagramChat, messageFor, whatsAppLink } from './messages'

const shop = { shop: 'Berber Shala', seller: 'Arta', link: 'https://example.com/p/abc', amount: 'CHF 99', pay: 'TWINT 079 000 12 34' }

describe('messageFor', () => {
  it.each(['sq', 'de', 'en'] as const)('names the shop and carries the link (%s)', (lang) => {
    for (const kind of ['sample', 'followUp', 'lastFollowUp', 'payment', 'weekly'] as const) {
      const text = messageFor(kind, lang, shop)
      expect(text).toContain('Berber Shala')
      expect(text).toContain(shop.link)
    }
  })

  it('says how much and how to pay when it is about money', () => {
    const text = messageFor('payment', 'de', shop)
    expect(text).toContain('CHF 99')
    expect(text).toContain('TWINT 079 000 12 34')
  })

  it('has no holes when the seller has not filled in the settings', () => {
    for (const kind of ['sample', 'payment', 'month', 'result'] as const) {
      const text = messageFor(kind, 'de', { ...shop, seller: '', pay: '' })
      expect(text).not.toMatch(/undefined|  |\n\n\n| [.,!?]/)
      expect(text.trim()).toBe(text)
    }
  })
})

describe('links', () => {
  it('opens WhatsApp with the text ready', () => {
    expect(whatsAppLink('41790001234', 'Hallo & tschüss?')).toBe('https://wa.me/41790001234?text=Hallo%20%26%20tsch%C3%BCss%3F')
  })
  it('opens the Instagram chat', () => {
    expect(instagramChat('@berber.shala')).toBe('https://ig.me/m/berber.shala')
  })
})
