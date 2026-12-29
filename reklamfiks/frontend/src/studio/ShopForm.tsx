import { useMemo, useRef, useState, type FormEvent, type InputHTMLAttributes, type ReactNode } from 'react'
import { writePack } from '../ads/copybank'
import { CATEGORIES, EMPTY_BRIEF, LANGS, OFFLINE_LANGS, type Brief, type Category, type Lang, type PriceLine } from '../ads/types'
import { AdCanvas } from '../components/AdCanvas'
import { api, ApiError, useLoad } from '../lib/api'
import { toBrief, toPack } from '../lib/brief'
import { handleOf } from '../lib/instagram'
import { COLOURS, KINDS } from '../lib/kinds'
import { inCurrency, tidyPrice, type Currency } from '../lib/money'
import { currencyOf, DIAL_CODES, dialCodeFor, digitsOf, showNumber } from '../lib/phone'
import { PHOTO_TYPES, shrinkPhoto } from '../lib/photo'
import { navigate } from '../lib/router'
import { useStudio } from './context'
import { changeBrief, fillGaps, foundAnything } from './edit'
import { Field } from './Field'
import { PhoneField } from './PhoneField'
import { Trouble } from './Trouble'
import type { Client, PackData, PackRow } from './types'

/** What the form hands over. The same names as ClientInput on the server. */
interface ShopInput {
  name: string
  city: string
  category: Category
  whatsApp: string
  instagram: string
  currency: Currency
  note: string
  brief: Brief
}

export function NewShop() {
  const { copy, lang, settings } = useStudio()
  const save = async (input: ShopInput) => {
    const client = await api<Client>('POST', '/studio/clients', input)
    const pack = await api<PackRow>('POST', `/studio/clients/${client.id}/packs`)
    // Going back from the ads must not land in an empty form, or the same shop is added twice.
    navigate(`/studio/packs/${pack.id}`, { replace: true })
  }
  const start = { brief: { ...EMPTY_BRIEF, language: lang, accent: COLOURS.barber }, whatsApp: '', currency: settings.currency, note: '' }
  return <ShopForm title={copy.form.newTitle} start={start} isNew submit={copy.form.make} onSave={save} />
}

/** Opened from the shop's page or from a pack. From a pack, the corrected details go into its ads too. */
export function EditShop({ clientId, packId }: { clientId?: number; packId?: number }) {
  const { copy } = useStudio()
  const pack = useLoad<PackData>(packId ? `/studio/packs/${packId}` : null)
  const id = clientId ?? pack.data?.clientId
  const client = useLoad<Client>(id ? `/studio/clients/${id}` : null)

  const error = pack.error ?? client.error
  if (!client.data) return error && <Trouble copy={copy} error={error} onRetry={() => void Promise.all([pack.reload(), client.reload()])} />

  const save = async (input: ShopInput) => {
    await api('PUT', `/studio/clients/${id}`, input)
    const design = toPack(pack.data?.design)
    if (packId && design) await api('PUT', `/studio/packs/${packId}`, { design: changeBrief(design, input.brief) })
    navigate(packId ? `/studio/packs/${packId}` : `/studio/clients/${id}`, { replace: true })
  }
  const { whatsApp, currency, note } = client.data
  return <ShopForm title={copy.form.editTitle} start={{ brief: toBrief(client.data.brief), whatsApp, currency, note }} submit={copy.save} onSave={save} />
}

interface FormProps {
  title: string
  start: { brief: Brief; whatsApp: string; currency: Currency; note: string }
  isNew?: boolean
  submit: string
  onSave: (input: ShopInput) => Promise<void>
}

