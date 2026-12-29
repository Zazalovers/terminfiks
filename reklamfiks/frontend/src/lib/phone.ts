import type { Currency } from './money'

/** Countries we start in. The first one of a currency is the default. */
export const DIAL_CODES = [
  { code: '41', country: 'CH', currency: 'CHF' },
  { code: '383', country: 'XK', currency: 'EUR' },
  { code: '389', country: 'MK', currency: 'EUR' },
  { code: '355', country: 'AL', currency: 'EUR' },
  { code: '49', country: 'DE', currency: 'EUR' },
  { code: '43', country: 'AT', currency: 'EUR' },
] as const

export const dialCodeFor = (currency: Currency): string => DIAL_CODES.find((d) => d.currency === currency)!.code

/** "079 000 12 34" → "41790001234", the form WhatsApp links need. Empty when it isn't a phone number. */
export function digitsOf(input: string, dialCode: string): string {
  const text = input.replace(/\(0\)/g, '').trim()
  let digits = text.replace(/\D/g, '')
  if (text.startsWith('+')) { /* the country code is there */ }
  else if (digits.startsWith('00')) digits = digits.slice(2)
  else if (digits.startsWith('0')) digits = dialCode + digits.slice(1)
  else if (!digits.startsWith(dialCode) || digits.length < 10) digits = digits && dialCode + digits
  return digits.length >= 9 && digits.length <= 15 ? digits : ''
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
