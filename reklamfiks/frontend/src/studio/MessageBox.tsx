import { useId, useState } from 'react'
import type { Lang } from '../ads/types'
import { CopyText } from '../components/CopyText'
import { LangSwitch } from '../components/LangSwitch'
import { SaveButton } from '../components/SaveButton'
import { linkFor } from '../lib/host'
import { instagramChat } from '../lib/instagram'
import type { UiLang } from '../lib/lang'
import { messageFor, whatsAppLink, type MessageKind } from '../lib/messages'
import { money, type Currency } from '../lib/money'
import { useStudio } from './context'
import { filesToSave } from './files'
import type { Contact } from './types'

const LANGS = ['sq', 'de', 'en'] as const

/** Shops with French or Turkish ads get a German message in Switzerland and an English one elsewhere. */
const langFor = (ads: Lang, currency: Currency): UiLang => LANGS.find((l) => l === ads) ?? (currency === 'CHF' ? 'de' : 'en')

interface Props {
  kind: MessageKind
  to: Contact
  adLang: Lang
  /** The pack the message is about. */
  pack?: { id: number; token: string }
  /** What the shop pays, if the message says so. */
  cents?: number
  currency: Currency
  monthly?: boolean
  /** Called once, as soon as the seller opens or copies the message. */
  onUsed?: () => Promise<unknown>
}

/** One message for one shop. The seller reads it, changes it and sends it with their own phone (rule A5). */
export function MessageBox({ kind, to, adLang, pack, cents = 0, currency, monthly = false, onUsed }: Props) {
  const { copy, settings } = useStudio()
  const t = copy.message
  const id = useId()
  const [lang, setLang] = useState(() => langFor(adLang, currency))
  const [typed, setTyped] = useState<string | null>(null)
  const [used, setUsed] = useState<'no' | 'yes' | 'failed'>('no')

  const link = pack ? linkFor(pack.token) : ''
  const text = typed ?? messageFor(kind, lang, {
    shop: to.name, seller: settings.sellerName, link, amount: money(cents, currency), monthly,
    pay: [settings.paymentInfo, settings.paymentLink].filter(Boolean).join('\n'),
  })
  const files = pack && (kind === 'unlocked' || kind === 'weekly' ? 'final' : kind === 'payment' || kind === 'month' || kind === 'result' ? null : 'preview')

  const markUsed = () => {
    if (used === 'yes' || !onUsed) return
    setUsed('yes')
    onUsed().catch(() => setUsed('failed'))
  }
  const openInstagram = async () => {
    await navigator.clipboard.writeText(text).catch(() => {})
    markUsed()
    const url = instagramChat(to.instagram)
    // Some browsers don't open a new tab after a wait. Then this one goes there.
    if (!window.open(url, '_blank')) location.href = url
  }

  return (
    <div className="message">
      <div className="message__head">
        <label htmlFor={id}>{t.text}</label>
        <LangSwitch label={t.lang} lang={lang} offered={LANGS} onChange={(next) => { setLang(next); setTyped(null) }} />
      </div>
      <textarea id={id} className="message__text" value={text} onChange={(e) => setTyped(e.target.value)} />
      {pack && !link && files && <p className="warning">{t.onlyHere}</p>}
      <div className="message__ways">
        {to.whatsApp
          ? <a className="button" href={whatsAppLink(to.whatsApp, text)} target="_blank" rel="noreferrer" onClick={markUsed}>{t.whatsApp}</a>
          : !to.instagram && <p className="hint">{t.noWhatsApp}</p>}
        {to.instagram && <button type="button" className={to.whatsApp ? 'button button--line' : 'button'} onClick={() => void openInstagram()}>{t.instagram}</button>}
        <CopyText text={text} label={copy.copy} done={copy.copied} className="button button--line" onCopy={markUsed} />
        {pack && files && (
          <SaveButton files={filesToSave(pack.id, to.name, files)} labels={{ loading: copy.loading, ready: copy.tapAgain, retry: copy.retry }} className="button button--line">
            {files === 'final' ? t.saveFinal : t.saveSample}
          </SaveButton>
        )}
      </div>
      <p role="status" className={used === 'failed' ? 'problem' : 'hint'}>{used === 'yes' ? t.noted : used === 'failed' ? copy.failed : ''}</p>
    </div>
  )
}
