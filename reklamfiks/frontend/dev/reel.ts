import { writePack } from '../src/ads/copybank'
import { renderReel } from '../src/ads/export'
import type { DesignId } from '../src/ads/types'
import { BRIEFS } from './briefs'

// /dev/reel.html?brief=barber&designs=poster,receipt,tearoff&width=1080&mark=1  → window.reel (base64)
const q = new URLSearchParams(location.search)
const brief = BRIEFS[q.get('brief') ?? 'barber']
const pack = writePack(brief)
const wanted = q.get('designs')?.split(',') as DesignId[] | undefined
const words: Partial<Record<DesignId, [string, string]>> = {
  receipt: ['Die Rechnung, bitte.', 'Damit du den Preis schon vorher kennst.'],
  tearoff: ['Zum Mitnehmen.', 'Nummer abreissen, anrufen, fertig.'],
  poster: ['Haare wachsen. Wir schneiden.', brief.offer],
  chat: ['Eine Nachricht reicht.', ''],
  neon: ['Offen', brief.hours],
  pricetag: [brief.offer, ''],
}
const ads = wanted
  ? wanted.map((design) => ({ ...pack.ads[0], design, headline: words[design]?.[0] ?? '', sub: words[design]?.[1] ?? '' }))
  : pack.ads
const start = performance.now()
const { blob, playsOnInstagram } = await renderReel(ads, brief, null, { width: Number(q.get('width') ?? 1080), mark: q.has('mark') })
const bytes = new Uint8Array(await blob.arrayBuffer())
let text = ''
for (let i = 0; i < bytes.length; i += 32768) text += String.fromCharCode(...bytes.subarray(i, i + 32768))
Object.assign(window, { reel: btoa(text), info: { playsOnInstagram, ms: Math.round(performance.now() - start), size: blob.size } })
document.title = 'ready'
