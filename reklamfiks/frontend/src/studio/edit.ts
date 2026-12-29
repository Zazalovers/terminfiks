import { chooseDesigns, seedOf, writePack } from '../ads/copybank'
import { checkFacts, type FactIssue } from '../ads/facts'
import type { AdCopy, AdPack, Brief, DesignId } from '../ads/types'
import { toBrief, toChat, toPack, toWords } from '../lib/brief'
import type { PackData } from './types'

// What happens to a pack in the editor. No React in here, so all of it can be tested.

export type TextField = 'headline' | 'sub' | 'price' | 'items' | 'chat' | 'cta'

const PRINTED: Record<DesignId, TextField[]> = {
  poster: ['headline', 'sub', 'price'],
  photo: ['headline', 'sub', 'price'],
  arch: ['headline', 'sub', 'price'],
  tearoff: ['headline', 'sub', 'price'],
  pricetag: ['headline', 'price', 'cta'],
  receipt: ['headline', 'sub', 'items', 'price', 'cta'],
  neon: ['headline', 'sub'],
  chat: ['headline', 'chat', 'cta'],
}

/** The texts you can see in this ad. The first ad's call to action is also the last picture of the Reel. */
export function fieldsOf(ad: AdCopy, index: number): TextField[] {
  const fields = PRINTED[ad.design].filter((field) => !(field === 'price' && ad.design === 'receipt' && ad.items.length > 1))
  return index === 0 && !fields.includes('cta') ? [...fields, 'cta'] : fields
}

/** Rule A1, for everything people will read. */
export function issuesOf(ad: AdCopy, index: number, brief: Brief): FactIssue[] {
  const seen: string[] = [...fieldsOf(ad, index), 'caption']
  return checkFacts(ad, brief).filter((issue) => seen.includes(issue.field))
}

const READABLE = ['name', 'city', 'address', 'phone', 'instagram', 'hours', 'offer', 'price', 'details'] as const

/** False for a picture of a cat. */
export function foundAnything(found: unknown): boolean {
  const read = toBrief(found)
  return read.services.length > 0 || READABLE.some((key) => read[key].trim() !== '')
}

/**
 * What the AI read from a screenshot goes only into empty fields: what was typed by hand is right.
 * In a new form, the kind of shop and the colour are just a start, so the picture knows better.
 */
export function fillGaps(brief: Brief, found: unknown, keepLook: boolean): Brief {
  const read = toBrief(found)
  const seen = (typeof found === 'object' && found !== null ? found : {}) as { category?: unknown; accent?: unknown }
  const next = { ...brief }
  for (const key of READABLE) {
    if (!next[key].trim()) next[key] = read[key]
  }
  if (next.services.every((line) => !line.label.trim())) next.services = read.services
  if (!keepLook && seen.category) next.category = read.category
  if (!keepLook && typeof seen.accent === 'string' && read.accent === seen.accent.toLowerCase()) next.accent = read.accent
  return next
}

/** What a design needs and the shop hasn't told us. */
export function missingFor(design: DesignId, brief: Brief, hasPhoto: boolean): 'price' | 'contact' | 'photo' | null {
  if (design === 'photo' && !hasPhoto) return 'photo'
  if (design === 'pricetag' && !brief.price) return 'price'
  if (design === 'receipt' && !brief.price && brief.services.length < 2) return 'price'
  if (design === 'tearoff' && !brief.phone && !brief.instagram) return 'contact'
  return null
}

const WORDS = ['headline', 'sub', 'cta', 'caption', 'hashtags', 'price', 'items', 'chat'] as const
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)

/** The built-in texts for a design. There are two, because the headlines take turns. */
const builtIn = (brief: Brief, design: DesignId): AdCopy[] => writePack(brief, false, [design, design]).ads

const opening = (ad: AdCopy) => ad.caption.split('\n')[0]

type Earlier = PackData['earlier']

/**
 * The built-in text that repeats the least. The same headline twice in one pack is the worst, then the same
 * caption, then the same ad as in an earlier pack (the latest pack comes first and counts the most).
 */
