import { useEffect, useMemo, useRef, useState, type CSSProperties, type FormEvent, type ReactNode, type RefObject } from 'react'
import { writePack } from '../ads/copybank'
import { CATEGORIES, EMPTY_BRIEF, type Brief, type Category, type DesignId } from '../ads/types'
import { AdCanvas, ReelCanvas } from '../components/AdCanvas'
import { LangSwitch } from '../components/LangSwitch'
import { api, ApiError, useLoad } from '../lib/api'
import { handleOf } from '../lib/instagram'
import { COLOURS, KINDS } from '../lib/kinds'
import { useLang, type UiLang } from '../lib/lang'
import { inCurrency, money, tidyPrice, type Currency } from '../lib/money'
import { currencyOf, DIAL_CODES, dialCodeFor, dialCodeIn, digitsOf } from '../lib/phone'
import { whatsAppLink } from '../lib/messages'
import { LANDING, type LandingCopy } from './landing.copy'
import './landing.css'

const OFFERED = ['sq', 'de', 'en'] as const

const CALM: Category[] = ['beauty', 'restaurant', 'cafe', 'shop']

/** With only a name and a town, these three designs say nothing that could be wrong. */
const demoDesigns = (brief: Brief): DesignId[] => ['poster', brief.price ? 'pricetag' : CALM.includes(brief.category) ? 'arch' : 'neon', 'chat']

interface Site {
  sellerName: string
  whatsApp: string
  imprint: string
  prices: Record<Currency, { onceCents: number; weeklyCents: number }>
}

export default function Landing() {
  const [lang, setLang] = useLang<UiLang>(OFFERED)
  const copy = LANDING[lang]
  const site = useLoad<Site>('/public/site').data

  const [name, setName] = useState('')
  const [city, setCity] = useState('')
  const [category, setCategory] = useState<Category>('barber')
  const [colour, setColour] = useState<string | null>(null)
  const [offer, setOffer] = useState('')
  const [price, setPrice] = useState('')
  const [dial, setDial] = useState<string | null>(null)
  const nameInput = useRef<HTMLInputElement>(null)

  // Until somebody chooses a country, the language says where the shop probably is.
  const countryFor = (language: UiLang) => dial ?? dialCodeFor(language === 'de' ? 'CHF' : 'EUR')
  const dialCode = countryFor(lang)
  /** The price goes along to the money of the other country. */
  const moveTo = (code: string) => setPrice(inCurrency(price, currencyOf(dialCode), currencyOf(code)))

  const brief = useMemo<Brief>(() => ({
    ...EMPTY_BRIEF, category, language: lang, accent: colour ?? COLOURS[category], offer: offer.trim(), price: price.trim(),
    // Until somebody types, a made-up shop shows how it looks.
    name: name.trim() || copy.nameExample, city: city.trim() || (name.trim() ? '' : copy.cityExample),
  }), [name, city, category, colour, offer, price, lang, copy])
  const pack = useMemo(() => writePack(brief, false, demoDesigns(brief)), [brief])

  const ads = (
    <ul className="ads" aria-label={copy.adsLabel}>
      {pack.ads.map((ad, i) => (
        <li key={i}>
          <AdCanvas ad={ad} brief={brief} play={`${category}-${ad.design}`} delay={i * 0.18} />
        </li>
      ))}
    </ul>
  )

  const toTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' })
    nameInput.current?.focus({ preventScroll: true })
  }

  return (
    <div className="landing">
      <header className="landing__top">
        <img src="/reklamfiks-logo-light.svg" alt="ReklamFiks" width={168} height={32} />
        <LangSwitch lang={lang} offered={OFFERED} onChange={(next) => { moveTo(countryFor(next)); setLang(next) }} />
      </header>

      <main>
        <section className="wall">
          <Notice
            copy={copy} lang={lang} brief={brief} name={name} nameInput={nameInput} ads={ads}
            city={city} offer={offer} price={price} dialCode={dialCode}
            onName={setName} onCity={setCity} onCategory={setCategory} onColour={setColour} onOffer={setOffer} onPrice={setPrice}
            onCountry={(code) => { moveTo(code); setDial(code) }}
          />
          <div className="wall__ads">{ads}</div>
        </section>

        <section className="landing__pack">
          <ReelCanvas ads={pack.ads} brief={brief} playLabel={copy.reelPlay} pauseLabel={copy.reelPause} />
          <div>
            <h2>{copy.pack.title}</h2>
            <p className="landing__lead">{copy.pack.text}</p>
            <ul className="landing__points">
              {copy.pack.points.map((point) => <li key={point}>{point}</li>)}
            </ul>
          </div>
        </section>

        <section className="landing__steps">
          <h2>{copy.steps.title}</h2>
          <ol className="steps">
            {copy.steps.list.map((step) => <li key={step}>{step}</li>)}
          </ol>
        </section>

        {site && <Prices copy={copy} site={site} start={lang === 'de' ? 'CHF' : 'EUR'} key={lang} />}

        <section className="landing__questions">
          <h2>{copy.questions.title}</h2>
          <dl>
            {copy.questions.list.map(([question, answer]) => (
              <div key={question}>
                <dt>{question}</dt>
                <dd>{answer}</dd>
              </div>
            ))}
          </dl>
          <button type="button" className="button" onClick={toTop}>{copy.again}</button>
        </section>
      </main>

      <footer className="landing__foot">
        <img src="/reklamfiks-logo-dark.svg" alt="ReklamFiks" width={150} height={28} />
        {site?.whatsApp && <a href={whatsAppLink(site.whatsApp, '')}>{copy.contact}</a>}
        {(site?.sellerName || site?.imprint) && <p>{[site.sellerName, site.imprint].filter(Boolean).join('\n')}</p>}
      </footer>
    </div>
  )
}