function ShopForm({ title, start, isNew = false, submit, onSave }: FormProps) {
  const { copy, lang, ai } = useStudio()
  const t = copy.form
  const [brief, setBrief] = useState(start.brief)
  const [currency, setCurrency] = useState(start.currency)
  const [note, setNote] = useState(start.note)
  const [dial, setDial] = useState<string>(() => DIAL_CODES.find((d) => start.whatsApp.startsWith(d.code))?.code ?? dialCodeFor(start.currency))
  // A phone number without WhatsApp was somebody's decision. No number at all is not.
  const [sameNumber, setSameNumber] = useState(() => (start.whatsApp ? digitsOf(start.brief.phone, dial) === start.whatsApp : !start.brief.phone))
  const [whatsApp, setWhatsApp] = useState(() => showNumber(start.whatsApp))
  const [ownColour, setOwnColour] = useState(!isNew)
  const [problem, setProblem] = useState<{ field: 'name' | 'phone' | 'whatsApp' | 'instagram' | 'form'; text: string } | null>(null)
  const [saving, setSaving] = useState(false)
  const nameInput = useRef<HTMLInputElement>(null)

  const change = (part: Partial<Brief>) => {
    setProblem(null)
    setBrief((old) => ({ ...old, ...part }))
  }
  const text = (key: 'name' | 'city' | 'address' | 'hours' | 'offer' | 'instagram' | 'details') => ({
    value: brief[key],
    onChange: (event: { target: { value: string } }) => change({ [key]: event.target.value }),
  })
  const kind = (category: Category) => change({ category, ...(!ownColour && { accent: COLOURS[category] }) })
  /** The prices go along, or a café in Prishtina advertises in francs. */
  const payIn = (next: Currency) => {
    const price = (text: string) => inCurrency(text, currency, next)
    setBrief((old) => ({ ...old, price: price(old.price), services: old.services.map((s) => ({ ...s, price: price(s.price) })) }))
    setCurrency(next)
  }
  /** The country says which money the shop pays with. */
  const country = (code: string) => {
    if (code !== dial) payIn(currencyOf(code))
    setDial(code)
    setProblem(null)
  }

  const digits = digitsOf(sameNumber ? brief.phone : whatsApp, dial)
  const problemIn = (field: string) => (problem?.field === field ? problem.text : undefined)

  const save = async (event: FormEvent) => {
    event.preventDefault()
    const instagram = handleOf(brief.instagram)
    if (!brief.name.trim()) {
      setProblem({ field: 'name', text: t.nameMissing })
      nameInput.current?.focus()
      return
    }
    if (!digits && (sameNumber ? brief.phone : whatsApp).trim()) return setProblem({ field: sameNumber ? 'phone' : 'whatsApp', text: t.numberWrong })
    if (!instagram && brief.instagram.trim()) return setProblem({ field: 'instagram', text: t.instagramWrong })
    const clean = tidy({ ...brief, instagram }, currency)
    setSaving(true)
    try {
      await onSave({ name: clean.name, city: clean.city, category: clean.category, whatsApp: digits, instagram, currency, note, brief: clean })
    } catch (error) {
      setProblem({ field: 'form', text: error instanceof ApiError && error.status === 404 ? copy.gone : copy.failed })
      setSaving(false)
    }
  }

  return (
    <div className="shop-form">
      <form onSubmit={save} noValidate>
        <h1>{title}</h1>
        <p>{t.onlyFacts}</p>
        {ai && <Screenshot onRead={(found) => { setBrief((old) => fillGaps(old, found, !isNew)); setOwnColour(true) }} />}

        <Group>
          <Field label={t.name} problem={problemIn('name')} wide>
            {(field) => <input {...field} ref={nameInput} {...text('name')} maxLength={80} autoComplete="off" />}
          </Field>
          <Field label={t.category}>
            {(field) => (
              <select {...field} value={brief.category} onChange={(e) => kind(e.target.value as Category)}>
                {CATEGORIES.map((c) => <option key={c} value={c}>{KINDS[lang][c]}</option>)}
              </select>
            )}
          </Field>
          <Field label={t.city}>{(field) => <input {...field} {...text('city')} maxLength={60} autoComplete="off" />}</Field>
          <Field label={t.address}>{(field) => <input {...field} {...text('address')} maxLength={80} autoComplete="off" />}</Field>
          <Field label={t.hours}>{(field) => <input {...field} {...text('hours')} maxLength={80} placeholder={t.hoursExample} autoComplete="off" />}</Field>
        </Group>

        <Group title={t.sell}>
          <Field label={t.offer}>{(field) => <input {...field} {...text('offer')} maxLength={80} placeholder={t.offerExample} autoComplete="off" />}</Field>
          <Field label={t.price}>{(field) => <PriceInput {...field} value={brief.price} currency={currency} onPrice={(price) => change({ price })} />}</Field>
          <Services title={t.services} lines={brief.services} currency={currency} onChange={(services) => change({ services })} />
          <Field label={t.details} wide>{(field) => <textarea {...field} {...text('details')} maxLength={600} placeholder={t.detailsExample} />}</Field>
        </Group>

        <Group title={t.contact}>
          <div>
            <PhoneField label={t.phone} value={brief.phone} dialCode={dial} problem={problemIn('phone')} hint={sameNumber && digits ? t.whatsAppIs(showNumber(digits)) : undefined}
              onChange={(phone, code) => { country(code); change({ phone }) }} />
            <label className="check">
              <input type="checkbox" checked={sameNumber} onChange={(e) => { setSameNumber(e.target.checked); setProblem(null) }} />
              <span>{t.sameWhatsApp}</span>
            </label>
          </div>
          <Field label={t.instagram} problem={problemIn('instagram')}>
            {(field) => <input {...field} {...text('instagram')} maxLength={80} placeholder="@" autoCapitalize="none" autoCorrect="off" spellCheck={false} />}
          </Field>
          {!sameNumber && (
            <PhoneField label={t.whatsApp} value={whatsApp} dialCode={dial} problem={problemIn('whatsApp')} hint={digits ? t.whatsAppIs(showNumber(digits)) : undefined}
              onChange={(number, code) => { country(code); setWhatsApp(number) }} />
          )}
        </Group>

        <Group title={t.look}>
          <Field label={t.language}>
            {(field) => (
              <select {...field} value={brief.language} onChange={(e) => change({ language: e.target.value as Lang })}>
                {LANGS.map((l) => {
                  const needsAi = !ai && !OFFLINE_LANGS.some((o) => o === l)
                  return <option key={l} value={l} disabled={needsAi && l !== start.brief.language}>{copy.langs[l]}{needsAi && ` (${t.needsAi})`}</option>
                })}
              </select>
            )}
          </Field>
          <Field label={t.colour}>
            {(field) => <input {...field} type="color" value={brief.accent} onChange={(e) => { setOwnColour(true); change({ accent: e.target.value }) }} />}
          </Field>
          <Field label={t.currency} hint={t.currencyHint}>
            {(field) => (
              <select {...field} value={currency} onChange={(e) => payIn(e.target.value as Currency)}>
                <option>CHF</option>
                <option>EUR</option>
              </select>
            )}
          </Field>
          <Field label={t.note} hint={t.noteHint} wide>{(field) => <textarea {...field} value={note} onChange={(e) => setNote(e.target.value)} maxLength={1000} />}</Field>
        </Group>

        <div className="bar">
          <p className="problem" role="alert">{problem && (problem.field === 'form' || problem.field === 'name' ? problem.text : `${t[problem.field]}: ${problem.text}`)}</p>
          <button className="button" disabled={saving}>{saving ? copy.saving : submit}</button>
        </div>
      </form>
      <Preview brief={brief} />
    </div>
  )
}

