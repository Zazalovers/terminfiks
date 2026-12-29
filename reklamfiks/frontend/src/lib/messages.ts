import type { UiLang } from './lang'

// One message for one shop, written to be sent by hand (rule A5). Short, like a person would write it.

export type MessageKind = 'sample' | 'weekly' | 'followUp' | 'lastFollowUp' | 'payment' | 'unlocked' | 'month' | 'result'

export interface MessageFacts {
  shop: string
  seller: string
  /** Empty while the app only runs on your own computer: nobody else could open it. Then you send the files yourself. */
  link: string
  /** e.g. "CHF 99" */
  amount: string
  /** The amount is per month. */
  monthly: boolean
  /** How to pay, from the settings. */
  pay: string
}

type Template = (f: MessageFacts) => string[]

const TEMPLATES: Record<UiLang, Record<MessageKind, Template>> = {
  sq: {
    sample: (f) => [f.seller ? `Përshëndetje, jam ${f.seller}.` : 'Përshëndetje!', `I bëra tri reklama dhe një Reel për ${f.shop}. Shikimi është falas${f.link ? ':' : '.'}`, f.link, 'Të pëlqen ndonjëra?'],
    weekly: (f) => [`Përshëndetje! Reklamat e kësaj jave për ${f.shop} janë gati.${f.link && ' Shkarkoji këtu:'}`, f.link],
    followUp: (f) => [`Përshëndetje! A i pe reklamat për ${f.shop}?`, f.link, 'Nëse dëshiron të ndryshosh diçka, më shkruaj.'],
    lastFollowUp: (f) => [`Përshëndetje, po të shkruaj për herë të fundit. ${f.link ? `Reklamat për ${f.shop} i gjen ende këtu:` : `A i do ende reklamat për ${f.shop}?`}`, f.link, 'Nëse nuk të duhen, s’ka asnjë problem.'],
    payment: (f) => [`Më vjen mirë që të pëlqejnë reklamat për ${f.shop}! Çmimi është ${f.amount}${f.monthly ? ' në muaj' : ''}.`, f.pay, f.link ? 'Sapo të arrijë pagesa, i shkarkon këtu:' : 'Sapo të arrijë pagesa, t’i dërgoj reklamat e gatshme.', f.link],
    unlocked: (f) => [`Faleminderit, pagesa arriti! ${f.link ? `Reklamat për ${f.shop} mund t’i shkarkosh tani këtu:` : `Tani t’i dërgoj reklamat e gatshme për ${f.shop}.`}`, f.link],
    month: (f) => [`Përshëndetje! Muaji i paguar për ${f.shop} po mbaron. A vazhdojmë edhe muajin tjetër për ${f.amount}?`, f.pay],
    result: (f) => [`Përshëndetje! Si shkuan reklamat për ${f.shop}? A erdhi dikush falë tyre?`, `Nëse do, të bëj çdo javë një paketë të re, ${f.amount} në muaj.`],
  },
  de: {
    sample: (f) => [f.seller ? `Hallo, ich bin ${f.seller}.` : 'Hallo!', `Ich habe drei Anzeigen und ein Reel für ${f.shop} gemacht. Anschauen kostet nichts${f.link ? ':' : '.'}`, f.link, 'Gefällt dir eine davon?'],
    weekly: (f) => [`Hallo! Die Anzeigen dieser Woche für ${f.shop} sind fertig.${f.link && ' Hier kannst du sie herunterladen:'}`, f.link],
    followUp: (f) => [`Hallo! Hast du die Anzeigen für ${f.shop} schon gesehen?`, f.link, 'Wenn du etwas anders willst, schreib mir einfach.'],
    lastFollowUp: (f) => [`Hallo, ich melde mich noch ein letztes Mal. ${f.link ? `Die Anzeigen für ${f.shop} findest du noch hier:` : `Willst du die Anzeigen für ${f.shop} noch?`}`, f.link, 'Wenn du sie nicht brauchst, ist das kein Problem.'],
    payment: (f) => [`Super, dass dir die Anzeigen für ${f.shop} gefallen! Der Preis ist ${f.amount}${f.monthly ? ' im Monat' : ''}.`, f.pay, f.link ? 'Sobald die Zahlung da ist, lädst du sie hier herunter:' : 'Sobald die Zahlung da ist, schicke ich dir die fertigen Anzeigen.', f.link],
    unlocked: (f) => [`Danke, die Zahlung ist da! ${f.link ? `Die Anzeigen für ${f.shop} kannst du jetzt hier herunterladen:` : `Ich schicke dir jetzt die fertigen Anzeigen für ${f.shop}.`}`, f.link],
    month: (f) => [`Hallo! Der bezahlte Monat für ${f.shop} geht zu Ende. Machen wir nächsten Monat für ${f.amount} weiter?`, f.pay],
    result: (f) => [`Hallo! Wie liefen die Anzeigen für ${f.shop}? Kam jemand deswegen vorbei?`, `Wenn du willst, mache ich dir jede Woche ein neues Paket, ${f.amount} im Monat.`],
  },
  en: {
    sample: (f) => [f.seller ? `Hi, I'm ${f.seller}.` : 'Hi!', `I made three ads and a Reel for ${f.shop}. Looking is free${f.link ? ':' : '.'}`, f.link, 'Do you like one of them?'],
    weekly: (f) => [`Hi! This week's ads for ${f.shop} are ready.${f.link && ' Download them here:'}`, f.link],
    followUp: (f) => [`Hi! Have you seen the ads for ${f.shop} yet?`, f.link, 'If you want something changed, just tell me.'],
    lastFollowUp: (f) => [`Hi, this is my last message about it. ${f.link ? `The ads for ${f.shop} are still here:` : `Do you still want the ads for ${f.shop}?`}`, f.link, "If you don't need them, no problem at all."],
    payment: (f) => [`Great that you like the ads for ${f.shop}! The price is ${f.amount}${f.monthly ? ' a month' : ''}.`, f.pay, f.link ? 'As soon as the payment is in, you can download them here:' : "As soon as the payment is in, I'll send you the finished ads.", f.link],
    unlocked: (f) => [`Thanks, the payment is in! ${f.link ? `You can now download the ads for ${f.shop} here:` : `I'm sending you the finished ads for ${f.shop} now.`}`, f.link],
    month: (f) => [`Hi! The paid month for ${f.shop} is ending. Shall we go on next month for ${f.amount}?`, f.pay],
    result: (f) => [`Hi! How did the ads for ${f.shop} go? Did anyone come in because of them?`, `If you like, I'll make you a new pack every week for ${f.amount} a month.`],
  },
}

export const messageFor = (kind: MessageKind, lang: UiLang, facts: MessageFacts): string =>
  TEMPLATES[lang][kind](facts).map((line) => line.trim()).filter(Boolean).join('\n\n')

export const whatsAppLink = (digits: string, text: string): string => `https://wa.me/${digits}?text=${encodeURIComponent(text)}`
