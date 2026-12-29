import type { AdCopy, Brief } from './types'

// Rule A1: only facts. Every number in an ad has to come from the shop's own details,
// and nobody is "the best" just because an ad says so.

export interface FactIssue {
  kind: 'number' | 'claim'
  text: string
  field: string
}

/** Numbers in a comparable form: "CHF 45.–", "45.00" and "45,00 €" are all "45". */
export function numbersIn(text: string): string[] {
  return (text.match(/\d+(?:[.:,'’]\d+)*/g) ?? []).map(normalise)
}

function normalise(raw: string): string {
  const time = raw.match(/^(\d{1,2}):(\d{2})$/)
  if (time) return `${Number(time[1])}:${time[2]}`
  const plain = raw.replace(/['’]/g, '')
  const parts = plain.split(/[.,]/)
  if (parts.length === 1) return String(Number(plain))
  if (parts.length > 2) return plain // a date like 31.12.2026
  const [whole, rest] = parts
  if (rest.length === 3) return String(Number(whole + rest)) // 1.200
  return String(Number(`${whole}.${rest}`))
}

/** "9:00" also covers "9", and "17:30" covers "17.30". */
function readings(number: string): string[] {
  const time = number.match(/^(\d+):(\d{2})$/)
  if (!time) return [number]
  return [number, String(Number(`${time[1]}.${time[2]}`))]
}

/** Takes the shop's phone number out of a text, in any spelling. Its digits are not prices. */
function withoutPhone(text: string, phone: string): string {
  const tail = phone.replace(/\D/g, '').slice(-7)
  if (tail.length < 7) return text
  return text.replace(/\+?\d[\d\s()/.-]{5,}\d/g, (run) => (run.replace(/\D/g, '').endsWith(tail) ? ' ' : run))
}

const CLAIMS = new RegExp(
  '(?<![\\p{L}\\p{N}])(?:' +
    [
      // German
      '(?<!am )beste[mnrs]?', '(?:nr\\.?|nummer|no\\.?|numri) ?(?:1|eins|një)', '#1', 'garantiert(?:e[mnrs]?)?', 'garantie',
      'unschlagbar(?:e[mnrs]?)?', '(?:günstigst|billigst|tiefst)e[mnrs]?', 'führend(?:e[mnrs]?)?',
      // Albanian
      'më (?:i|e|të) mir(?:ë|i|a|ët|at)', '(?:i |e |të )?garantuar', 'garanci', 'më (?:i|e|të) lir(?:ë|i|a|ët|at)',
      // English
      'best', 'guaranteed?', 'cheapest', 'number one', 'unbeatable',
      // French, Italian, Turkish, Serbian, Macedonian
      'meilleure?s?', 'garantie?s', 'imbattables?', 'miglior[ei]?', 'garantit[aeio]', 'en iyi(?:si)?', 'garantili',
      'najbolj(?:[aeiu]|eg|em|im|ih)', 'garantovan[aeio]?', 'најдобар', 'најдобр(?:[аеио]|иот|ата|ото)', 'гарантиран[аио]?',
    ].join('|') +
    ')(?![\\p{L}\\p{N}])',
  'giu',
)

export function checkFacts(ad: AdCopy, brief: Brief): FactIssue[] {
  const facts = [
    brief.name, brief.city, brief.address, brief.hours, brief.offer, brief.price, brief.details, brief.instagram,
    ...brief.services.flatMap((s) => [s.label, s.price]),
  ].join(' \n ')
  const known = new Set(numbersIn(facts).flatMap(readings))
  const factsLower = facts.toLowerCase()

  const fields: [string, string][] = [
    ['headline', ad.headline], ['sub', ad.sub], ['cta', ad.cta], ['price', ad.price], ['caption', ad.caption],
    ...ad.items.map((i): [string, string] => ['items', `${i.label} ${i.price}`]),
    ...ad.chat.map((c): [string, string] => ['chat', c.text]),
  ]

  const issues: FactIssue[] = []
  for (const [field, raw] of fields) {
    const text = withoutPhone(raw, brief.phone)
    for (const n of numbersIn(text)) {
      if (!readings(n).some((r) => known.has(r))) issues.push({ kind: 'number', text: n, field })
    }
    for (const [claim] of text.matchAll(CLAIMS)) {
      if (!factsLower.includes(claim.toLowerCase())) issues.push({ kind: 'claim', text: claim, field })
    }
  }
  return issues
}