/** Spaces at the ends, bare prices and half-filled rows. */
function tidy(brief: Brief, currency: Currency): Brief {
  return {
    ...brief,
    name: brief.name.trim(), city: brief.city.trim(), address: brief.address.trim(), hours: brief.hours.trim(), offer: brief.offer.trim(),
    phone: brief.phone.trim(), details: brief.details.trim(), price: tidyPrice(brief.price, currency),
    services: brief.services.map((s) => ({ label: s.label.trim(), price: tidyPrice(s.price, currency) })).filter((s) => s.label),
  }
}

function Group({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <fieldset className="group">
      {title && <legend>{title}</legend>}
      <div className="group__fields">{children}</div>
    </fieldset>
  )
}

/** "45" becomes "CHF 45" when you leave the field. */
export function PriceInput({ value, currency, onPrice, ...field }: { value: string; currency: Currency; onPrice: (price: string) => void } & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      {...field} value={value} maxLength={24} inputMode="decimal" placeholder={currency === 'CHF' ? 'CHF 45' : '€7'} autoComplete="off"
      onChange={(e) => onPrice(e.target.value)} onBlur={() => onPrice(tidyPrice(value, currency))}
    />
  )
}

export function Services({ title, lines, currency, onChange }: { title: string; lines: PriceLine[]; currency: Currency; onChange: (lines: PriceLine[]) => void }) {
  const { copy } = useStudio()
  const t = copy.form
  const edit = (i: number, part: Partial<PriceLine>) => onChange(lines.map((line, j) => (j === i ? { ...line, ...part } : line)))
  return (
    <div className="lines field--wide">
      <p>{title}</p>
      {lines.map((line, i) => (
        <div key={i} className="lines__row field">
          <input value={line.label} aria-label={t.service} placeholder={t.service} maxLength={60} autoComplete="off" onChange={(e) => edit(i, { label: e.target.value })} />
          <PriceInput value={line.price} aria-label={t.price} currency={currency} onPrice={(price) => edit(i, { price })} />
          <button type="button" className="cross" aria-label={`${t.removeRow}: ${line.label}`} onClick={() => onChange(lines.filter((_, j) => j !== i))} />
        </div>
      ))}
      {lines.length < 8 && <button type="button" className="plain" onClick={() => onChange([...lines, { label: '', price: '' }])}>{t.addRow}</button>}
    </div>
  )
}