function freshFor(brief: Brief, design: DesignId, others: AdCopy[], earlier: Earlier = []): AdCopy {
  const packsAgo = (ad: AdCopy) => earlier.findIndex((ads) => ads.some((old) => old.design === design && old.headline === ad.headline))
  const repeats = (ad: AdCopy) =>
    (others.some((other) => other.headline === ad.headline) ? 4 : 0) +
    (others.some((other) => opening(other) === opening(ad)) ? 2 : 0) +
    (packsAgo(ad) < 0 ? 0 : 1 / (1 + packsAgo(ad)))
  const [first, second] = builtIn(brief, design)
  return repeats(second) < repeats(first) ? second : first
}

/** Takes the new text wherever the old one was never touched. */
function carryOver(ad: AdCopy, before: AdCopy[], fresh: AdCopy): AdCopy {
  const own = WORDS.filter((word) => !before.some((old) => same(old[word], ad[word])))
  return Object.assign({ ...fresh }, ...own.map((word) => ({ [word]: ad[word] })))
}

/** What the editor starts with: the saved design, or a new one that doesn't repeat the packs before (rule A9). */
export function openPack(data: Pick<PackData, 'design' | 'brief' | 'sentAt' | 'earlier'>): { pack: AdPack; isNew: boolean } {
  const brief = toBrief(data.brief)
  const saved = toPack(data.design)
  // A draft follows the shop's details. What was sent stays the way it was.
  if (saved) return { pack: data.sentAt || same(saved.brief, brief) ? saved : changeBrief(saved, brief), isNew: false }

  const designs = chooseDesigns(brief, false, data.earlier.map((ads) => ads.map((ad) => ad.design)))
  const ads: AdCopy[] = []
  for (const design of designs) ads.push(freshFor(brief, design, ads, data.earlier))
  return { pack: { ...writePack(brief, false, designs), ads }, isNew: true }
}

export function changeDesign(pack: AdPack, index: number, design: DesignId): AdPack {
  const others = pack.ads.filter((_, i) => i !== index)
  const change = (ad: AdCopy) => carryOver(ad, builtIn(pack.brief, ad.design), freshFor(pack.brief, design, others))
  return { ...pack, ads: pack.ads.map((ad, i) => (i === index ? change(ad) : ad)) }
}

export function changeBrief(pack: AdPack, brief: Brief): AdPack {
  const ads: AdCopy[] = []
  for (const ad of pack.ads) ads.push(carryOver(ad, builtIn(pack.brief, ad.design), freshFor(brief, ad.design, ads)))
  const { plan } = writePack(brief)
  return { ...pack, brief, ads, plan: plan && pack.source === 'ai' ? { ...plan, tip: pack.plan?.tip ?? plan.tip } : plan }
}

/** Puts in what the AI wrote. Prices and services stay the shop's own (rule A1), and an empty answer changes nothing. */
export function withAdWords(ad: AdCopy, answer: unknown, chat: unknown): AdCopy {
  const words = toWords(answer)
  if (!words.headline) return ad
  const bubbles = toChat(chat)
  return { ...ad, ...words, cta: words.cta || ad.cta, caption: words.caption || ad.caption, chat: bubbles.length > 0 ? bubbles : ad.chat }
}

export function withWords(pack: AdPack, answer: unknown): AdPack {
  const { ads, chat, tip } = (typeof answer === 'object' && answer !== null ? answer : {}) as { ads?: unknown[]; chat?: unknown; tip?: unknown }
  return {
    ...pack, source: 'ai',
    ads: pack.ads.map((ad, i) => withAdWords(ad, ads?.[i], chat)),
    plan: pack.plan && typeof tip === 'string' && tip ? { ...pack.plan, tip: tip.slice(0, 400) } : pack.plan,
  }
}

/** "#berber prishtinë,mode" → ["#berber", "#prishtinë", "#mode"] */
export const tagsIn = (text: string): string[] =>
  text.split(/[\s,]+/).map((tag) => `#${tag.replace(/^#+/, '')}`).filter((tag) => tag.length > 1).slice(0, 12)

/**
 * A number for how the finished files look. If it is not the same as when they were made, they are out of date.
 * The text under the post is not in the files, so it doesn't count.
 */
export const lookOf = (pack: AdPack, photo: string): number =>
  seedOf(JSON.stringify([
    pack.ads.map((ad) => [ad.design, ad.headline, ad.sub, ad.cta, ad.price, ad.items.map((i) => [i.label, i.price]), ad.chat.map((c) => [c.from, c.text])]),
    Object.entries(pack.brief).sort(([a], [b]) => a.localeCompare(b)),
    photo,
  ]))
