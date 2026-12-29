import { LANG_NAMES, type UiLang } from '../lib/lang'

export function LangSwitch<T extends UiLang>({ lang, offered, onChange }: { lang: T; offered: readonly T[]; onChange: (lang: T) => void }) {
  return (
    <div className="langs">
      {offered.map((l) => (
        <button key={l} type="button" lang={l} aria-pressed={l === lang} onClick={() => onChange(l)}>
          {LANG_NAMES[l]}
        </button>
      ))}
    </div>
  )
}
