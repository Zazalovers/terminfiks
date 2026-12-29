import { LANG_NAMES, type UiLang } from '../lib/lang'

interface Props<T> {
  lang: T
  offered: readonly T[]
  onChange: (lang: T) => void
  /** Says what the language is for, when it isn't the page itself. */
  label?: string
}

export function LangSwitch<T extends UiLang>({ lang, offered, onChange, label }: Props<T>) {
  return (
    <div className="langs" role="group" aria-label={label}>
      {offered.map((l) => (
        <button key={l} type="button" lang={l} aria-pressed={l === lang} onClick={() => onChange(l)}>
          {LANG_NAMES[l]}
        </button>
      ))}
    </div>
  )
}
