// The words the whole ad engine is built on. The server stores AdPack as JSON and doesn't look inside.

export const LANGS = ['sq', 'de', 'en', 'fr', 'it', 'mk', 'tr', 'sr'] as const
export type Lang = (typeof LANGS)[number]

/** Languages with built-in texts. The others need AI. */
export const OFFLINE_LANGS = ['sq', 'de', 'en'] as const
export type OfflineLang = (typeof OFFLINE_LANGS)[number]

export const CATEGORIES = [
  'barber', 'beauty', 'restaurant', 'cafe', 'fastfood', 'garage',
  'cleaning', 'building', 'fitness', 'shop', 'other',
] as const
export type Category = (typeof CATEGORIES)[number]

export const DESIGNS = ['poster', 'receipt', 'tearoff', 'pricetag', 'neon', 'chat', 'photo', 'arch'] as const
export type DesignId = (typeof DESIGNS)[number]

export interface PriceLine {
  label: string
  price: string
}

export interface ChatLine {
  from: 'customer' | 'shop'
  text: string
}

/** Everything we know about the shop. Ads may only use facts from here (rule A1). */
export interface Brief {
  name: string
  category: Category
  city: string
  address: string
  phone: string
  instagram: string
  hours: string
  /** What the ad is about, e.g. "Schnitt + Bart". */
  offer: string
  /** With currency, exactly as it should be printed, e.g. "CHF 45". */
  price: string
  services: PriceLine[]
  /** Free text: what makes the shop special, a launch, a new team member… */
  details: string
  language: Lang
  /** Brand colour, #rrggbb. */
  accent: string
}

export interface AdCopy {
  design: DesignId
  headline: string
  sub: string
  cta: string
  /** The text under the post. */
  caption: string
  hashtags: string[]
  /** Printed big on the price tag and the stickers. Empty = no price. */
  price: string
  /** Lines on the receipt. */
  items: PriceLine[]
  /** Bubbles in the chat. */
  chat: ChatLine[]
}

/** How the owner should run the ad. Shown on the unlocked page. */
export interface AdPlan {
  radiusKm: number
  ageMin: number
  ageMax: number
  days: number
  /** One sentence for this shop, in its language. */
  tip: string
}

export interface AdPack {
  brief: Brief
  ads: AdCopy[]
  plan: AdPlan | null
  /** Who wrote the text. */
  source: 'ai' | 'builtin'
  /** How the finished files look (lookOf in the studio). Missing until they are made. */
  look?: number
}

export const EMPTY_BRIEF: Brief = {
  name: '', category: 'barber', city: '', address: '', phone: '', instagram: '', hours: '',
  offer: '', price: '', services: [], details: '', language: 'de', accent: '#f2541b',
}
