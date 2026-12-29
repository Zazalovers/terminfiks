import { useEffect, useRef, useState, type ReactNode } from 'react'
import { contrast } from '../ads/color'
import type { AdPlan } from '../ads/types'
import { LangSwitch } from '../components/LangSwitch'
import { api, ApiError, useLoad } from '../lib/api'
import { calm } from '../lib/calm'
import { dayMonth } from '../lib/date'
import { useLang, type UiLang } from '../lib/lang'
import { whatsAppLink } from '../lib/messages'
import { money, type Currency } from '../lib/money'
import { canShareFiles, downloadFiles, fetchFiles, shareFiles } from '../lib/save'
import { OWNER, type OwnerCopy } from './owner.copy'
import './owner.css'

const OFFERED = ['sq', 'de', 'en'] as const
const FORMATS = ['feed', 'story', 'square'] as const

type Plan = 'once' | 'weekly'

interface PublicAd {
  headline: string
  caption: string
  hashtags: string[]
}

interface PublicPack {
  shop: string
  status: 'open' | 'interested' | 'unlocked' | 'closed' | 'expired'
  language: string | null
  accent: string | null
  ads: PublicAd[] | null
  plan: AdPlan | null
  files: { variant: 'preview' | 'final'; name: string; size: number }[]
  currency: Currency
  onceCents: number
  weeklyCents: number
  chosenPlan: Plan | null
  expiresAt: string | null
  seller: { name: string; whatsApp: string; paymentInfo: string; paymentLink: string }
}

export default function Owner({ token }: { token: string }) {
  const { data: pack, error, reload } = useLoad<PublicPack>(`/public/packs/${encodeURIComponent(token)}`)
  if (error?.status === 404) return <Shell>{(copy) => <Message {...copy.missing} />}</Shell>
  if (error && !pack) {
    return (
      <Shell>
        {(copy) => <Message title={copy.offline.title}><button type="button" className="button" onClick={() => void reload()}>{copy.offline.retry}</button></Message>}
      </Shell>
    )
  }
  return pack && <Shop pack={pack} base={`/api/public/packs/${encodeURIComponent(token)}`} answerUrl={`/public/packs/${encodeURIComponent(token)}/answer`} reload={reload} />
}

/** The page speaks the language of the ads. Ads in French or Turkish get German or English around them. */
const langOf = (pack: PublicPack): UiLang =>
  OFFERED.find((l) => l === pack.language) ?? (pack.currency === 'CHF' ? 'de' : 'en')

function Shell({ start, children }: { start?: UiLang; children: (copy: OwnerCopy, lang: UiLang) => ReactNode }) {
  const [lang, setLang] = useLang<UiLang>(OFFERED, start)
  return (
    <div className="owner">
      <header className="owner__top">
        <img src="/reklamfiks-logo-light.svg" alt="ReklamFiks" width={150} height={24} />
        <LangSwitch lang={lang} offered={OFFERED} onChange={setLang} />
      </header>
      <main>{children(OWNER[lang], lang)}</main>
    </div>
  )
}

function Message({ title, text, children }: { title: string; text?: string; children?: ReactNode }) {
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => heading.current?.focus(), [])
  return (
    <section className="owner__message">
      <h1 ref={heading} tabIndex={-1}>{title}</h1>
      {text && <p>{text}</p>}
      {children}
    </section>
  )
}

