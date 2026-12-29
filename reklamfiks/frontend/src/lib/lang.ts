import { useState } from 'react'

/** Languages of the app itself. The ads can be in more (see ads/types.ts). */
export type UiLang = 'sq' | 'de' | 'en'

const KEY = 'reklamfiks-lang'

/**
 * What was chosen before, then what the page suggests, then the phone's language.
 * Albanian first; German phones get German, because half of the shops are in Switzerland.
 */
export function startLang<T extends UiLang>(offered: readonly T[], suggested?: T): T {
  const saved = readSaved()
  if (offered.includes(saved as T)) return saved as T
  if (suggested) return suggested
  const phone = navigator.language.slice(0, 2)
  return offered.includes(phone as T) && phone !== 'en' ? (phone as T) : offered[0]
}

function readSaved(): string | null {
  try {
    return localStorage.getItem(KEY)
  } catch {
    return null // private windows can refuse storage
  }
}

export function useLang<T extends UiLang>(offered: readonly T[], suggested?: T): [T, (lang: T) => void] {
  const [lang, setLang] = useState(() => {
    const start = startLang(offered, suggested)
    document.documentElement.lang = start
    return start
  })
  const choose = (next: T) => {
    try {
      localStorage.setItem(KEY, next)
    } catch { /* fine, it just isn't remembered */ }
    document.documentElement.lang = next
    setLang(next)
  }
  return [lang, choose]
}

export const LANG_NAMES: Record<UiLang, string> = { sq: 'Shqip', de: 'Deutsch', en: 'English' }
