import type { DesignId, Lang } from '../ads/types'
import type { PackStatus, TodoKind } from './types'

// The studio is only for the seller, so it speaks Albanian and German.

export const STUDIO_LANGS = ['sq', 'de'] as const
export type StudioLang = (typeof STUDIO_LANGS)[number]

type AiProblem = 'ai_not_configured' | 'ai_busy' | 'ai_key_invalid' | 'ai_no_credit' | 'ai_failed' | 'ai_refused' | 'offline'

export interface StudioCopy {
  settings: string
  newShop: string
  logout: string
  home: string
  save: string
  saving: string
  saved: string
  cancel: string
  close: string
  retry: string
  failed: string
  offline: string
  gone: string
  copy: string
  copied: string
  loading: string
  tapAgain: string
  login: { title: string; password: string; go: string; wrong: string; busy: string; notSet: string }
  start: {
    earned: (month: string) => string
    goal: (amount: string) => string
    firstStrip: string
    monthly: string
    perMonth: (amount: string) => string
    open: string
    todo: string
    done: string
    since: (days: number) => string
    shops: string
    search: string
    nothingFound: string
    days: string
    sent: string
    opened: string
    interested: string
    paid: string
    nothingSent: string
    setup: string
    setupGo: string
    emptyTitle: string
    emptyText: string
    emptyGo: string
  }
  /** One sentence per thing to do. The same in the list and on the shop's page. */
  todo: Record<TodoKind, string>
  /** The button, when the thing to do is not a message. */
  todoGo: { makeSample: string; newWeeklyPack: string; close: string; finishPack: string; noResult: string }
  fromSite: string
  status: Record<PackStatus | 'none' | 'expired', string>
  monthly: string
  shop: {
    nothing: string
    packs: string
    pack: (date: string) => string
    newPack: string
    noPacks: string
    opened: (times: number) => string
    notSent: string
    subscription: string
    paidUntil: (amount: string, date: string) => string
    paidOver: (date: string) => string
    nextMonthPaid: string
    stop: string
    stopSure: (shop: string) => string
    payments: string
    addPayment: string
    undo: string
    undoTitle: string
    undoSure: string
    edit: string
    note: string
    remove: string
    removeSure: (shop: string) => string
  }
  form: {
    newTitle: string
    editTitle: string
    onlyFacts: string
    screenshot: string
    screenshotText: string
    reading: string
    readDone: string
    readNothing: string
    name: string
    city: string
    category: string
    address: string
    hours: string
    hoursExample: string
    sell: string
    offer: string
    offerExample: string
    price: string
    services: string
    service: string
    addRow: string
    removeRow: string
    details: string
    detailsExample: string
    contact: string
    phone: string
    sameWhatsApp: string
    whatsApp: string
    whatsAppIs: (number: string) => string
    numberWrong: string
    instagram: string
    instagramWrong: string
    look: string
    language: string
    needsAi: string
    colour: string
    currency: string
    currencyHint: string
    note: string
    noteHint: string
    nameMissing: string
    make: string
    preview: string
  }
  message: {
    lang: string
    text: string
    whatsApp: string
    noWhatsApp: string
    instagram: string
    noted: string
    onlyHere: string
    onlyKnown: string
    saveSample: string
    saveFinal: string
  }
  pay: {
    title: string
    once: string
    weekly: string
    amount: string
    amountWrong: string
    go: string
    done: string
  }
  pack: {
    title: (shop: string) => string
    noOffer: string
    edit: string
    ad: (n: number) => string
    reel: string
    reelPlay: string
    reelPause: string
    reelText: string
    formats: Record<'feed' | 'story' | 'square', string>
    design: string
    designs: Record<DesignId, string>
    missing: Record<'price' | 'contact' | 'photo', string>
    photoAdd: string
    photoChange: string
    photoHint: string
    photoBad: string
    fields: Record<'headline' | 'sub' | 'price' | 'items' | 'chat' | 'cta' | 'caption' | 'hashtags', string>
    ctaHint: string
    customer: string
    shop: string
    from: string
    addBubble: string
    number: (text: string) => string
    claim: (text: string) => string
    autosave: Record<'saved' | 'waiting' | 'failed', string>
    remove: string
    removeSure: string
    seeLink: string
    finish: string
    send: string
    update: string
    message: string
    unpaidSample: string
  }
  ai: {
    writing: string
    stop: string
    done: string
    undo: string
    all: string
    wish: string
    wishExample: string
    wishes: [string, string, string]
    go: string
    keep: string
    problems: Record<AiProblem, string>
    languageMissing: string
  }
  finish: {
    checkTitle: string
    checkGo: string
    checkBack: string
    makingTitle: string
    makingText: string
    failedTitle: string
    failedText: string
    noVideo: string
    notForInstagram: string
    readyTitle: (shop: string) => string
    price: string
    once: string
    weekly: string
    unlocked: string
    needsPayment: string
    sentTitle: string
    sentText: string
    updatedTitle: string
    updatedText: string
    toShop: string
  }
  config: {
    title: string
    you: string
    name: string
    nameHint: string
    whatsApp: string
    whatsAppHint: string
    pay: string
    info: string
    infoExample: string
    infoHint: string
    link: string
    linkHint: string
    linkWrong: string
    prices: string
    once: string
    weekly: string
    pricesHint: string
    goal: string
    goalHint: string
    currency: string
    imprint: string
    imprintHint: string
    amountWrong: string
    ai: string
    aiOn: string
    aiOff: string
    aiSteps: string[]
  }
  langs: Record<Lang, string>
}

