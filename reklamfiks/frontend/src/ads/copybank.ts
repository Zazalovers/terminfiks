import type { AdCopy, AdPack, AdPlan, Brief, Category, ChatLine, DesignId, OfflineLang } from './types'

// The built-in copywriter. It works without an API key and without internet, so there is always
// something to show. With a key, the AI writes instead and this is the fallback.
// German uses Swiss spelling (no ß). Albanian uses "ti". No facts here, only the shop's own (rule A1).

interface Words {
  /** Two headlines for posters and photos. */
  hooks: [string, string]
  /** What a customer would ask in a message. */
  ask: string
  cta: string
  /** First line of the caption. True for any shop of this kind. */
  line: string
  tags: string[]
}

const WORDS: Record<OfflineLang, Record<Category, Words>> = {
  sq: {
    // "presim" means both "we cut" and "we wait for".
    barber: { hooks: ['Presim flokë. Presim edhe ty.', 'Karrigia të pret.'], ask: 'A ke termin të lirë këtë javë?', cta: 'Cakto terminin', line: 'Shkruaj kur të përshtatet dhe eja.', tags: ['berber', 'frizura'] },
    beauty: { hooks: ['Sot e ke ti radhën.', 'Pak kohë vetëm për ty.'], ask: 'A keni vend të lirë së shpejti?', cta: 'Cakto terminin', line: 'Merr pak kohë për vete. Për pjesën tjetër kujdesemi ne.', tags: ['sallon', 'bukuri'] },
    restaurant: { hooks: ['Sot mos gatuaj.', 'Tavolina të pret.'], ask: 'A keni një tavolinë për sonte?', cta: 'Rezervo tavolinën', line: 'Eja dhe ulu. Për kuzhinën kujdesemi ne.', tags: ['restorant', 'ushqim'] },
    cafe: { hooks: ['Së pari kafja. Pastaj të tjerat.', 'Eja sa është e ngrohtë.'], ask: 'A jeni hapur tani?', cta: 'Eja te ne', line: 'Ulu pak, merr frymë dhe porosit diçka të mirë.', tags: ['kafe', 'kafene'] },
    fastfood: { hooks: ['Uri? Rruga është e shkurtër.', 'Dy duar. Një arsye e mirë.'], ask: 'A mund të porosis me telefon?', cta: 'Porosit tani', line: 'E bërë tani, direkt në dorë.', tags: ['ushqim', 'fastfood'] },
    garage: { hooks: ['Po bën zhurmë? Sille te ne.', 'Vetura jote po thotë diçka.'], ask: 'A mund ta shikoni pak veturën time?', cta: 'Cakto terminin', line: 'Na trego çfarë ka. E shikojmë bashkë.', tags: ['autoservis', 'vetura'] },
    cleaning: { hooks: ['Ti pusho. Ne pastrojmë.', 'Pastër. Pa u lodhur ti.'], ask: 'A mund ta pastroni banesën time?', cta: 'Merr ofertën', line: 'Na trego çfarë duhet pastruar. Pjesën tjetër e bëjmë ne.', tags: ['pastrim', 'shtëpi'] },
    building: { hooks: ['Muri po pret.', 'Ti planifiko. Ne ndërtojmë.'], ask: 'A mund të më bëni një ofertë?', cta: 'Merr ofertën', line: 'Na dërgo një foto dhe masat. Pastaj flasim për çmimin.', tags: ['ndërtim', 'renovim'] },
    fitness: { hooks: ['Thjesht fillo.', 'Justifikimet sot kanë pushim.'], ask: 'A mund të vij për provë?', cta: 'Zër vendin', line: 'Eja ashtu si je. Pjesën tjetër ta tregojmë ne.', tags: ['fitnes', 'stërvitje'] },
    shop: { hooks: ['Vetëm për të parë? Eja.', 'Preke. Mos bëj vetëm scroll.'], ask: 'A e keni ende këtë?', cta: 'Eja te ne', line: 'Hyr, shiko dhe pyet çfarë të duash.', tags: ['dyqan', 'blerje'] },
    other: { hooks: ['Këtu, afër teje.', 'Thjesht na shkruaj.'], ask: 'A mund të më ndihmoni?', cta: 'Na shkruaj', line: 'Na shkruaj shkurt për çfarë bëhet fjalë.', tags: ['lokale', 'biznes'] },
  },
  de: {
    barber: { hooks: ['Haare wachsen. Wir schneiden.', 'Der Stuhl wartet auf dich.'], ask: 'Hast du diese Woche noch was frei?', cta: 'Termin holen', line: 'Schreib uns, wann es dir passt, und komm vorbei.', tags: ['barber', 'haarschnitt'] },
    beauty: { hooks: ['Heute bist du dran.', 'Zeit nur für dich.'], ask: 'Habt ihr bald etwas frei?', cta: 'Termin holen', line: 'Gönn dir eine Pause. Wir kümmern uns um den Rest.', tags: ['coiffeur', 'beauty'] },
    restaurant: { hooks: ['Heute kochst du nicht.', 'Dein Tisch wartet.'], ask: 'Habt ihr heute Abend einen Tisch?', cta: 'Tisch reservieren', line: 'Komm vorbei, setz dich hin und lass uns kochen.', tags: ['restaurant', 'essen'] },
    cafe: { hooks: ['Erst Kaffee. Dann der Rest.', 'Komm, solange er warm ist.'], ask: 'Habt ihr jetzt offen?', cta: 'Vorbeikommen', line: 'Kurz hinsetzen, durchatmen, etwas Gutes bestellen.', tags: ['café', 'kaffee'] },
    fastfood: { hooks: ['Hunger? Kurzer Weg.', 'Zwei Hände. Ein guter Grund.'], ask: 'Kann ich vorbestellen?', cta: 'Jetzt bestellen', line: 'Frisch gemacht und direkt auf die Hand.', tags: ['food', 'hunger'] },
    garage: { hooks: ['Klappert es? Komm vorbei.', 'Dein Auto will dir was sagen.'], ask: 'Könnt ihr mein Auto mal anschauen?', cta: 'Termin abmachen', line: 'Sag uns, was los ist. Wir schauen es uns an.', tags: ['garage', 'auto'] },
    cleaning: { hooks: ['Du hast frei. Wir putzen.', 'Sauber. Ohne dich.'], ask: 'Könnt ihr meine Wohnung reinigen?', cta: 'Offerte holen', line: 'Sag uns, was sauber werden soll. Den Rest machen wir.', tags: ['reinigung', 'putzen'] },
    building: { hooks: ['Die Wand wartet schon.', 'Du planst. Wir bauen.'], ask: 'Könnt ihr mir eine Offerte machen?', cta: 'Offerte holen', line: 'Schick uns ein Foto und die Masse. Dann reden wir über den Preis.', tags: ['handwerk', 'renovation'] },
    fitness: { hooks: ['Fang einfach an.', 'Ausreden haben heute frei.'], ask: 'Kann ich mal zum Probieren kommen?', cta: 'Platz holen', line: 'Komm so, wie du bist. Wir zeigen dir den Rest.', tags: ['fitness', 'training'] },
    shop: { hooks: ['Nur kurz schauen? Klar.', 'Anfassen statt scrollen.'], ask: 'Habt ihr das noch da?', cta: 'Vorbeikommen', line: 'Komm rein, schau dich um und frag uns alles.', tags: ['shopping', 'lokal'] },
    other: { hooks: ['Gleich um die Ecke.', 'Frag uns einfach.'], ask: 'Könnt ihr mir da helfen?', cta: 'Jetzt melden', line: 'Schreib uns kurz, worum es geht.', tags: ['lokal', 'nachbarschaft'] },
  },
  en: {
    barber: { hooks: ['Hair grows. We cut it.', 'The chair is waiting for you.'], ask: 'Any slots left this week?', cta: 'Book your slot', line: 'Tell us when it suits you and drop by.', tags: ['barber', 'haircut'] },
    beauty: { hooks: ["Today it's your turn.", 'Time just for you.'], ask: 'Do you have a slot soon?', cta: 'Book your slot', line: "Take a break. We'll take care of the rest.", tags: ['salon', 'beauty'] },
    restaurant: { hooks: ["Don't cook tonight.", 'Your table is waiting.'], ask: 'Do you have a table tonight?', cta: 'Book a table', line: 'Come in, sit down and leave the cooking to us.', tags: ['restaurant', 'food'] },
    cafe: { hooks: ['Coffee first. Then the rest.', "Come while it's warm."], ask: 'Are you open right now?', cta: 'Drop by', line: 'Sit down, breathe, order something good.', tags: ['cafe', 'coffee'] },
    fastfood: { hooks: ["Hungry? It's not far.", 'Two hands. One good reason.'], ask: 'Can I order ahead?', cta: 'Order now', line: 'Made fresh, straight into your hands.', tags: ['food', 'streetfood'] },
    garage: { hooks: ['Making a noise? Bring it in.', 'Your car is telling you something.'], ask: 'Could you take a look at my car?', cta: 'Book a visit', line: "Tell us what's wrong. We'll take a look.", tags: ['garage', 'carservice'] },
    cleaning: { hooks: ['You rest. We clean.', 'Clean. Without you.'], ask: 'Could you clean my flat?', cta: 'Get a quote', line: 'Tell us what needs cleaning. We do the rest.', tags: ['cleaning', 'home'] },
    building: { hooks: ['The wall is waiting.', 'You plan. We build.'], ask: 'Could you give me a quote?', cta: 'Get a quote', line: 'Send us a photo and the measurements. Then we talk about the price.', tags: ['renovation', 'builder'] },
    fitness: { hooks: ['Just start.', 'Excuses have the day off.'], ask: 'Can I come and try it out?', cta: 'Save your spot', line: "Come as you are. We'll show you the rest.", tags: ['fitness', 'training'] },
    shop: { hooks: ['Just looking? Come in.', "Touch it. Don't scroll it."], ask: 'Do you still have this?', cta: 'Drop by', line: 'Come in, look around and ask us anything.', tags: ['shopping', 'local'] },
    other: { hooks: ['Right around the corner.', 'Just ask us.'], ask: 'Could you help me with something?', cta: 'Get in touch', line: 'Drop us a line and tell us what you need.', tags: ['local', 'neighbourhood'] },
  },
}