/** Reads a screenshot of the Instagram profile or the price list, so nobody has to type it all. */
function Screenshot({ onRead }: { onRead: (found: unknown) => void }) {
  const { copy } = useStudio()
  const t = copy.form
  const [state, setState] = useState<{ busy: boolean; text: string; bad?: boolean }>({ busy: false, text: '' })
  const read = async (file: File | undefined) => {
    if (!file) return
    setState({ busy: true, text: t.reading })
    try {
      const found = await api<unknown>('POST', '/studio/ai/read-image', await shrinkPhoto(file, 1600))
      onRead(found)
      setState({ busy: false, text: foundAnything(found) ? t.readDone : t.readNothing })
    } catch (error) {
      setState({ busy: false, bad: true, text: error instanceof ApiError ? (copy.ai.problems[error.reason as keyof typeof copy.ai.problems] ?? copy.ai.problems.ai_failed) : copy.pack.photoBad })
    }
  }
  return (
    <div className="screenshot">
      <p>{t.screenshotText}</p>
      <label className="button button--ink" aria-disabled={state.busy}>
        {state.busy ? t.reading : t.screenshot}
        <input type="file" className="unseen" accept={PHOTO_TYPES} disabled={state.busy} onChange={(e) => { void read(e.target.files?.[0]); e.target.value = '' }} />
      </label>
      <p role="status" className={state.bad ? 'problem' : undefined}>{state.busy ? '' : state.text}</p>
    </div>
  )
}

/** Only on wide screens. On a phone the ads come right after the button. */
function Preview({ brief }: { brief: Brief }) {
  const { copy } = useStudio()
  const pack = useMemo(() => writePack({ ...brief, name: brief.name || '…' }), [brief])
  return (
    <aside className="shop-form__preview">
      <h2>{copy.form.preview}</h2>
      <div>{pack.ads.map((ad, i) => <AdCanvas key={i} ad={ad} brief={pack.brief} />)}</div>
    </aside>
  )
}
