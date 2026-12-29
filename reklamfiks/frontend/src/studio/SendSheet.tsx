import { useEffect, useState } from 'react'
import { NoVideoError } from '../ads/export'
import type { Photo } from '../ads/draw'
import type { AdPack } from '../ads/types'
import { Dialog } from '../components/Dialog'
import { Link } from '../components/Link'
import { api } from '../lib/api'
import type { MessageKind } from '../lib/messages'
import { centsOf, money } from '../lib/money'
import { useStudio } from './context'
import { issuesOf } from './edit'
import { makeFiles } from './files'
import { MessageBox } from './MessageBox'
import { PaidDialog } from './PaidDialog'
import type { PackData } from './types'

export interface Prices {
  onceCents: number
  weeklyCents: number
}

interface Props {
  data: PackData
  pack: AdPack
  photo: Photo | null
  /** The files on the server show exactly this pack. */
  upToDate: boolean
  prices: Prices
  onPrices: (prices: Prices) => void
  /** Remembers that the files now fit the design. False when that could not be saved. */
  onMade: () => Promise<boolean>
  reload: () => Promise<void>
  onClose: () => void
}

const kindOf = (data: PackData): MessageKind =>
  data.paidAt ? (data.chosenPlan === 'weekly' ? 'weekly' : 'unlocked') : data.monthly ? 'weekly' : 'sample'

/** From the finished design to the message in WhatsApp: check the facts, make the files, send the link. */
export function SendSheet({ data, pack, photo, upToDate, prices, onPrices, onMade, reload, onClose }: Props) {
  const { copy } = useStudio()
  const t = copy.finish
  const [doubts] = useState(() => [...new Set(pack.ads.flatMap((ad, i) => issuesOf(ad, i, pack.brief).map((issue) => copy.pack[issue.kind](issue.text))))])
  const [step, setStep] = useState<'check' | 'making' | 'failed' | 'updated' | 'ready'>(upToDate ? 'ready' : doubts.length > 0 ? 'check' : 'making')
  const [progress, setProgress] = useState(0)
  const [noVideo, setNoVideo] = useState(false)
  const [plays, setPlays] = useState(true)
  const [paying, setPaying] = useState(false)
  const [justSent, setJustSent] = useState(false)
  // Nothing can be edited while this sheet is open, so the work stays the same.
  const [work] = useState({ packId: data.id, wasSent: data.sentAt !== null, pack, photo, onMade })

  useEffect(() => {
    if (step !== 'making') return
    const stop = new AbortController()
    const make = async () => {
      setProgress(0)
      const { playsOnInstagram } = await makeFiles(work.packId, work.pack, work.photo, setProgress, stop.signal)
      if (!(await work.onMade())) throw new Error('The files are there, but the design could not be saved.')
      setPlays(playsOnInstagram)
      setStep(work.wasSent ? 'updated' : 'ready')
    }
    make().catch((error: unknown) => {
      if (stop.signal.aborted) return
      console.error(error)
      setNoVideo(error instanceof NoVideoError)
      setStep('failed')
    })
    return () => stop.abort()
  }, [step, work])

  const sent = async () => {
    await api('POST', `/studio/packs/${data.id}/sent`)
    setJustSent(true)
    await reload()
  }
  const contact = { name: data.clientName, whatsApp: data.whatsApp, instagram: data.instagram }
  const close = <button type="button" className="button button--line" onClick={onClose}>{copy.close}</button>

  if (step === 'check') {
    return (
      <Dialog title={t.checkTitle} onClose={onClose}>
        <ul className="doubts">{doubts.map((doubt) => <li key={doubt}>{doubt}</li>)}</ul>
        <button type="button" className="button" onClick={onClose}>{t.checkBack}</button>
        <button type="button" className="button button--line" onClick={() => setStep('making')}>{t.checkGo}</button>
      </Dialog>
    )
  }
  if (step === 'making') {
    return (
      <Dialog title={t.makingTitle} onClose={onClose}>
        <progress value={progress} aria-label={t.makingTitle} />
        <p>{t.makingText}</p>
        <button type="button" className="button button--line" onClick={onClose}>{copy.cancel}</button>
      </Dialog>
    )
  }
  if (step === 'failed') {
    return (
      <Dialog title={t.failedTitle} onClose={onClose}>
        <p>{noVideo ? t.noVideo : t.failedText}</p>
        {!noVideo && <button type="button" className="button" onClick={() => setStep('making')}>{copy.retry}</button>}
        {close}
      </Dialog>
    )
  }

  const kind = kindOf(data)
  const forSale = kind === 'sample' && !data.sentAt
  return (
    <Dialog title={step === 'updated' ? t.updatedTitle : justSent ? t.sentTitle : t.readyTitle(data.clientName)} onClose={onClose}>
      {!plays && <p className="warning">{t.notForInstagram}</p>}
      {step === 'updated' && <p>{t.updatedText}</p>}
      {data.needsPayment ? (
        <>
          <p>{t.needsPayment}</p>
          <button type="button" className="button" onClick={() => setPaying(true)}>{copy.shop.addPayment}</button>
        </>
      ) : (
        <>
          {forSale && <PriceFields currency={data.currency} prices={prices} onChange={onPrices} />}
          {kind === 'sample' ? (forSale && <p>{copy.pack.unpaidSample}</p>) : <p>{t.unlocked}</p>}
          <MessageBox kind={kind} to={contact} adLang={pack.brief.language} pack={data} currency={data.currency} onUsed={data.sentAt ? undefined : sent} />
          {forSale && <p className="hint">{copy.message.onlyKnown}</p>}
          {justSent && kind === 'sample' && <p>{t.sentText}</p>}
        </>
      )}
      {justSent ? <Link to={`/studio/clients/${data.clientId}`} className="button button--ink">{t.toShop}</Link> : close}
      {paying && (
        <PaidDialog
          clientId={data.clientId} currency={data.currency} pack={{ ...data, ...prices }} monthlyCents={0}
          onPaid={async () => { await reload(); setPaying(false) }} onClose={() => setPaying(false)}
        />
      )}
    </Dialog>
  )
}

function PriceFields({ currency, prices, onChange }: { currency: PackData['currency']; prices: Prices; onChange: (prices: Prices) => void }) {
  const { copy } = useStudio()
  const t = copy.finish
  const [typed, setTyped] = useState({ onceCents: money(prices.onceCents, currency), weeklyCents: money(prices.weeklyCents, currency) })
  const field = (key: keyof Prices, label: string) => (
    <label className="field">
      <span>{label}</span>
      <input
        value={typed[key]} inputMode="decimal" maxLength={14} aria-invalid={!centsOf(typed[key])}
        onChange={(e) => {
          setTyped({ ...typed, [key]: e.target.value })
          const cents = centsOf(e.target.value)
          if (cents) onChange({ ...prices, [key]: cents })
        }}
        onBlur={() => setTyped((now) => ({ ...now, [key]: money(prices[key], currency) }))}
      />
    </label>
  )
  return (
    <fieldset className="price-fields">
      <legend>{t.price}</legend>
      <div>
        {field('onceCents', t.once)}
        {field('weeklyCents', t.weekly)}
      </div>
    </fieldset>
  )
}