function Prices({ copy, site, start }: { copy: LandingCopy; site: Site; start: Currency }) {
  const [currency, setCurrency] = useState<Currency>(start)
  const { onceCents, weeklyCents } = site.prices[currency]
  return (
    <section className="landing__prices">
      <div className="landing__prices-head">
        <h2>{copy.prices.title}</h2>
        <div className="langs">
          {(['CHF', 'EUR'] as const).map((c) => (
            <button key={c} type="button" aria-pressed={c === currency} onClick={() => setCurrency(c)}>{c}</button>
          ))}
        </div>
      </div>
      <dl>
        <div>
          <dt>{copy.prices.once}</dt>
          <dd className="landing__amount">{money(onceCents, currency)}</dd>
          <dd>{copy.prices.onceText}</dd>
        </div>
        <div>
          <dt>{copy.prices.weekly}</dt>
          <dd className="landing__amount">{money(weeklyCents, currency)} <span>{copy.prices.perMonth}</span></dd>
          <dd>{copy.prices.weeklyText}</dd>
        </div>
      </dl>
      <p>{copy.prices.budget}</p>
    </section>
  )
}

interface NoticeProps {
  copy: LandingCopy
  lang: UiLang
  brief: Brief
  name: string
  city: string
  offer: string
  price: string
  dialCode: string
  nameInput: RefObject<HTMLInputElement | null>
  ads: ReactNode
  onName: (value: string) => void
  onCity: (value: string) => void
  onCategory: (value: Category) => void
  onColour: (value: string) => void
  onOffer: (value: string) => void
  onPrice: (value: string) => void
  onCountry: (dialCode: string) => void
}

