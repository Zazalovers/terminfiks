import type { UiLang } from './lang'

// Many browsers don't know Albanian month names and quietly show English ones.
const MONTHS_SQ = ['janar', 'shkurt', 'mars', 'prill', 'maj', 'qershor', 'korrik', 'gusht', 'shtator', 'tetor', 'nëntor', 'dhjetor']

/** "Januar", "janar", "January" */
export function monthName(date: Date, lang: UiLang): string {
  return lang === 'sq' ? MONTHS_SQ[date.getMonth()] : new Intl.DateTimeFormat(lang, { month: 'long' }).format(date)
}

/** "28. Januar", "28 janar", "28 January" */
export function dayMonth(iso: string, lang: UiLang): string {
  const date = new Date(iso)
  if (lang === 'sq') return `${date.getDate()} ${MONTHS_SQ[date.getMonth()]}`
  return new Intl.DateTimeFormat(lang === 'en' ? 'en-GB' : lang, { day: 'numeric', month: 'long' }).format(date)
}