function Shop({ pack, base, answerUrl, reload }: { pack: PublicPack; base: string; answerUrl: string; reload: () => Promise<void> }) {
  const [saidNo, setSaidNo] = useState(false)
  const [choosing, setChoosing] = useState(false)
  const [torn, setTorn] = useState<Plan | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    document.title = pack.shop
  }, [pack.shop])

  const answer = async (choice: Plan | 'no') => {
    setFailed(false)
    if (choice !== 'no') setTorn(choice)
    try {
      // The strip needs a moment to come off. Usually the server needs about as long.
      await Promise.all([api('POST', answerUrl, { answer: choice }), new Promise((done) => setTimeout(done, choice === 'no' || calm() ? 0 : 450))])
      await reload()
      setSaidNo(choice === 'no')
      setChoosing(false)
      window.scrollTo(0, 0)
    } catch (error) {
      // Paid or expired in the meantime: show what is true now.
      if (error instanceof ApiError && (error.status === 409 || error.status === 410)) await reload()
      else setFailed(true)
    } finally {
      setTorn(null)
    }
  }

  const chat = (copy: OwnerCopy, text: string) => pack.seller.whatsApp !== '' && (
    <a className="button button--line" href={whatsAppLink(pack.seller.whatsApp, text)}>{copy.pay.chat}</a>
  )

  return (
    <Shell start={langOf(pack)}>
      {(copy, lang) => {
        if (pack.status === 'expired') return <Message {...copy.expired}>{chat(copy, copy.pay.chatText(pack.shop))}</Message>
        if (saidNo) return <Message {...copy.thanks}><button type="button" className="button button--line" onClick={() => setSaidNo(false)}>{copy.thanks.again}</button></Message>

        const open = pack.status === 'open' || pack.status === 'closed' || choosing
        const Title = open ? 'h1' : 'h2' // while paying, the payment is the main thing on the page
        const ads = <Ads pack={pack} base={base} copy={copy} />
        if (pack.status === 'unlocked') {
          return (
            <>
              <Yours pack={pack} base={base} copy={copy} />
              {ads}
              {pack.plan && <Guide plan={pack.plan} copy={copy} />}
            </>
          )
        }
        return (
          <>
            {!open && <Payment key="pay" pack={pack} copy={copy} chat={chat(copy, copy.pay.chatText(pack.shop))} onOther={() => setChoosing(true)} />}
            <div>
              <section className="owner__intro">
                <Title>{pack.shop},<br />{copy.title}</Title>
                <ReelVideo src={`${base}/files/preview/reel.mp4`} poster={`${base}/files/preview/ad-1-feed.jpg`} copy={copy} />
                <p>{copy.lead}</p>
              </section>
              {ads}
              {open && <div className="owner__want"><a className="button button--wide" href="#prices">{copy.want}</a></div>}
            </div>
            {open && (
              <section className="owner__wall" id="prices">
                <div className="offer">
                  <div className="offer__sheet">
                    <h2>{copy.prices}</h2>
                    <p className="problem" role="alert">{failed && copy.failed}</p>
                  </div>
                  <div className="offer__strips">
                    {(['once', 'weekly'] as const).map((plan) => (
                      <button key={plan} type="button" className="tear offer__strip" data-torn={torn === plan || undefined} disabled={torn !== null} onClick={() => void answer(plan)}>
                        <span className="offer__name">{copy[plan]}</span>
                        <span className="offer__amount">{money(plan === 'once' ? pack.onceCents : pack.weeklyCents, pack.currency)}</span>
                        <span>{plan === 'once' ? copy.onceNote : <>{copy.perMonth}. {copy.weeklyNote}</>}</span>
                      </button>
                    ))}
                  </div>
                </div>
                <div className="owner__no">
                  <button type="button" className="plain" onClick={() => void answer('no')}>{copy.no}</button>
                  {pack.expiresAt && <p>{copy.validUntil(dayMonth(pack.expiresAt, lang))}</p>}
                </div>
              </section>
            )}
          </>
        )
      }}
    </Shell>
  )
}

function Payment({ pack, copy, chat, onOther }: { pack: PublicPack; copy: OwnerCopy; chat: ReactNode; onOther: () => void }) {
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => heading.current?.focus(), [])
  const weekly = pack.chosenPlan === 'weekly'
  const { paymentInfo, paymentLink } = pack.seller
  return (
    <section className="owner__wall">
      <div className="offer__sheet offer__sheet--pay">
        <h1 ref={heading} tabIndex={-1}>{copy.pay.title}</h1>
        <p>
          {weekly ? copy.weekly : copy.once}
          <span className="offer__amount">{money(weekly ? pack.weeklyCents : pack.onceCents, pack.currency)}{weekly && <small> {copy.perMonth}</small>}</span>
        </p>
        {paymentInfo && (
          <ul className="offer__how">
            {paymentInfo.split('\n').filter((line) => line.trim()).map((line, i) => <PaymentLine key={i} line={line} copy={copy} />)}
          </ul>
        )}
        {!paymentInfo && !paymentLink && <p>{copy.pay.soon}</p>}
        {paymentLink && <a className="button button--wide" href={paymentLink}>{copy.pay.now}</a>}
        <p>{copy.pay.after}</p>
        {chat}
        <button type="button" className="plain" onClick={onOther}>{copy.pay.other}</button>
      </div>
    </section>
  )
}

/** "IBAN: CH12 3456 …": nobody types that by hand, so the number can be copied. */
function PaymentLine({ line, copy }: { line: string; copy: OwnerCopy }) {
  const number = line.slice(line.indexOf(':') + 1).trim()
  return (
    <li>
      <span>{line}</span>
      {number.replace(/\D/g, '').length >= 8 && <CopyText text={number} label={copy.pay.copy} done={copy.yours.copied} className="plain" />}
    </li>
  )
}

function ReelVideo({ src, poster, copy }: { src: string; poster: string; copy: OwnerCopy }) {
  const video = useRef<HTMLVideoElement>(null)
  const [playing, setPlaying] = useState(false)
  const toggle = () => (video.current?.paused ? void video.current.play().catch(() => {}) : video.current?.pause())
  return (
    <button type="button" className="reel" aria-label={playing ? copy.reelPause : copy.reelPlay} onClick={toggle}>
      <video ref={video} src={src} poster={poster} muted loop playsInline autoPlay={!calm()} preload="metadata" onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} />
      {!playing && (
        <svg className="reel__play" viewBox="0 0 64 64" aria-hidden="true">
          <path d="M22 14v36l30-18z" />
        </svg>
      )}
    </button>
  )
}