/** Words that belong to a design, not to a kind of shop. */
const COMMON = {
  sq: {
    tearoff: ['Merre me vete.', 'Shkëput numrin, na telefono dhe kaq.'],
    receipt: ['Llogarinë, të lutem.', 'Ta dish çmimin para se të vish.'],
    open: 'Hapur', chat: 'Mjafton një mesazh.', reply: 'Na shkruaj kur të përshtatet.', bye: 'Shumë mirë, shihemi.',
    phone: 'Tel. ose WhatsApp:', message: 'Na shkruaj:',
    tip: 'Vendos vetëm vendin dhe moshën. Njerëzit e duhur i gjen vetë Meta.',
  },
  de: {
    tearoff: ['Zum Mitnehmen.', 'Nummer abreissen, anrufen, fertig.'],
    receipt: ['Die Rechnung, bitte.', 'Damit du den Preis schon vorher kennst.'],
    open: 'Offen', chat: 'Eine Nachricht reicht.', reply: 'Schreib uns, wann es dir passt.', bye: 'Super, bis dann.',
    phone: 'Tel. oder WhatsApp:', message: 'Schreib uns:',
    tip: 'Stell nur Ort und Alter ein. Die passenden Leute findet Meta selbst.',
  },
  en: {
    tearoff: ['Take one with you.', 'Tear off the number, call us, done.'],
    receipt: ['The bill, please.', 'So you know the price before you come.'],
    open: 'Open', chat: 'One message is enough.', reply: 'Tell us when it suits you.', bye: 'Great, see you then.',
    phone: 'Call or WhatsApp:', message: 'Message us:',
    tip: 'Only set the place and the age. Meta finds the right people on its own.',
  },
} satisfies Record<OfflineLang, unknown>

