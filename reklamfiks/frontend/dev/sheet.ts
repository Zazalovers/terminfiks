import { writePack } from '../src/ads/copybank'
import { drawAd, FORMATS, STILL, watermark, type Format, type Photo } from '../src/ads/draw'
import { loadAdFonts } from '../src/ads/fonts'
import { DESIGNS, type DesignId } from '../src/ads/types'
import { BRIEFS } from './briefs'

// /dev/sheet.html?brief=barber&format=feed&designs=poster,neon&t=1.2&scale=0.5&photo=1&mark=1
const q = new URLSearchParams(location.search)
const brief = BRIEFS[q.get('brief') ?? 'barber']
const format = (q.get('format') ?? 'feed') as Format
const designs = (q.get('designs')?.split(',') ?? DESIGNS) as DesignId[]
const times = q.get('t')?.split(',').map(Number) ?? [STILL]
const scale = Number(q.get('scale') ?? 0.5)
const { w, h } = FORMATS[format]

/** Stands in for a real photo: soft light, a table, a few shapes. */
function fakePhoto(): Photo {
  const c = document.createElement('canvas')
  c.width = 1600
  c.height = 1200
  const g = c.getContext('2d')!
  const sky = g.createLinearGradient(0, 0, 1600, 1200)
  sky.addColorStop(0, '#d9c3a2')
  sky.addColorStop(1, '#5a4636')
  g.fillStyle = sky
  g.fillRect(0, 0, 1600, 1200)
  for (let i = 0; i < 9; i++) {
    g.fillStyle = `hsl(${20 + i * 9} 35% ${25 + i * 6}%)`
    g.beginPath()
    g.ellipse(200 + i * 160, 500 + (i % 3) * 140, 120, 160, i, 0, 7)
    g.fill()
  }
  return { source: c, w: 1600, h: 1200 }
}

const pack = writePack(brief)
const sample = (design: DesignId) => {
  const made = writePack({ ...brief }, design === 'photo').ads.find((a) => a.design === design)
  if (made) return made
  // Not chosen for this shop: borrow the texts of the first ad, but with the words of the design.
  const words: Partial<Record<DesignId, [string, string]>> = {
    receipt: ['Die Rechnung, bitte.', 'Damit du den Preis schon vorher kennst.'],
    tearoff: ['Zum Mitnehmen.', 'Nummer abreissen, anrufen, fertig.'],
    chat: ['Eine Nachricht reicht.', ''],
    neon: [brief.language === 'sq' ? 'Hapur' : 'Offen', brief.hours],
    pricetag: [brief.offer, ''],
  }
  const [headline, sub] = words[design] ?? [pack.ads[0].headline, brief.offer]
  return { ...pack.ads[0], design, headline, sub }
}

await loadAdFonts(JSON.stringify(pack))
const columns = Math.min(4, designs.length * times.length)
const canvas = document.createElement('canvas')
canvas.width = columns * w * scale
canvas.height = Math.ceil((designs.length * times.length) / columns) * h * scale
const ctx = canvas.getContext('2d')!
let n = 0
for (const design of designs) {
  for (const t of times) {
    const one = document.createElement('canvas')
    one.width = w
    one.height = h
    const c = one.getContext('2d')!
    drawAd(c, format, sample(design), brief, q.get('photo') || design === 'photo' ? fakePhoto() : null, t)
    if (q.get('mark')) watermark(c, w, h, brief.language)
    ctx.drawImage(one, (n % columns) * w * scale, Math.floor(n / columns) * h * scale, w * scale, h * scale)
    n++
  }
}
document.body.append(canvas)
document.title = 'ready'