/** The ads the way people will meet them: between other posts, with the text under them. */
function Ads({ pack, base, copy }: { pack: PublicPack; base: string; copy: OwnerCopy }) {
  const paid = pack.status === 'unlocked'
  const accent = pack.accent ?? '#14161c'
  const has = (name: string) => pack.files.some((f) => f.name === name)
  const url = (name: string) => `${base}/files/${paid ? 'final' : 'preview'}/${name}`
  return (
    <section className="owner__ads">
      {(pack.ads ?? []).map((ad, i) => has(`ad-${i + 1}-feed.jpg`) && (
        <article key={i} className="post">
          <header>
            <span className="post__face" style={{ background: accent, color: contrast(accent, '#ffffff') >= 3 ? '#ffffff' : '#14161c' }} aria-hidden="true">
              {pack.shop.match(/[\p{L}\p{N}]/u)?.[0].toUpperCase()}
            </span>
            <strong>{pack.shop}</strong>
            <span>{copy.adLabel}</span>
          </header>
          <img src={url(`ad-${i + 1}-feed.jpg`)} alt={ad.headline} width={1080} height={1350} loading={i ? 'lazy' : 'eager'} />
          <p className="post__text">{[ad.caption, ad.hashtags.join(' ')].filter(Boolean).join('\n\n')}</p>
          {paid && (
            <div className="post__save">
              <CopyText text={[ad.caption, ad.hashtags.join(' ')].filter(Boolean).join('\n\n')} label={copy.yours.copy} done={copy.yours.copied} className="button button--line button--wide" />
              <p id={`save-${i}`}>{copy.yours.saveAs}</p>
              <div role="group" aria-labelledby={`save-${i}`}>
                {FORMATS.map((format) => `ad-${i + 1}-${format}.jpg`).filter(has).map((name) => (
                  <SaveButton key={name} files={[{ url: url(name), name }]} copy={copy} className="button button--line">
                    {copy.yours.formats[FORMATS.find((f) => name.includes(f))!]}
                  </SaveButton>
                ))}
              </div>
            </div>
          )}
        </article>
      ))}
    </section>
  )
}

function CopyText({ text, label, done, className }: { text: string; label: string; done: string; className: string }) {
  const [copied, setCopied] = useState(false)
  useEffect(() => {
    if (!copied) return
    const timer = setTimeout(() => setCopied(false), 2500)
    return () => clearTimeout(timer)
  }, [copied])
  return (
    <button type="button" className={className} aria-live="polite" onClick={() => void navigator.clipboard.writeText(text).then(() => setCopied(true))}>
      {copied ? done : label}
    </button>
  )
}

function SaveButton({ files, copy, className = 'button', children }: { files: { url: string; name: string }[]; copy: OwnerCopy; className?: string; children: ReactNode }) {
  const [state, setState] = useState<'idle' | 'loading' | 'failed' | File[]>('idle')
  const save = async () => {
    if (!canShareFiles()) return downloadFiles(files.map((f) => ({ ...f, url: `${f.url}?download=true` })))
    try {
      let ready = Array.isArray(state) ? state : null
      if (!ready) {
        setState('loading')
        ready = await fetchFiles(files)
      }
      setState((await shareFiles(ready)) === 'done' ? 'idle' : ready)
    } catch {
      setState('failed')
    }
  }
  return (
    <button type="button" className={className} disabled={state === 'loading'} aria-live="polite" onClick={() => void save()}>
      {state === 'loading' ? copy.yours.loading : state === 'failed' ? copy.offline.retry : Array.isArray(state) ? copy.yours.ready : children}
    </button>
  )
}

function Yours({ pack, base, copy }: { pack: PublicPack; base: string; copy: OwnerCopy }) {
  const file = (name: string) => ({ name, url: `${base}/files/final/${name}` })
  const images = pack.files.filter((f) => f.name.endsWith('.jpg')).map((f) => file(f.name)).sort((a, b) => a.name.localeCompare(b.name))
  return (
    <section className="owner__intro">
      <h1>{copy.yours.title}</h1>
      <ReelVideo src={file('reel.mp4').url} poster={file('ad-1-story.jpg').url} copy={copy} />
      <div className="owner__save">
        <p>{copy.yours.lead}</p>
        <SaveButton files={images} copy={copy}>{copy.yours.allImages}</SaveButton>
        <SaveButton files={[file('reel.mp4')]} copy={copy} className="button button--ink">{copy.yours.reel}</SaveButton>
      </div>
    </section>
  )
}

function Guide({ plan, copy }: { plan: AdPlan; copy: OwnerCopy }) {
  return (
    <section className="owner__guide">
      <h2>{copy.yours.guide}</h2>
      <ol className="steps">
        {copy.yours.steps(plan).map((step) => <li key={step}>{step}</li>)}
      </ol>
      {plan.tip && <p className="owner__tip">{plan.tip}</p>}
    </section>
  )
}