/** Where and for whom a shop like this should advertise. Rules of thumb, not measurements. */
const REACH: Record<Category, [radiusKm: number, ageMin: number, ageMax: number]> = {
  barber: [5, 16, 45], beauty: [10, 18, 60], restaurant: [8, 22, 65], cafe: [3, 18, 65], fastfood: [4, 16, 45],
  garage: [15, 20, 65], cleaning: [25, 28, 65], building: [30, 28, 65], fitness: [7, 18, 50], shop: [10, 18, 65],
  other: [10, 18, 65],
}

/** Same shop, same number, on every device. */
export function seedOf(text: string): number {
  let hash = 2166136261
  for (const char of text) hash = Math.imul(hash ^ char.codePointAt(0)!, 16777619)
  return hash >>> 0
}

const SOFT: Category[] = ['beauty', 'restaurant', 'cafe', 'shop']

/**
 * One ad that stops the thumb, one with the offer, one that tells people what to do.
 * `earlier` are the designs of the packs before, latest first. What was used longest ago comes back first.
 */
export function chooseDesigns(brief: Brief, hasPhoto: boolean, earlier: string[][] = []): DesignId[] {
  const seed = seedOf(`${brief.name}|${brief.city}`)
  const hours = brief.hours.trim() !== ''
  const stop: DesignId[] = hasPhoto
    ? (SOFT.includes(brief.category) ? ['arch', 'photo'] : ['photo'])
    : ['poster', ...(hours ? ['neon' as const] : []), ...(SOFT.includes(brief.category) ? ['arch' as const] : [])]
  const offer: DesignId[] = [
    ...(brief.price ? ['pricetag' as const] : []),
    ...(brief.services.length >= 2 ? ['receipt' as const] : []),
  ]
  const act: DesignId[] = ['chat', ...(brief.phone ? ['tearoff' as const] : [])]
  const spare: DesignId[] = ['poster', 'arch', ...act]

  const chosen: DesignId[] = []
  const packsAgo = (design: DesignId) => {
    const i = earlier.findIndex((designs) => designs.includes(design))
    return i < 0 ? Infinity : i
  }
  const pick = (from: DesignId[], shift: number) => {
    // Few details mean few designs. Then rather one from another group than the same as last week.
    const wide = from.every((d) => chosen.includes(d) || packsAgo(d) === 0) ? [...new Set([...from, ...spare])] : from
    const free = wide.filter((d) => !chosen.includes(d))
    const oldest = Math.max(...free.map(packsAgo))
    const options = free.filter((d) => packsAgo(d) === oldest)
    if (options.length > 0) chosen.push(options[(seed >>> shift) % options.length])
  }
  pick(stop, 0)
  pick(offer.length > 0 ? offer : ['poster', 'arch'], 3)
  pick(act, 6)
  return chosen
}

