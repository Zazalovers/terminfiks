import { CATEGORIES, DESIGNS, EMPTY_BRIEF, LANGS, type AdCopy, type AdPack, type AdPlan, type Brief, type ChatLine, type PriceLine } from '../ads/types'

// Shop details and designs come back from the server as plain JSON. The details may have been typed
// by a stranger on the landing page, so nothing in them is trusted to have the right form.

type Bag = Record<string, unknown>

const bag = (value: unknown): Bag => (typeof value === 'object' && value !== null && !Array.isArray(value) ? (value as Bag) : {})
const list = (value: unknown): unknown[] => (Array.isArray(value) ? value : [])
const text = (value: unknown, max: number): string => (typeof value === 'string' ? value.slice(0, max) : '')
const oneOf = <T extends string>(value: unknown, options: readonly T[], otherwise: T): T => (options.includes(value as T) ? (value as T) : otherwise)
const number = (value: unknown, otherwise: number): number => (typeof value === 'number' && Number.isFinite(value) ? value : otherwise)

const lines = (value: unknown): PriceLine[] =>
  list(value).map(bag).map((l) => ({ label: text(l.label, 60).trim(), price: text(l.price, 24).trim() })).filter((l) => l.label !== '').slice(0, 8)

export function toBrief(value: unknown): Brief {
  const b = bag(value)
  const accent = text(b.accent, 7).toLowerCase()
  return {
    name: text(b.name, 80), city: text(b.city, 60), address: text(b.address, 80), phone: text(b.phone, 30),
    instagram: text(b.instagram, 31), hours: text(b.hours, 80), offer: text(b.offer, 80), price: text(b.price, 24),
    details: text(b.details, 600), services: lines(b.services),
    category: b.category === undefined ? EMPTY_BRIEF.category : oneOf(b.category, CATEGORIES, 'other'),
    language: oneOf(b.language, LANGS, EMPTY_BRIEF.language),
    accent: /^#[0-9a-f]{6}$/.test(accent) ? accent : EMPTY_BRIEF.accent,
  }
}

export const toChat = (value: unknown): ChatLine[] =>
  list(value).map(bag).map((c): ChatLine => ({ from: oneOf(c.from, ['customer', 'shop'], 'shop'), text: text(c.text, 160) })).filter((c) => c.text !== '').slice(0, 5)

/** The words of one ad, wherever they come from (the server, or the AI). */
export function toWords(value: unknown): Pick<AdCopy, 'headline' | 'sub' | 'cta' | 'caption' | 'hashtags'> {
  const a = bag(value)
  return {
    headline: text(a.headline, 160), sub: text(a.sub, 200), cta: text(a.cta, 60), caption: text(a.caption, 2200),
    hashtags: list(a.hashtags).filter((t) => typeof t === 'string').map((t) => t.replace(/^#*/, '#').replace(/\s+/g, '')).filter((t) => t !== '#').slice(0, 12),
  }
}

function toPlan(value: unknown): AdPlan | null {
  if (typeof value !== 'object' || value === null) return null
  const p = bag(value)
  return { radiusKm: number(p.radiusKm, 10), ageMin: number(p.ageMin, 18), ageMax: number(p.ageMax, 65), days: number(p.days, 7), tip: text(p.tip, 400) }
}

/** A saved design. Null when the pack was created but never designed. */
export function toPack(value: unknown): AdPack | null {
  const p = bag(value)
  const ads = list(p.ads).map(bag).map((a): AdCopy => ({
    ...toWords(a), design: oneOf(a.design, DESIGNS, 'poster'), price: text(a.price, 24), items: lines(a.items), chat: toChat(a.chat),
  }))
  if (ads.length === 0) return null
  return {
    brief: toBrief(p.brief), ads, plan: toPlan(p.plan), source: p.source === 'ai' ? 'ai' : 'builtin',
    ...(typeof p.look === 'number' && { look: p.look }),
  }
}
