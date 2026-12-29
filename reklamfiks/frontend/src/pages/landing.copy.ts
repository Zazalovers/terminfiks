import type { Category } from '../ads/types'
import type { UiLang } from '../lib/lang'

// "I" is the seller. One person makes and checks the ads, so the page says so.

export interface LandingCopy {
  title: string
  name: string
  nameExample: string
  city: string
  cityExample: string
  colour: string
  kind: string
  kinds: Record<Category, string>
  start: string
  startNote: string
  nameMissing: string
  where: string
  whatsApp: string
  country: string
  numberExample: Record<'CHF' | 'EUR', string>
  instagram: string
  offer: string
  offerExample: string
  price: string
  send: string
  sending: string
  back: string
  privacy: string
  contactMissing: string
  numberWrong: string
  done: string
  doneText: (shop: string, by: 'WhatsApp' | 'Instagram') => string
  failed: string
  busy: string
  adsLabel: string
  reelPlay: string
  reelPause: string
  pack: { title: string; text: string; points: string[] }
  steps: { title: string; list: string[] }
  prices: { title: string; once: string; onceText: string; weekly: string; weeklyText: string; perMonth: string; budget: string }
  questions: { title: string; list: [question: string, answer: string][] }
  again: string
  contact: string
}

export const LANDING: Record<UiLang, LandingCopy> = {
  sq: {
    title: 'Shkruaj emrin. Shiko reklamën.',
    name: 'Emri i dyqanit', nameExample: 'Berber Shala',
    city: 'Qyteti', cityExample: 'Prishtinë',
    colour: 'Ngjyra',
    kind: 'Çfarë dyqani është? Shkëput një.',
    kinds: {
      barber: 'Berber', beauty: 'Sallon', restaurant: 'Restorant', cafe: 'Kafene', fastfood: 'Fast food', garage: 'Autoservis',
      cleaning: 'Pastrim', building: 'Ndërtim', fitness: 'Fitnes', shop: 'Dyqan', other: 'Tjetër',
    },
    start: 'Dua mostrën falas',
    startNote: 'Pa llogari dhe pa kartë.',
    nameMissing: 'Shkruaj së pari emrin e dyqanit.',
    where: 'Ku ta dërgoj mostrën?',
    whatsApp: 'Numri yt në WhatsApp', country: 'Shteti',
    numberExample: { CHF: '079 123 45 67', EUR: '044 123 456' },
    instagram: 'ose emri yt në Instagram',
    offer: 'Çfarë do të reklamosh? (nëse e di)', offerExample: 'Prerje + mjekër', price: 'Çmimi',
    send: 'Dërgo', sending: 'Po dërgohet…', back: 'Kthehu',
    privacy: 'Numrin e përdor vetëm për këtë mostër.',
    contactMissing: 'Më duhet numri ose emri yt në Instagram.',
    numberWrong: 'Ky numër nuk duket i saktë. Kontrolloje edhe një herë.',
    done: 'U bë!',
    doneText: (shop, by) => `Mostrën për ${shop} ta dërgoj në ${by}.`,
    failed: 'Nuk u dërgua. Kontrollo internetin dhe provo përsëri.',
    busy: 'Shumë kërkesa njëherësh. Provo pas disa minutash.',
    adsLabel: 'Reklamat e tua', reelPlay: 'Luaj Reelin', reelPause: 'Ndal Reelin',
    pack: {
      title: 'Tri reklama dhe një Reel.',
      text: 'Për Instagram, Facebook, TikTok dhe statusin në WhatsApp. Ti vetëm i poston.',
      points: [
        'Çdo reklamë vjen në tri formate: feed, story dhe katror.',
        'Teksti nën postim dhe hashtagët janë të shkruar.',
        'Me një udhëzim të shkurtër: ku, për kë dhe sa ditë të reklamosh.',
      ],
    },
    steps: {
      title: 'Paguan vetëm nëse të pëlqen.',
      list: ['Shkruaj emrin e dyqanit dhe numrin tënd.', 'Shiko mostrën në telefon.', 'Të pëlqen? Paguaj dhe shkarkoji të gjitha. Nuk të pëlqen? Nuk paguan asgjë.'],
    },
    prices: {
      title: 'Dy çmime.',
      once: 'Një paketë', onceText: '3 reklama dhe 1 Reel. Paguan një herë.',
      weekly: 'Paketë e re çdo javë', weeklyText: 'Çdo javë 3 reklama dhe 1 Reel. E ndal kur të duash.',
      perMonth: 'në muaj',
      budget: 'Buxhetin e reklamës ia paguan Metës drejtpërdrejt, nga llogaria jote.',
    },
    questions: {
      title: 'Pyetje',
      list: [
        ['A i bën AI reklamat?', 'AI ndihmon me tekstin. Çdo reklamë e shikoj vetë para se ta marrësh. Njerëz artificialë dhe vlerësime të shpikura nuk ka.'],
        ['Nga vijnë fotot?', 'Nga ti, nëse do. Reklamat funksionojnë edhe pa foto.'],
        ['A i poston ti reklamat për mua?', 'Jo, i poston ti nga llogaria jote. Kështu llogaria dhe buxheti mbeten te ti.'],
        ['Po nëse dua diçka ndryshe?', 'Më shkruaj çfarë. E ndryshoj para se të paguash.'],
      ],
    },
    again: 'Shkruaj emrin e dyqanit tënd',
    contact: 'Më shkruaj në WhatsApp',
  },
  de: {
    title: 'Name rein. Werbung raus.',
    name: 'Wie heisst dein Laden?', nameExample: 'Barber Shala',
    city: 'Ort', cityExample: 'Winterthur',
    colour: 'Farbe',
    kind: 'Was für ein Laden ist es? Reiss einen ab.',
    kinds: {
      barber: 'Barber', beauty: 'Coiffeur', restaurant: 'Restaurant', cafe: 'Café', fastfood: 'Take-away', garage: 'Garage',
      cleaning: 'Reinigung', building: 'Bau', fitness: 'Fitness', shop: 'Geschäft', other: 'Anderes',
    },
    start: 'Gratis-Muster holen',
    startNote: 'Kein Konto, keine Karte.',
    nameMissing: 'Tipp zuerst den Namen ein.',
    where: 'Wohin soll das Muster?',
    whatsApp: 'Deine WhatsApp-Nummer', country: 'Land',
    numberExample: { CHF: '079 123 45 67', EUR: '044 123 456' },
    instagram: 'oder dein Instagram-Name',
    offer: 'Was willst du bewerben? (falls du es weisst)', offerExample: 'Schnitt + Bart', price: 'Preis',
    send: 'Abschicken', sending: 'Wird gesendet …', back: 'Zurück',
    privacy: 'Die Nummer nutze ich nur für dieses Muster.',
    contactMissing: 'Ich brauche deine Nummer oder deinen Instagram-Namen.',
    numberWrong: 'Die Nummer stimmt so nicht. Schau nochmal kurz drüber.',
    done: 'Angekommen!',
    doneText: (shop, by) => `Das Muster für ${shop} schicke ich dir per ${by}.`,
    failed: 'Das kam nicht an. Prüf dein Internet und versuch es nochmal.',
    busy: 'Zu viele Anfragen auf einmal. Versuch es in ein paar Minuten nochmal.',
    adsLabel: 'Deine Anzeigen', reelPlay: 'Reel abspielen', reelPause: 'Reel anhalten',
    pack: {
      title: 'Drei Anzeigen und ein Reel.',
      text: 'Für Instagram, Facebook, TikTok und den WhatsApp-Status. Du musst sie nur noch posten.',
      points: [
        'Jede Anzeige kommt in drei Formaten: Feed, Story und Quadrat.',
        'Der Text unter dem Post und die Hashtags sind schon geschrieben.',
        'Dazu eine kurze Anleitung: wo, für wen und wie lange du werben solltest.',
      ],
    },
    steps: {
      title: 'Du zahlst nur, wenn es dir gefällt.',
      list: ['Tipp den Namen vom Laden und deine Nummer ein.', 'Schau dir das Muster auf dem Handy an.', 'Gefällt es dir? Dann zahlst du und lädst alles herunter. Sonst kostet es nichts.'],
    },
    prices: {
      title: 'Zwei Preise.',
      once: 'Ein Paket', onceText: '3 Anzeigen und 1 Reel. Du zahlst einmal.',
      weekly: 'Jede Woche ein neues Paket', weeklyText: 'Jede Woche 3 Anzeigen und 1 Reel. Du hörst auf, wann du willst.',
      perMonth: 'im Monat',
      budget: 'Das Werbebudget zahlst du direkt an Meta, von deinem eigenen Konto.',
    },
    questions: {
      title: 'Fragen',
      list: [
        ['Macht das eine AI?', 'Die AI hilft beim Text. Ich schaue jede Anzeige selbst an, bevor du sie bekommst. Künstliche Menschen und erfundene Bewertungen gibt es nicht.'],
        ['Woher kommen die Fotos?', 'Von dir, wenn du willst. Die Anzeigen funktionieren auch ohne Foto.'],
        ['Postest du die Anzeigen für mich?', 'Nein, du postest sie von deinem Konto. So bleiben Konto und Budget bei dir.'],
        ['Und wenn ich etwas anders will?', 'Schreib mir, was. Ich ändere es, bevor du zahlst.'],
      ],
    },
    again: 'Namen vom Laden eintippen',
    contact: 'Schreib mir auf WhatsApp',
  },
  en: {
    title: 'Type your name. See your ad.',
    name: 'What is your shop called?', nameExample: 'Barber Shala',
    city: 'Town', cityExample: 'Prishtina',
    colour: 'Colour',
    kind: 'What kind of shop is it? Tear one off.',
    kinds: {
      barber: 'Barber', beauty: 'Salon', restaurant: 'Restaurant', cafe: 'Café', fastfood: 'Takeaway', garage: 'Garage',
      cleaning: 'Cleaning', building: 'Building', fitness: 'Fitness', shop: 'Store', other: 'Other',
    },
    start: 'Get my free sample',
    startNote: 'No account, no card.',
    nameMissing: 'Type the name of your shop first.',
    where: 'Where should I send it?',
    whatsApp: 'Your WhatsApp number', country: 'Country',
    numberExample: { CHF: '079 123 45 67', EUR: '044 123 456' },
    instagram: 'or your Instagram name',
    offer: 'What do you want to advertise? (if you know)', offerExample: 'Cut + beard', price: 'Price',
    send: 'Send', sending: 'Sending…', back: 'Back',
    privacy: 'I only use your number for this sample.',
    contactMissing: 'I need your number or your Instagram name.',
    numberWrong: 'That number does not look right. Please check it.',
    done: 'Got it!',
    doneText: (shop, by) => `I'll send you the sample for ${shop} on ${by}.`,
    failed: 'That did not arrive. Check your internet and try again.',
    busy: 'Too many requests at once. Try again in a few minutes.',
    adsLabel: 'Your ads', reelPlay: 'Play the Reel', reelPause: 'Pause the Reel',
    pack: {
      title: 'Three ads and a Reel.',
      text: 'For Instagram, Facebook, TikTok and your WhatsApp status. All you do is post them.',
      points: [
        'Every ad comes in three formats: feed, story and square.',
        'The text under the post and the hashtags are already written.',
        'Plus a short guide: where, for whom and for how many days to advertise.',
      ],
    },
    steps: {
      title: 'You only pay if you like it.',
      list: ['Type the name of your shop and your number.', 'Look at the sample on your phone.', 'Like it? Pay and download everything. If not, it costs nothing.'],
    },
    prices: {
      title: 'Two prices.',
      once: 'One pack', onceText: '3 ads and 1 Reel. You pay once.',
      weekly: 'A new pack every week', weeklyText: 'Every week 3 ads and 1 Reel. Stop whenever you want.',
      perMonth: 'a month',
      budget: 'You pay the ad budget directly to Meta, from your own account.',
    },
    questions: {
      title: 'Questions',
      list: [
        ['Does an AI make this?', 'The AI helps with the words. I look at every ad myself before you get it. There are no artificial people and no invented reviews.'],
        ['Where do the photos come from?', 'From you, if you like. The ads work without a photo too.'],
        ['Do you post the ads for me?', 'No, you post them from your own account. That way the account and the budget stay with you.'],
        ['What if I want something changed?', 'Tell me what. I change it before you pay.'],
      ],
    },
    again: 'Type the name of your shop',
    contact: 'Message me on WhatsApp',
  },
}