export function hashtags(brief: Brief, tags: string[]): string[] {
  const clean = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '')
  return [...new Set([brief.city, ...tags, brief.name].map(clean).filter(Boolean))].map((t) => `#${t}`)
}

export function writePack(brief: Brief, hasPhoto = false, designs = chooseDesigns(brief, hasPhoto)): AdPack {
  const lang: OfflineLang = brief.language in WORDS ? (brief.language as OfflineLang) : 'en'
  const words = WORDS[lang][brief.category]
  const common = COMMON[lang]
  const seed = seedOf(brief.name)
  const place = [brief.name, brief.city].filter(Boolean).join(', ')
  const offer = [brief.offer, brief.price].filter(Boolean).join(': ')

  const contact = brief.phone
    ? `${common.phone} ${brief.phone}`
    : brief.instagram ? `${common.message} @${brief.instagram.replace(/^@/, '')}` : ''
  const facts = [offer, [brief.name, brief.address, brief.city].filter(Boolean).join(', '), brief.hours, contact].filter(Boolean).join('\n')
  const caption = (opening: string) => `${opening}\n\n${facts}`

  const chat: ChatLine[] = [
    { from: 'customer', text: words.ask },
    ...(offer ? [{ from: 'shop' as const, text: offer }] : []),
    { from: 'shop', text: common.reply },
    { from: 'customer', text: common.bye },
  ]

  // The two hooks take turns, so poster and photo never say the same thing.
  let hook = seed
  const nextHook = () => words.hooks[hook++ % 2]

  const ads = designs.map((design): AdCopy => {
    const base = {
      design, cta: words.cta, hashtags: hashtags(brief, words.tags),
      price: brief.price, items: brief.services, chat,
    }
    switch (design) {
      case 'receipt': return { ...base, headline: common.receipt[0], sub: common.receipt[1], caption: caption(common.receipt.join(' ')) }
      case 'tearoff': return { ...base, headline: common.tearoff[0], sub: common.tearoff[1], caption: caption(common.tearoff.join(' ')) }
      case 'chat': return { ...base, headline: common.chat, sub: place, caption: caption(`${common.chat} ${common.reply}`) }
      case 'neon': return { ...base, headline: common.open, sub: brief.hours, caption: caption(words.line) }
      case 'pricetag': {
        const line = nextHook()
        const short = brief.offer.length > 0 && brief.offer.length <= 42
        return { ...base, headline: short ? brief.offer : line, sub: place, caption: caption(line) }
      }
      default: {
        const line = nextHook()
        return { ...base, headline: line, sub: brief.offer || words.line, caption: caption(`${line}\n${words.line}`) }
      }
    }
  })
  return { brief, ads, plan: planFor(brief.category, common.tip), source: 'builtin' }
}

function planFor(category: Category, tip: string): AdPlan {
  const [radiusKm, ageMin, ageMax] = REACH[category]
  return { radiusKm, ageMin, ageMax, days: 7, tip }
}