/** The form is a paper notice with tear-off strips, like the logo. The strips choose the kind of shop. */
function Notice({ copy, lang, brief, name, city, offer, price, dialCode, nameInput, ads, ...on }: NoticeProps) {
  const [step, setStep] = useState<'shop' | 'contact' | 'done'>('shop')
  const [problem, setProblem] = useState('')
  const [sending, setSending] = useState(false)
  const [number, setNumber] = useState('')
  const [instagram, setInstagram] = useState('')
  const [website, setWebsite] = useState('')
  const title = useRef<HTMLHeadingElement>(null)

  const currency = currencyOf(dialCode)

  // After a step the old button is gone. Send the focus to the new title, so nobody gets lost.
  const first = useRef(true)
  useEffect(() => {
    if (first.current) first.current = false
    else title.current?.focus()
  }, [step])

  /** A message about a mistake goes away as soon as somebody types on. */
  const typed = (set: (value: string) => void) => (event: { target: { value: string } }) => {
    setProblem('')
    set(event.target.value)
  }

  const typeNumber = typed((value) => {
    setNumber(value)
    const code = dialCodeIn(value)
    if (code) on.onCountry(code)
  })

  const next = (event: FormEvent) => {
    event.preventDefault()
    if (!name.trim()) {
      setProblem(copy.nameMissing)
      nameInput.current?.focus()
      return
    }
    setProblem('')
    setStep('contact')
  }

  const send = async (event: FormEvent) => {
    event.preventDefault()
    const whatsApp = digitsOf(number, dialCode)
    const handle = handleOf(instagram)
    if (number.trim() && !whatsApp) return setProblem(copy.numberWrong)
    if (!whatsApp && !handle) return setProblem(copy.contactMissing)
    setProblem('')
    setSending(true)
    try {
      await api('POST', '/public/leads', {
        name: name.trim(), city: city.trim(), category: brief.category, whatsApp, instagram: handle,
        currency, website, brief: { ...brief, city: city.trim(), price: tidyPrice(price, currency), phone: number.trim(), instagram: handle },
      })
      setStep('done')
    } catch (error) {
      setProblem(error instanceof ApiError && error.status === 429 ? copy.busy : copy.failed)
    } finally {
      setSending(false)
    }
  }

  return (
    <div className="notice">
      <div className="notice__sheet">
        <h1 ref={title} tabIndex={-1} className={step === 'contact' ? 'notice__second' : undefined}>
          {{ shop: copy.title, contact: copy.where, done: copy.done }[step]}
        </h1>
        {/* On a phone the keyboard covers half the screen, so the ads sit right above the fields. */}
        <div className="notice__ads">{ads}</div>

        {step === 'shop' && (
          <form onSubmit={next} noValidate>
            <label className="field">
              <span>{copy.name}</span>
              <input ref={nameInput} value={name} onChange={typed(on.onName)} placeholder={copy.nameExample} maxLength={40} autoComplete="organization" aria-invalid={problem !== ''} aria-describedby="notice-problem" />
            </label>
            <div className="notice__row">
              <label className="field">
                <span>{copy.city}</span>
                <input value={city} onChange={(e) => on.onCity(e.target.value)} placeholder={copy.cityExample} maxLength={40} autoComplete="address-level2" />
              </label>
              <label className="field field--colour">
                <span>{copy.colour}</span>
                <input type="color" value={brief.accent} onChange={(e) => on.onColour(e.target.value)} />
              </label>
            </div>
            <p id="notice-problem" className="problem" role="alert">{problem}</p>
            <button className="button button--wide">{copy.start}</button>
            <p className="notice__note">{copy.startNote}</p>
          </form>
        )}

        {step === 'contact' && (
          <form onSubmit={send} noValidate>
            <div className="field">
              <label htmlFor="notice-number">{copy.whatsApp}</label>
              <div className="notice__number">
                <select aria-label={copy.country} value={dialCode} onChange={(e) => on.onCountry(e.target.value)}>
                  {DIAL_CODES.map((d) => <option key={d.code} value={d.code}>+{d.code}</option>)}
                </select>
                <input id="notice-number" type="tel" value={number} onChange={typeNumber} placeholder={copy.numberExample[currency]} maxLength={24} autoComplete="tel" aria-describedby="notice-problem notice-privacy" />
              </div>
            </div>
            <label className="field">
              <span>{copy.instagram}</span>
              <input value={instagram} onChange={typed(setInstagram)} placeholder="@" maxLength={80} autoCapitalize="none" autoCorrect="off" spellCheck={false} />
            </label>
            <div className="notice__row notice__row--offer">
              <label className="field">
                <span>{copy.offer}</span>
                <input value={offer} onChange={(e) => on.onOffer(e.target.value)} placeholder={copy.offerExample} maxLength={42} />
              </label>
              <label className="field">
                <span>{copy.price}</span>
                <input value={price} onChange={(e) => on.onPrice(e.target.value)} onBlur={() => on.onPrice(tidyPrice(price, currency))} placeholder={currency === 'CHF' ? 'CHF 45' : '€7'} maxLength={14} inputMode="decimal" />
              </label>
            </div>
            {/* People don't see this field. Programs that fill in every field give themselves away. */}
            <label className="notice__trap" aria-hidden="true">
              Website
              <input tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} />
            </label>
            <p id="notice-problem" className="problem" role="alert">{problem}</p>
            <button className="button button--wide" disabled={sending}>{sending ? copy.sending : copy.send}</button>
            <p id="notice-privacy" className="notice__note">{copy.privacy}</p>
            <button type="button" className="plain" onClick={() => { setProblem(''); setStep('shop') }}>{copy.back}</button>
          </form>
        )}

        {step === 'done' && (
          <p className="notice__done">{copy.doneText(name.trim(), number.trim() ? 'WhatsApp' : 'Instagram')}</p>
        )}
      </div>

      {step !== 'done' && <fieldset className="strips">
        <legend>{copy.kind}</legend>
        <div className="strips__row">
          {CATEGORIES.map((c, i) => (
            <label key={c} className="tear strip" style={{ '--turn': `${(i % 2 ? -1 : 1) * (2 + (i % 3))}deg` } as CSSProperties}>
              <input type="radio" name="category" value={c} checked={c === brief.category} onChange={() => on.onCategory(c)} />
              <span>{KINDS[lang][c]}</span>
            </label>
          ))}
        </div>
      </fieldset>}
    </div>
  )
}
