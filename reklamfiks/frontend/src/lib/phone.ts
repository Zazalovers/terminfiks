import type { Currency } from './money'

/** Countries we start in. The first one of a currency is the default. `digits` is the length after the country code. */
export const DIAL_CODES = [
  { code: '41', country: 'CH', currency: 'CHF', digits: [9, 9] },
  { code: '383', country: 'XK', currency: 'EUR', digits: [8, 8] },
  { code: '389', country: 'MK', currency: 'EUR', digits: [8, 8] },
  { code: '355', country: 'AL', currency: 'EUR', digits: [8, 9] },
  { code: '49', country: 'DE', currency: 'EUR', digits: [7, 12] },
  { code: '43', country: 'AT', currency: 'EUR', digits: [7, 13] },
] as const

export const dialCodeFor = (currency: Currency): string => DIAL_CODES.find((d) => d.currency === currency)!.code
export const currencyOf = (dialCode: string): Currency => DIAL_CODES.find((d) => d.code === dialCode)!.currency

/** Copied numbers bring their country along: "+383 44…" → "383". */
export function dialCodeIn(input: string): string | undefined {
  const number = input.replace(/[^\d+]/g, '').replace(/^00/, '+')
  return DIAL_CODES.find((d) => number.startsWith(`+${d.code}`))?.code
}

/** "079 000 12 34" → "41790001234", the form WhatsApp links need. Empty when it isn't a phone number. */
export function digitsOf(input: string, dialCode: string): string {
  const text = input.replace(/\(0\)/g, '').trim()
  let digits = text.replace(/\D/g, '')
  if (text.startsWith('+')) { /* the country code is there */ }
  else if (digits.startsWith('00')) digits = digits.slice(2)
  else if (digits.startsWith('0')) digits = dialCode + digits.slice(1)
  else if (!digits.startsWith(dialCode) || digits.length < 10) digits = digits && dialCode + digits
  // With the wrong country, the message would go to a stranger. The length often gives it away.
  const known = DIAL_CODES.find((d) => digits.startsWith(d.code))
  const length = digits.length - (known?.code.length ?? 0)
  const [min, max] = known?.digits ?? [9, 15]
  return length >= min && length <= max ? digits : ''
}

/** "41790001234" → "+41 79 000 12 34" */
export function showNumber(digits: string): string {
  const swiss = digits.match(/^41(\d{2})(\d{3})(\d{2})(\d{2})$/)
  if (swiss) return `+41 ${swiss.slice(1).join(' ')}`
  const balkan = digits.match(/^(383|389|355)(\d{2})(\d{3})(\d{3,4})$/)
  if (balkan) return `+${balkan.slice(1).join(' ')}`
  const known = DIAL_CODES.find((d) => digits.startsWith(d.code))
  return known ? `+${known.code} ${digits.slice(known.code.length)}` : digits && `+${digits}`
}