export const STUDIO: Record<StudioLang, StudioCopy> = {
  sq: {
    settings: 'Cilësimet', newShop: 'Dyqan i ri', logout: 'Dil', home: 'Te fillimi',
    save: 'Ruaj', saving: 'Po ruhet…', saved: 'U ruajt.', cancel: 'Anulo', close: 'Mbylle', retry: 'Provo përsëri',
    failed: 'Nuk funksionoi. Kontrollo internetin dhe provo përsëri.',
    offline: 'Nuk ka lidhje me serverin.', gone: 'Kjo nuk ekziston më.',
    copy: 'Kopjo tekstin', copied: 'U kopjua', loading: 'Po ngarkohet…', tapAgain: 'Gati. Shtyp edhe një herë',
    login: {
      title: 'Studioja jote', password: 'Fjalëkalimi', go: 'Hyr', wrong: 'Fjalëkalimi nuk është i saktë.',
      busy: 'Shumë përpjekje. Prit pesë minuta dhe provo përsëri.',
      notSet: 'Ende nuk ka fjalëkalim. Vendose në server si Studio__Password dhe nise serverin përsëri.',
    },
    start: {
      earned: (month) => `Fituar në ${month}`, goal: (amount) => `Qëllimi: ${amount}`,
      firstStrip: 'Çdo shirit është një e dhjeta e qëllimit tënd. I pari të pret.',
      monthly: 'Abonimet', perMonth: (amount) => `${amount} në muaj`, open: 'Ende pa u paguar',
      todo: 'Për të bërë sot', done: 'Gjithçka u krye. Koha për një dyqan të ri.',
      since: (days) => (days < 1 ? 'që sot' : days === 1 ? 'që dje' : `prej ${days} ditësh`),
      shops: 'Dyqanet e tua', search: 'Kërko dyqanin', nothingFound: 'Nuk ka dyqan me këtë emër.',
      days: '30 ditët e fundit', sent: 'Të dërguara', opened: 'Të shikuara', interested: 'Deshën ta blejnë', paid: 'Të paguara',
      nothingSent: 'Ende nuk ke dërguar asgjë.',
      setup: 'Shkruaj së pari kush je dhe si të paguajnë.', setupGo: 'Plotëso',
      emptyTitle: 'Fillo me një dyqan që e njeh.',
      emptyText: 'Shkruaj emrin, qytetin dhe ofertën. Menjëherë ke tri reklama dhe një Reel për t’ia treguar.',
      emptyGo: 'Shto dyqanin e parë',
    },
    todo: {
      collectPayment: 'Do t’i blejë reklamat. Merre pagesën.',
      makeSample: 'Pret një mostër falas.',
      collectMonth: 'Muaji i paguar po mbaron.',
      newWeeklyPack: 'Koha për paketën e re të javës.',
      followUp: 'Ende pa përgjigje. Pyete shkurt.',
      lastFollowUp: 'Prapë pa përgjigje. Pyete për herë të fundit.',
      close: 'Nuk po përgjigjet. Mbylle paketën.',
      askResult: 'Pyete si shkuan reklamat.',
      finishPack: 'Paketa është nisur, por nuk është dërguar.',
    },
    todoGo: { makeSample: 'Bëje mostrën', newWeeklyPack: 'Bëj paketën e re', close: 'Mbylle', finishPack: 'Hape paketën', noResult: 'Mos e pyet' },
    fromSite: 'Kërkesa erdhi nga faqja jote.',
    status: { draft: 'E nisur', sent: 'E dërguar', interested: 'Do ta blejë', paid: 'E paguar', lost: 'Pa interes', none: 'Ende pa paketë', expired: 'Ka skaduar' },
    monthly: 'Abonim',
    shop: {
      nothing: 'Këtu tani nuk ka asgjë për të bërë.',
      packs: 'Paketat', pack: (date) => `Paketa e datës ${date}`, newPack: 'Paketë e re', noPacks: 'Ende nuk ke bërë paketë për këtë dyqan.',
      opened: (times) => (times === 0 ? 'Ende e pahapur' : times === 1 ? 'Hapur një herë' : `Hapur ${times} herë`), notSent: 'Ende e padërguar',
      subscription: 'Abonimi', paidUntil: (amount, date) => `${amount} në muaj. I paguar deri më ${date}.`, paidOver: (date) => `Ishte i paguar deri më ${date}.`,
      nextMonthPaid: 'Muaji tjetër u pagua', stop: 'Ndale abonimin',
      stopSure: (shop) => `Ta ndal abonimin e ${shop}? Paketat e paguara mbeten të hapura.`,
      payments: 'Pagesat', addPayment: 'Shëno pagesën', undo: 'Fshije', undoTitle: 'Fshije pagesën',
      undoSure: 'Ta fshij këtë pagesë? Reklamat mbyllen përsëri.',
      edit: 'Ndrysho të dhënat', note: 'Shënim', remove: 'Fshije dyqanin',
      removeSure: (shop) => `Ta fshij ${shop}? Paketat, skedarët dhe pagesat humbin përgjithmonë.`,
    },
    form: {
      newTitle: 'Dyqan i ri', editTitle: 'Ndrysho të dhënat',
      onlyFacts: 'Në reklama del vetëm ajo që shkruan këtu. Prandaj shkruaj vetëm çfarë është e vërtetë.',
      screenshot: 'Ngarko një foto të profilit', screenshotText: 'Bëj screenshot të profilit në Instagram ose të listës së çmimeve. AI i plotëson fushat e zbrazëta.',
      reading: 'Po lexohet…', readDone: 'U plotësua. Kontrollo a është gjithçka e saktë.', readNothing: 'Në foto nuk kishte asgjë të re për t’u lexuar.',
      name: 'Emri i dyqanit', city: 'Qyteti', category: 'Lloji', address: 'Adresa', hours: 'Orari', hoursExample: 'E hënë–e shtunë 9–19',
      sell: 'Çfarë do të shesë reklama?', offer: 'Oferta', offerExample: 'Prerje + mjekër', price: 'Çmimi',
      services: 'Shërbime të tjera me çmim', service: 'Shërbimi', addRow: 'Shto rresht', removeRow: 'Hiqe rreshtin',
      details: 'Çfarë ka të veçantë?', detailsExample: 'Hapur që nga marsi, parkim para derës, flet edhe gjermanisht',
      contact: 'Kontakti', phone: 'Telefoni në reklamë', sameWhatsApp: 'Ky numër ka edhe WhatsApp', whatsApp: 'Numri në WhatsApp',
      whatsAppIs: (number) => `Mesazhi shkon te ${number}.`, numberWrong: 'Ky numër nuk duket i saktë. Shiko edhe a është zgjedhur shteti i duhur.',
      instagram: 'Emri në Instagram', instagramWrong: 'Ky nuk është emër i Instagramit.',
      look: 'Pamja', language: 'Gjuha e reklamave', needsAi: 'vetëm me AI', colour: 'Ngjyra e dyqanit',
      currency: 'Ky dyqan të paguan në', currencyHint: 'Prej këtu varet çmimi yt.',
      note: 'Shënim vetëm për ty', noteHint: 'Dyqani nuk e sheh.',
      nameMissing: 'Shkruaj së pari emrin e dyqanit.', make: 'Bëji reklamat', preview: 'Kështu do të duket',
    },
    message: {
      lang: 'Gjuha e mesazhit', text: 'Mesazhi yt', whatsApp: 'Hape në WhatsApp', noWhatsApp: 'Për këtë dyqan nuk ka numër WhatsApp-i.',
      instagram: 'Kopjo dhe hape Instagramin', noted: 'U shënua.',
      onlyHere: 'Studioja punon vetëm në kompjuterin tënd, prandaj linkun nuk do ta hapte dot askush. Ruaji fotot dhe Reelin dhe bashkëngjiti te mesazhi.',
      onlyKnown: 'Shkruaju vetëm dyqaneve që i njeh ose që të kanë pyetur. Reklama pa pëlqim është e ndaluar në shumë vende.',
      saveSample: 'Ruaj mostrën', saveFinal: 'Ruaj reklamat e gatshme',
    },
    pay: {
      title: 'Shëno pagesën', once: 'Këtë paketë', weekly: 'Paketë e re çdo javë', amount: 'Shuma që arriti', amountWrong: 'Shkruaje shumën me numër.',
      go: 'U pagua', done: 'Pagesa u shënua.',
    },
    pack: {
      title: (shop) => `Reklamat për ${shop}`, noOffer: 'Ende pa ofertë dhe pa çmim', edit: 'Ndrysho të dhënat',
      ad: (n) => `Reklama ${n}`, reel: 'Reel', reelPlay: 'Luaj Reelin', reelPause: 'Ndal Reelin',
      reelText: 'Reeli i tregon tri reklamat njëra pas tjetrës dhe në fund emrin, vendin dhe numrin. Kur i ndryshon reklamat, ndryshon edhe Reeli.',
      formats: { feed: 'Feed', story: 'Story', square: 'Katror' },
      design: 'Dizajni',
      designs: { poster: 'Poster', receipt: 'Faturë', tearoff: 'Fletushkë', pricetag: 'Etiketë', neon: 'Neon', chat: 'Bisedë', photo: 'Foto', arch: 'Hark' },
      missing: { price: 'duhet çmimi', contact: 'duhet numri', photo: 'duhet fotoja' },
      photoAdd: 'Ngarko një foto të dyqanit', photoChange: 'Foto tjetër', photoHint: 'Vetëm foto që t’i ka dhënë ose lejuar dyqani.',
      photoBad: 'Këtë foto nuk mund ta hap. Merr një JPG ose PNG.',
      fields: { headline: 'Titulli', sub: 'Rreshti i dytë', price: 'Çmimi', items: 'Shërbimet dhe çmimet', chat: 'Biseda', cta: 'Thirrja', caption: 'Teksti nën postim', hashtags: 'Hashtagët' },
      ctaHint: 'Del edhe në fund të Reelit.',
      customer: 'Klienti', shop: 'Dyqani', from: 'Kush e shkruan', addBubble: 'Shto mesazh',
      number: (text) => `«${text}» nuk është në të dhënat e dyqanit.`, claim: (text) => `«${text}» nuk e vërteton dot askush. Hiqe.`,
      autosave: { saved: 'U ruajt', waiting: 'Po ruhet…', failed: 'Nuk u ruajt' },
      remove: 'Fshije paketën', removeSure: 'Ta fshij këtë paketë? Linku i saj nuk hapet më.',
      seeLink: 'Shikoje si dyqani', finish: 'Përfundoje', send: 'Dërgoje', update: 'Përditëso linkun', message: 'Mesazhi',
      unpaidSample: 'Mostra ka shenjë uji. Skedarët e pastër hapen pas pagesës.',
    },
    ai: {
      writing: 'AI po shkruan tekste për këtë dyqan…', stop: 'Ndale', done: 'AI shkroi tekste të reja.', undo: 'Kthe të vjetrat',
      all: 'Shkruaji të gjitha përsëri', wish: 'Çfarë duhet ndryshuar?', wishExample: 'më miqësor',
      wishes: ['Më shkurt', 'Me më shumë humor', 'Më drejtpërdrejt'], go: 'Shkruaje përsëri',
      keep: 'Tekstet e tanishme mbeten.',
      problems: {
        ai_not_configured: 'AI nuk është ndezur.', ai_busy: 'AI është shumë e zënë. Provo pas një minute.',
        ai_key_invalid: 'Çelësi i AI nuk është i saktë. Kontrollo ANTHROPIC_API_KEY në server.',
        ai_no_credit: 'Krediti për AI ka mbaruar. Shto te platform.claude.com.',
        ai_failed: 'AI nuk dha përgjigje të përdorshme. Provo edhe një herë.', ai_refused: 'Për këtë AI nuk shkruan. Ndrysho të dhënat ose dëshirën.',
        offline: 'Nuk ka lidhje me serverin.',
      },
      languageMissing: 'Këtë gjuhë e shkruan vetëm AI. Tekstet më poshtë janë anglisht.',
    },
    finish: {
      checkTitle: 'A është kjo e vërtetë?', checkGo: 'Po, është e saktë', checkBack: 'Ndryshoje',
      makingTitle: 'Po bëhen skedarët', makingText: 'Lëre këtë dritare të hapur.', failedTitle: 'Nuk funksionoi', failedText: 'Kontrollo internetin dhe provo përsëri. Nëse nuk ndihmon, ngarkoje faqen përsëri.',
      noVideo: 'Ky shfletues nuk bën dot video. Hape studion në Chrome, Edge ose Safari.',
      notForInstagram: 'Ky shfletues bën video që Instagrami nuk e pranon. Bëje paketën në Chrome, Edge ose Safari para se ta shesësh.',
      readyTitle: (shop) => `Gati për ${shop}`, price: 'Çmimi për këtë dyqan', once: 'Kjo paketë', weekly: 'Abonimi në muaj',
      unlocked: 'Kjo paketë është e paguar. Dyqani mund t’i shkarkojë menjëherë të gjitha.',
      needsPayment: 'Mostrën falas ky dyqan e ka marrë tashmë. Kjo paketë dërgohet sapo të paguhet.',
      sentTitle: 'U dërgua', sentText: 'Nëse nuk përgjigjet, pas dy ditësh ta kujtoj ta pyesësh.',
      updatedTitle: 'Linku u përditësua', updatedText: 'Dyqani e sheh versionin e ri në të njëjtin link.', toShop: 'Te dyqani',
    },
    config: {
      title: 'Cilësimet', you: 'Ti', name: 'Emri yt', nameHint: 'Del në mesazhin e parë dhe në faqen tënde.',
      whatsApp: 'Numri yt në WhatsApp', whatsAppHint: 'Që dyqanet të mund të të shkruajnë.',
      pay: 'Kështu të paguajnë', info: 'Të dhënat e pagesës', infoExample: 'TWINT: 079 123 45 67\nIBAN: CH00 …\nEmri: …', infoHint: 'Dyqani i sheh sapo thotë po.',
      link: 'Linku i pagesës (nëse ke)', linkHint: 'Për shembull nga Stripe, PayPal ose Revolut.', linkWrong: 'Linku duhet të fillojë me https://',
      prices: 'Çmimet e tua', once: 'Një paketë', weekly: 'Abonimi në muaj', pricesHint: 'Në abonim dyqani merr çdo javë një paketë të re. Çmimet e reja vlejnë vetëm për paketat e reja.',
      goal: 'Qëllimi yt në muaj', goalHint: 'Shkruaj 0 nëse nuk do qëllim.', currency: 'Llogarit në',
      imprint: 'Emri dhe adresa për faqen', imprintHint: 'Kush shet diçka në internet, zakonisht duhet ta tregojë kush është.',
      amountWrong: 'Një shumë nuk duket e saktë.',
      ai: 'AI', aiOn: 'AI është e ndezur. Ajo shkruan tekstet dhe lexon foto të profilit.',
      aiOff: 'AI është e fikur. Studioja përdor tekste të gatshme shqip, gjermanisht dhe anglisht. Me AI çdo dyqan merr tekste të vetat, në tetë gjuhë.',
      aiSteps: ['Krijo një çelës te platform.claude.com dhe shto pak kredit.', 'Vendose çelësin në server si ANTHROPIC_API_KEY.', 'Nise serverin përsëri.'],
    },
    langs: { sq: 'Shqip', de: 'Gjermanisht', en: 'Anglisht', fr: 'Frëngjisht', it: 'Italisht', mk: 'Maqedonisht', tr: 'Turqisht', sr: 'Serbisht' },
  },
  de: {
    settings: 'Einstellungen', newShop: 'Neuer Laden', logout: 'Abmelden', home: 'Zum Start',
    save: 'Speichern', saving: 'Wird gespeichert …', saved: 'Gespeichert.', cancel: 'Abbrechen', close: 'Schliessen', retry: 'Nochmal versuchen',
    failed: 'Das hat nicht geklappt. Prüf dein Internet und versuch es nochmal.',
    offline: 'Keine Verbindung zum Server.', gone: 'Das gibt es nicht mehr.',
    copy: 'Text kopieren', copied: 'Kopiert', loading: 'Wird geladen …', tapAgain: 'Bereit. Nochmal tippen',
    login: {
      title: 'Dein Studio', password: 'Passwort', go: 'Anmelden', wrong: 'Das Passwort stimmt nicht.',
      busy: 'Zu viele Versuche. Warte fünf Minuten und versuch es nochmal.',
      notSet: 'Es gibt noch kein Passwort. Setz es auf dem Server als Studio__Password und starte den Server neu.',
    },
    start: {
      earned: (month) => `Im ${month} verdient`, goal: (amount) => `Ziel: ${amount}`,
      firstStrip: 'Jeder Streifen ist ein Zehntel von deinem Ziel. Der erste wartet.',
      monthly: 'Abos', perMonth: (amount) => `${amount} im Monat`, open: 'Noch nicht bezahlt',
      todo: 'Heute zu tun', done: 'Alles erledigt. Zeit für einen neuen Laden.',
      since: (days) => (days < 1 ? 'seit heute' : days === 1 ? 'seit gestern' : `seit ${days} Tagen`),
      shops: 'Deine Läden', search: 'Laden suchen', nothingFound: 'Kein Laden mit diesem Namen.',
      days: 'Letzte 30 Tage', sent: 'Verschickt', opened: 'Angeschaut', interested: 'Wollten kaufen', paid: 'Bezahlt',
      nothingSent: 'Du hast noch nichts verschickt.',
      setup: 'Trag zuerst ein, wer du bist und wie man dich bezahlt.', setupGo: 'Eintragen',
      emptyTitle: 'Fang mit einem Laden an, den du kennst.',
      emptyText: 'Tipp Name, Ort und Angebot ein. Danach hast du sofort drei Anzeigen und ein Reel zum Zeigen.',
      emptyGo: 'Ersten Laden erfassen',
    },
    todo: {
      collectPayment: 'Will die Anzeigen kaufen. Hol die Zahlung.',
      makeSample: 'Wartet auf ein Gratis-Muster.',
      collectMonth: 'Der bezahlte Monat geht zu Ende.',
      newWeeklyPack: 'Zeit für das neue Wochenpaket.',
      followUp: 'Noch keine Antwort. Frag kurz nach.',
      lastFollowUp: 'Immer noch keine Antwort. Frag ein letztes Mal.',
      close: 'Es kommt keine Antwort. Schliess das Paket ab.',
      askResult: 'Frag, wie die Anzeigen liefen.',
      finishPack: 'Das Paket ist angefangen, aber nicht verschickt.',
    },
    todoGo: { makeSample: 'Muster machen', newWeeklyPack: 'Neues Paket machen', close: 'Abschliessen', finishPack: 'Paket öffnen', noResult: 'Nicht fragen' },
    fromSite: 'Die Anfrage kam über deine Webseite.',
    status: { draft: 'Angefangen', sent: 'Verschickt', interested: 'Will kaufen', paid: 'Bezahlt', lost: 'Kein Interesse', none: 'Noch kein Paket', expired: 'Abgelaufen' },
    monthly: 'Abo',
    shop: {
      nothing: 'Hier ist gerade nichts zu tun.',
      packs: 'Pakete', pack: (date) => `Paket vom ${date}`, newPack: 'Neues Paket', noPacks: 'Für diesen Laden gibt es noch kein Paket.',
      opened: (times) => (times === 0 ? 'Noch nicht geöffnet' : times === 1 ? 'Einmal geöffnet' : `${times}-mal geöffnet`), notSent: 'Noch nicht verschickt',
      subscription: 'Abo', paidUntil: (amount, date) => `${amount} im Monat. Bezahlt bis ${date}.`, paidOver: (date) => `War bis ${date} bezahlt.`,
      nextMonthPaid: 'Nächster Monat ist bezahlt', stop: 'Abo beenden',
      stopSure: (shop) => `Das Abo von ${shop} beenden? Bezahlte Pakete bleiben offen.`,
      payments: 'Zahlungen', addPayment: 'Zahlung eintragen', undo: 'Löschen', undoTitle: 'Zahlung löschen',
      undoSure: 'Hast du dich vertippt? Ohne die Zahlung sind die Anzeigen wieder gesperrt.',
      edit: 'Angaben ändern', note: 'Notiz', remove: 'Laden löschen',
      removeSure: (shop) => `${shop} löschen? Pakete, Dateien und Zahlungen sind dann für immer weg.`,
    },
    form: {
      newTitle: 'Neuer Laden', editTitle: 'Angaben ändern',
      onlyFacts: 'In die Anzeigen kommt nur, was hier steht. Schreib darum nur, was stimmt.',
      screenshot: 'Bild vom Profil hochladen', screenshotText: 'Mach einen Screenshot vom Instagram-Profil oder von der Preisliste. Die AI füllt die leeren Felder aus.',
      reading: 'Wird gelesen …', readDone: 'Ausgefüllt. Prüf bitte, ob alles stimmt.', readNothing: 'Auf dem Bild war nichts Neues zu lesen.',
      name: 'Name vom Laden', city: 'Ort', category: 'Art', address: 'Adresse', hours: 'Öffnungszeiten', hoursExample: 'Di–Sa 9–19 Uhr',
      sell: 'Was soll die Anzeige verkaufen?', offer: 'Angebot', offerExample: 'Schnitt + Bart', price: 'Preis',
      services: 'Weitere Leistungen mit Preis', service: 'Leistung', addRow: 'Zeile hinzufügen', removeRow: 'Zeile entfernen',
      details: 'Was ist besonders?', detailsExample: 'Offen seit März, Parkplatz vor der Tür, spricht auch Albanisch',
      contact: 'Kontakt', phone: 'Telefon auf der Anzeige', sameWhatsApp: 'Diese Nummer hat auch WhatsApp', whatsApp: 'WhatsApp-Nummer',
      whatsAppIs: (number) => `Die Nachricht geht an ${number}.`, numberWrong: 'Die Nummer stimmt so nicht. Schau auch, ob das Land davor stimmt.',
      instagram: 'Instagram-Name', instagramWrong: 'Das ist kein Instagram-Name.',
      look: 'Aussehen', language: 'Sprache der Anzeigen', needsAi: 'nur mit AI', colour: 'Farbe vom Laden',
      currency: 'Dieser Laden zahlt dir in', currencyHint: 'Davon hängt dein Preis ab.',
      note: 'Notiz nur für dich', noteHint: 'Der Laden sieht sie nicht.',
      nameMissing: 'Tipp zuerst den Namen ein.', make: 'Anzeigen machen', preview: 'So sieht es aus',
    },
    message: {
      lang: 'Sprache der Nachricht', text: 'Deine Nachricht', whatsApp: 'In WhatsApp öffnen', noWhatsApp: 'Für diesen Laden ist keine WhatsApp-Nummer erfasst.',
      instagram: 'Kopieren und Instagram öffnen', noted: 'Eingetragen.',
      onlyHere: 'Das Studio läuft nur auf deinem Computer, darum könnte niemand den Link öffnen. Speichere die Bilder und das Reel und häng sie an die Nachricht.',
      onlyKnown: 'Schreib nur Läden, die du kennst oder die dich gefragt haben. Werbung ohne Einverständnis ist in vielen Ländern verboten.',
      saveSample: 'Muster speichern', saveFinal: 'Fertige Anzeigen speichern',
    },
    pay: {
      title: 'Zahlung eintragen', once: 'Dieses Paket', weekly: 'Jede Woche ein neues', amount: 'Angekommener Betrag', amountWrong: 'Tipp den Betrag als Zahl ein.',
      go: 'Ist bezahlt', done: 'Die Zahlung ist eingetragen.',
    },
    pack: {
      title: (shop) => `Anzeigen für ${shop}`, noOffer: 'Noch ohne Angebot und Preis', edit: 'Angaben ändern',
      ad: (n) => `Anzeige ${n}`, reel: 'Reel', reelPlay: 'Reel abspielen', reelPause: 'Reel anhalten',
      reelText: 'Das Reel zeigt die drei Anzeigen nacheinander, am Schluss Name, Ort und Nummer. Wenn du die Anzeigen änderst, ändert sich auch das Reel.',
      formats: { feed: 'Feed', story: 'Story', square: 'Quadrat' },
      design: 'Design',
      designs: { poster: 'Plakat', receipt: 'Kassenzettel', tearoff: 'Abreisszettel', pricetag: 'Preisschild', neon: 'Neon', chat: 'Chat', photo: 'Foto', arch: 'Bogen' },
      missing: { price: 'braucht Preis', contact: 'braucht Nummer', photo: 'braucht Foto' },
      photoAdd: 'Foto vom Laden hochladen', photoChange: 'Anderes Foto', photoHint: 'Nur Fotos, die dir der Laden gegeben oder erlaubt hat.',
      photoBad: 'Dieses Bild lässt sich nicht öffnen. Nimm ein JPG oder PNG.',
      fields: { headline: 'Titel', sub: 'Zweite Zeile', price: 'Preis', items: 'Leistungen und Preise', chat: 'Chat', cta: 'Aufforderung', caption: 'Text unter dem Post', hashtags: 'Hashtags' },
      ctaHint: 'Steht auch am Schluss vom Reel.',
      customer: 'Kunde', shop: 'Laden', from: 'Wer schreibt', addBubble: 'Nachricht hinzufügen',
      number: (text) => `«${text}» steht nicht in den Angaben vom Laden.`, claim: (text) => `«${text}» kann niemand nachprüfen. Lass es weg.`,
      autosave: { saved: 'Gespeichert', waiting: 'Wird gespeichert …', failed: 'Nicht gespeichert' },
      remove: 'Paket löschen', removeSure: 'Dieses Paket löschen? Der Link dazu geht dann nicht mehr auf.',
      seeLink: 'Ansehen wie der Laden', finish: 'Fertig machen', send: 'Verschicken', update: 'Link aktualisieren', message: 'Nachricht',
      unpaidSample: 'Auf dem Muster liegt ein Wasserzeichen. Die sauberen Dateien gehen nach der Zahlung auf.',
    },
    ai: {
      writing: 'Die AI schreibt gerade Texte für diesen Laden …', stop: 'Abbrechen', done: 'Die AI hat neue Texte geschrieben.', undo: 'Alte zurückholen',
      all: 'Alle neu schreiben', wish: 'Was soll anders sein?', wishExample: 'freundlicher',
      wishes: ['Kürzer', 'Mit mehr Humor', 'Direkter'], go: 'Neu schreiben',
      keep: 'Die jetzigen Texte bleiben.',
      problems: {
        ai_not_configured: 'Die AI ist nicht eingeschaltet.', ai_busy: 'Die AI ist gerade überlastet. Versuch es in einer Minute nochmal.',
        ai_key_invalid: 'Der AI-Schlüssel stimmt nicht. Prüf ANTHROPIC_API_KEY auf dem Server.',
        ai_no_credit: 'Das AI-Guthaben ist leer. Lad es auf platform.claude.com auf.',
        ai_failed: 'Die AI hat keine brauchbare Antwort gegeben. Versuch es nochmal.', ai_refused: 'Dazu schreibt die AI nichts. Ändere die Angaben oder den Wunsch.',
        offline: 'Keine Verbindung zum Server.',
      },
      languageMissing: 'Diese Sprache kann nur die AI. Die Texte unten sind Englisch.',
    },
    finish: {
      checkTitle: 'Stimmt das wirklich?', checkGo: 'Ja, das stimmt', checkBack: 'Ändern',
      makingTitle: 'Die Dateien werden gemacht', makingText: 'Lass dieses Fenster offen.', failedTitle: 'Das hat nicht geklappt', failedText: 'Prüf dein Internet und versuch es nochmal. Hilft das nicht, lade die Seite neu.',
      noVideo: 'Dieser Browser kann keine Videos machen. Öffne das Studio in Chrome, Edge oder Safari.',
      notForInstagram: 'Dieser Browser macht Videos, die Instagram nicht annimmt. Mach das Paket in Chrome, Edge oder Safari, bevor du es verkaufst.',
      readyTitle: (shop) => `Bereit für ${shop}`, price: 'Preis für diesen Laden', once: 'Dieses Paket', weekly: 'Abo pro Monat',
      unlocked: 'Dieses Paket ist bezahlt. Der Laden kann sofort alles herunterladen.',
      needsPayment: 'Das Gratis-Muster hat dieser Laden schon bekommen. Dieses Paket geht raus, sobald es bezahlt ist.',
      sentTitle: 'Verschickt', sentText: 'Kommt keine Antwort, erinnere ich dich in zwei Tagen ans Nachfragen.',
      updatedTitle: 'Der Link ist aktualisiert', updatedText: 'Der Laden sieht die neue Version unter dem gleichen Link.', toShop: 'Zum Laden',
    },
    config: {
      title: 'Einstellungen', you: 'Du', name: 'Dein Name', nameHint: 'Steht in der ersten Nachricht und auf deiner Webseite.',
      whatsApp: 'Deine WhatsApp-Nummer', whatsAppHint: 'Damit Läden dir schreiben können.',
      pay: 'So wirst du bezahlt', info: 'Zahlungsangaben', infoExample: 'TWINT: 079 123 45 67\nIBAN: CH00 …\nName: …', infoHint: 'Der Laden sieht sie, sobald er Ja sagt.',
      link: 'Zahlungslink (falls du einen hast)', linkHint: 'Zum Beispiel von Stripe, PayPal oder Revolut.', linkWrong: 'Der Link muss mit https:// anfangen.',
      prices: 'Deine Preise', once: 'Ein Paket', weekly: 'Abo pro Monat', pricesHint: 'Im Abo bekommt der Laden jede Woche ein neues Paket. Neue Preise gelten nur für neue Pakete.',
      goal: 'Dein Ziel im Monat', goalHint: 'Tipp 0 ein, wenn du kein Ziel willst.', currency: 'Du rechnest in',
      imprint: 'Name und Adresse für die Webseite', imprintHint: 'Wer im Internet etwas verkauft, muss meistens zeigen, wer er ist.',
      amountWrong: 'Ein Betrag stimmt so nicht.',
      ai: 'AI', aiOn: 'Die AI ist eingeschaltet. Sie schreibt die Texte und liest Bilder vom Profil.',
      aiOff: 'Die AI ist ausgeschaltet. Das Studio nimmt eingebaute Texte auf Albanisch, Deutsch und Englisch. Mit AI bekommt jeder Laden eigene Texte, in acht Sprachen.',
      aiSteps: ['Mach auf platform.claude.com einen Schlüssel und lade etwas Guthaben auf.', 'Setz den Schlüssel auf dem Server als ANTHROPIC_API_KEY.', 'Starte den Server neu.'],
    },
    langs: { sq: 'Albanisch', de: 'Deutsch', en: 'Englisch', fr: 'Französisch', it: 'Italienisch', mk: 'Mazedonisch', tr: 'Türkisch', sr: 'Serbisch' },
  },
}
