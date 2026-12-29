export type Currency = 'CHF' | 'EUR'

/** 9900 → "CHF 99", 4950 → "€49.50" */
export function money(cents: number, currency: Currency): string {
  const [whole, rest] = (cents / 100).toFixed(2).split('.')
  const number = whole.replace(/\B(?=(\d{3})+$)/g, '\u202f') + (rest === '00' ? '' : `.${rest}`)
  return currency === 'EUR' ? `€${number}` : `CHF\u00a0${number}`
}

/** Adds the currency to a bare number: "45" → "CHF 45". Anything else stays the way it was typed. */
export function tidyPrice(text: string, currency: Currency): string {
  const cents = /^\d/.test(text.trim()) ? centsOf(text) : null
  return cents ? money(cents, currency) : text.trim()
}

/** A price follows the shop to another country: "CHF 45" → "€45". Anything else stays the way it was typed. */
export function inCurrency(text: string, from: Currency, to: Currency): string {
  const cents = (from === 'CHF' ? /^\s*CHF/i : /^\s*(€|EUR)/i).test(text) ? centsOf(text) : null
  return cents && from !== to ? money(cents, to) : text
}

/** "49,5" → 4950. Null when there is no amount in it. */
export function centsOf(text: string): number | null {
  const match = text.replace(/['’\s\u202f]/g, '').match(/^(?:CHF|EUR|€)?(\d{1,6})(?:[.,](\d{1,2}))?$/i)
  if (!match) return null
  const cents = Number(match[1]) * 100 + Number((match[2] ?? '').padEnd(2, '0'))
  return cents > 0 ? cents : null
}
