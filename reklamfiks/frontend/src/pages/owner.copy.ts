import type { AdPlan } from '../ads/types'
import type { UiLang } from '../lib/lang'

// The owner opens this from a chat, on a phone, between two customers. "I" is the seller.

export interface OwnerCopy {
  /** Comes after the name of the shop. */
  title: string
  lead: string
  want: string
  adLabel: string
  reelPlay: string
  reelPause: string
  prices: string
  once: string
  onceNote: string
  weekly: string
  weeklyNote: string
  perMonth: string
  validUntil: (date: string) => string
  no: string
  pay: { title: string; copy: string; now: string; after: string; soon: string; other: string; chat: string; chatText: (shop: string) => string }
  thanks: { title: string; text: string; again: string }
  yours: {
    title: string
    lead: string
    allImages: string
    reel: string
    loading: string
    ready: string
    saveAs: string
    formats: Record<'feed' | 'story' | 'square', string>
    copy: string
    copied: string
    guide: string
    steps: (plan: AdPlan) => string[]
  }
  expired: { title: string; text: string }
  missing: { title: string; text: string }
  offline: { title: string; retry: string }
  failed: string
}

export const OWNER: Record<UiLang, OwnerCopy> = {
  sq: {
    title: 'shiko reklamat e tua.',
    lead: 'Tri reklama dhe një Reel për Instagram, Facebook, TikTok dhe WhatsApp. Mostra ka shenjë uji. Pas pagesës i merr të pastra dhe në madhësi të plotë.',
    want: 'I dua këto',
    adLabel: 'Reklamë', reelPlay: 'Luaj Reelin', reelPause: 'Ndal Reelin',
    prices: 'Cilën e do?',
    once: 'Këtë paketë', onceNote: 'Paguan një herë.',
    weekly: 'Paketë e re çdo javë', weeklyNote: 'E ndal kur të duash.', perMonth: 'në muaj',
    validUntil: (date) => `Linku vlen deri më ${date}.`,
    no: 'Jo, faleminderit',
    pay: {
      title: 'Shkëlqyeshëm! Tani pagesa.', copy: 'Kopjo', now: 'Paguaj tani',
      after: 'Sapo të arrijë pagesa, i shkarkon të gjitha këtu, në të njëjtin link.',
      soon: 'Të shkruaj së shpejti si mund të paguash.',
      other: 'Dua ta ndryshoj zgjedhjen', chat: 'Më shkruaj në WhatsApp',
      chatText: (shop) => `Përshëndetje! I dua reklamat për ${shop}.`,
    },
    thanks: { title: 'Në rregull.', text: 'Faleminderit për përgjigjen. Nuk të shkruaj më për këtë.', again: 'Shikoji edhe një herë' },
    yours: {
      title: 'Tani janë të tuat.', lead: 'Pa shenjë uji dhe në madhësi të plotë. Ruaji në telefon dhe postoji.',
      allImages: 'Ruaj të gjitha fotot', reel: 'Ruaj Reelin', loading: 'Po ngarkohet…', ready: 'Gati. Shtyp edhe një herë',
      saveAs: 'Ruaje për', formats: { feed: 'Feed', story: 'Story', square: 'Katror' },
      copy: 'Kopjo tekstin', copied: 'U kopjua',
      guide: 'Kështu i arrin njerëzit përreth',
      steps: (p) => [
        'Posto reklamën e parë në Instagram bashkë me tekstin. Të nesërmen posto Reelin. Reeli s’ka zë, prandaj zgjidh një këngë në Instagram.',
        'Nën postim shtyp «Boost post». Për këtë të duhet një llogari biznesi, që është falas.',
        `Zgjidh njerëz nga ${p.ageMin} deri në ${p.ageMax} vjeç, deri në ${p.radiusKm} km larg dyqanit.`,
        `Lëre ${p.days} ditë. Buxhetin e cakton vetë. Fillo me pak dhe shto vetëm nëse njerëzit shkruajnë.`,
        'Kur dikush shkruan, përgjigju shpejt.',
      ],
    },
    expired: { title: 'Ky link ka skaduar.', text: 'Ai vlen 30 ditë. Më shkruaj dhe ta dërgoj një të ri.' },
    missing: { title: 'Ky link nuk ekziston.', text: 'Hape edhe një herë nga mesazhi. Ndoshta i mungon një pjesë në fund.' },
    offline: { title: 'Nuk ka lidhje.', retry: 'Provo përsëri' },
    failed: 'Nuk funksionoi. Kontrollo internetin dhe provo përsëri.',
  },
  de: {
    title: 'das ist deine Werbung.',
    lead: 'Drei Anzeigen und ein Reel für Instagram, Facebook, TikTok und WhatsApp. Auf dem Muster liegt ein Wasserzeichen. Nach dem Bezahlen bekommst du alles sauber und in voller Grösse.',
    want: 'Die will ich haben',
    adLabel: 'Anzeige', reelPlay: 'Reel abspielen', reelPause: 'Reel anhalten',
    prices: 'Was darf es sein?',
    once: 'Dieses Paket', onceNote: 'Du zahlst einmal.',
    weekly: 'Jede Woche ein neues', weeklyNote: 'Du hörst auf, wann du willst.', perMonth: 'im Monat',
    validUntil: (date) => `Der Link gilt bis ${date}.`,
    no: 'Nein, danke',
    pay: {
      title: 'Super! Jetzt noch bezahlen.', copy: 'Kopieren', now: 'Jetzt bezahlen',
      after: 'Sobald die Zahlung da ist, lädst du alles hier herunter, über den gleichen Link.',
      soon: 'Ich schreibe dir gleich, wie du bezahlen kannst.',
      other: 'Auswahl ändern', chat: 'Schreib mir auf WhatsApp',
      chatText: (shop) => `Hallo! Ich will die Anzeigen für ${shop}.`,
    },
    thanks: { title: 'Alles klar.', text: 'Danke für deine Antwort. Ich schreibe dir deswegen nicht mehr.', again: 'Nochmal anschauen' },
    yours: {
      title: 'Jetzt gehören sie dir.', lead: 'Ohne Wasserzeichen und in voller Grösse. Speichere sie auf dem Handy und poste sie.',
      allImages: 'Alle Bilder speichern', reel: 'Reel speichern', loading: 'Wird geladen …', ready: 'Bereit. Nochmal tippen',
      saveAs: 'Speichern für', formats: { feed: 'Feed', story: 'Story', square: 'Quadrat' },
      copy: 'Text kopieren', copied: 'Kopiert',
      guide: 'So erreichst du Leute in deiner Nähe',
      steps: (p) => [
        'Poste die erste Anzeige mit dem Text auf Instagram. Am nächsten Tag postest du das Reel. Es hat keinen Ton, such dir dafür in Instagram ein Lied aus.',
        'Tipp unter dem Post auf «Beitrag bewerben». Dafür brauchst du ein Business-Konto, das ist gratis.',
        `Wähl Leute von ${p.ageMin} bis ${p.ageMax} Jahren, höchstens ${p.radiusKm} km vom Laden entfernt.`,
        `Lass sie ${p.days} Tage laufen. Das Budget bestimmst du. Fang klein an und erhöhe erst, wenn Leute schreiben.`,
        'Wenn jemand schreibt, antworte schnell.',
      ],
    },
    expired: { title: 'Dieser Link ist abgelaufen.', text: 'Er gilt 30 Tage. Schreib mir, dann schicke ich dir einen neuen.' },
    missing: { title: 'Diesen Link gibt es nicht.', text: 'Öffne ihn nochmal aus der Nachricht. Vielleicht fehlt am Ende ein Stück.' },
    offline: { title: 'Keine Verbindung.', retry: 'Nochmal versuchen' },
    failed: 'Das hat nicht geklappt. Prüf dein Internet und versuch es nochmal.',
  },
  en: {
    title: 'these are your ads.',
    lead: 'Three ads and a Reel for Instagram, Facebook, TikTok and WhatsApp. The sample has a watermark. After you pay, you get everything clean and in full size.',
    want: 'I want these',
    adLabel: 'Ad', reelPlay: 'Play the Reel', reelPause: 'Pause the Reel',
    prices: 'Which one would you like?',
    once: 'This pack', onceNote: 'You pay once.',
    weekly: 'A new one every week', weeklyNote: 'Stop whenever you want.', perMonth: 'a month',
    validUntil: (date) => `The link works until ${date}.`,
    no: 'No, thanks',
    pay: {
      title: 'Great! Now the payment.', copy: 'Copy', now: 'Pay now',
      after: 'As soon as the payment is in, you download everything here, with the same link.',
      soon: "I'll write to you shortly about how to pay.",
      other: 'Change my choice', chat: 'Message me on WhatsApp',
      chatText: (shop) => `Hi! I want the ads for ${shop}.`,
    },
    thanks: { title: 'All right.', text: "Thanks for telling me. I won't write to you about this again.", again: 'Look at them again' },
    yours: {
      title: "They're yours now.", lead: 'No watermark, full size. Save them on your phone and post them.',
      allImages: 'Save all images', reel: 'Save the Reel', loading: 'Loading…', ready: 'Ready. Tap once more',
      saveAs: 'Save for', formats: { feed: 'Feed', story: 'Story', square: 'Square' },
      copy: 'Copy the text', copied: 'Copied',
      guide: 'How to reach people near you',
      steps: (p) => [
        'Post the first ad on Instagram together with its text. Post the Reel the day after. It has no sound, so pick a song in Instagram.',
        'Tap “Boost post” under the post. You need a business account for this, which is free.',
        `Choose people from ${p.ageMin} to ${p.ageMax} years old, at most ${p.radiusKm} km from the shop.`,
        `Let it run for ${p.days} days. You decide the budget. Start small and only add more when people write to you.`,
        'When someone writes, answer quickly.',
      ],
    },
    expired: { title: 'This link has expired.', text: "It works for 30 days. Message me and I'll send you a new one." },
    missing: { title: 'This link does not exist.', text: 'Open it again from the message. A piece may be missing at the end.' },
    offline: { title: 'No connection.', retry: 'Try again' },
    failed: 'That did not work. Check your internet and try again.',
  },
}
