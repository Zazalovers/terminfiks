import { EMPTY_BRIEF, type Brief } from '../src/ads/types'

// Made-up shops for looking at the designs. Phone numbers are not real.
export const BRIEFS: Record<string, Brief> = {
  barber: {
    ...EMPTY_BRIEF, name: 'Berber Shala', category: 'barber', city: 'Winterthur', address: 'Technikumstrasse 12', phone: '079 000 12 34',
    hours: 'Di bis Sa, 9 bis 19 Uhr', offer: 'Schnitt und Bart', price: 'CHF 45', language: 'de', accent: '#f2541b',
    services: [{ label: 'Haarschnitt', price: 'CHF 32' }, { label: 'Bart', price: 'CHF 20' }, { label: 'Schnitt und Bart', price: 'CHF 45' }, { label: 'Kinder', price: 'CHF 25' }],
  },
  cafe: {
    ...EMPTY_BRIEF, name: 'Kafe Rrapi', category: 'cafe', city: 'Prizren', address: 'Sheshi Shadërvan', phone: '044 000 123',
    hours: 'Çdo ditë 7:00–23:00', offer: 'Makiato dhe byrek', price: '2,50 €', language: 'sq', accent: '#1f7a5c',
    services: [{ label: 'Makiato', price: '1 €' }, { label: 'Byrek me djathë', price: '1,50 €' }, { label: 'Çaj mali', price: '0,80 €' }],
  },
  garage: {
    ...EMPTY_BRIEF, name: 'Garage Keller & Söhne', category: 'garage', city: 'Zürich-Oerlikon', address: 'Schaffhauserstrasse 340', phone: '044 000 56 78',
    hours: 'Mo bis Fr, 7 bis 18 Uhr', offer: 'Radwechsel mit Einlagerung', price: 'ab CHF 129', language: 'de', accent: '#f7c600',
    services: [{ label: 'Radwechsel', price: 'CHF 69' }, { label: 'Einlagerung', price: 'CHF 60' }],
  },
  // Long tails (Ç) and dots (Ë) in the biggest letters.
  autoservis: {
    ...EMPTY_BRIEF, name: 'Garazhi Berisha', category: 'garage', city: 'Prishtinë', phone: '044 000 123',
    offer: 'Ndërrim gomash', price: '€15', language: 'sq', accent: '#f7c600', services: [],
  },
  beauty: {
    ...EMPTY_BRIEF, name: 'Studio Lea', category: 'beauty', city: 'Basel', address: '', phone: '', instagram: 'studiolea.example',
    hours: '', offer: 'Waschen, schneiden, föhnen', price: 'CHF 89', language: 'de', accent: '#7b2d5b', services: [],
  },
}
