import { useState, type FormEvent } from 'react'
import { api } from '../lib/api'
import { centsOf, money, type Currency } from '../lib/money'
import { DIAL_CODES, dialCodeFor, digitsOf, showNumber } from '../lib/phone'
import { useAction } from '../lib/action'
import { useStudio } from './context'
import { Field } from './Field'
import { PhoneField } from './PhoneField'

const PRICES = ['onceChfCents', 'weeklyChfCents', 'onceEurCents', 'weeklyEurCents'] as const
type PriceKey = (typeof PRICES)[number]

export function SettingsPage() {
  const { copy, settings, ai, reloadSettings } = useStudio()
  const t = copy.config
  const [form, setForm] = useState(settings)
  const [dial, setDial] = useState<string>(() => DIAL_CODES.find((d) => settings.whatsApp.startsWith(d.code))?.code ?? dialCodeFor(settings.currency))
  const [number, setNumber] = useState(() => showNumber(settings.whatsApp))
  const [prices, setPrices] = useState<Record<PriceKey, string>>(() => ({
    onceChfCents: money(settings.onceChfCents, 'CHF'), weeklyChfCents: money(settings.weeklyChfCents, 'CHF'),
    onceEurCents: money(settings.onceEurCents, 'EUR'), weeklyEurCents: money(settings.weeklyEurCents, 'EUR'),
  }))
  const [goal, setGoal] = useState(() => String(settings.monthlyGoalCents / 100))
  const [problem, setProblem] = useState('')
  const [saved, setSaved] = useState(false)
  const { busy, failed, run } = useAction()

  const touched = () => {
    setProblem('')
    setSaved(false)
  }
  const text = (key: 'sellerName' | 'paymentInfo' | 'paymentLink' | 'imprint') => ({
    value: form[key],
    onChange: (event: { target: { value: string } }) => { touched(); setForm({ ...form, [key]: event.target.value }) },
  })
  const price = (key: PriceKey) => ({
    value: prices[key], inputMode: 'decimal' as const, maxLength: 14, 'aria-invalid': !centsOf(prices[key]),
    onChange: (event: { target: { value: string } }) => { touched(); setPrices({ ...prices, [key]: event.target.value }) },
  })

  const save = (event: FormEvent) => {
    event.preventDefault()
    const whatsApp = digitsOf(number, dial)
    if (number.trim() && !whatsApp) return setProblem(copy.form.numberWrong)
    const paymentLink = form.paymentLink.trim()
    if (paymentLink && !/^https:\/\/\S+$/.test(paymentLink)) return setProblem(t.linkWrong)
    const cents = PRICES.map((key) => centsOf(prices[key]))
    const monthlyGoalCents = /^\s*0*\s*$/.test(goal) ? 0 : centsOf(goal)
    if (cents.includes(null) || monthlyGoalCents === null) return setProblem(t.amountWrong)
    const [onceChfCents, weeklyChfCents, onceEurCents, weeklyEurCents] = cents
    void run(async () => {
      await api('PUT', '/studio/settings', { ...form, whatsApp, paymentLink, onceChfCents, weeklyChfCents, onceEurCents, weeklyEurCents, monthlyGoalCents })
      await reloadSettings()
      setSaved(true)
    })
  }

  return (
    <form className="config" onSubmit={save} noValidate>
      <h1>{t.title}</h1>

      <fieldset className="group">
        <legend>{t.you}</legend>
        <div className="group__fields">
          <Field label={t.name} hint={t.nameHint}>{(field) => <input {...field} {...text('sellerName')} maxLength={80} autoComplete="name" />}</Field>
          <PhoneField label={t.whatsApp} value={number} dialCode={dial} hint={t.whatsAppHint} onChange={(value, code) => { touched(); setNumber(value); setDial(code) }} />
          <Field label={t.imprint} hint={t.imprintHint} wide>{(field) => <textarea {...field} {...text('imprint')} maxLength={500} />}</Field>
        </div>
      </fieldset>

      <fieldset className="group">
        <legend>{t.pay}</legend>
        <div className="group__fields">
          <Field label={t.info} hint={t.infoHint} wide>{(field) => <textarea {...field} {...text('paymentInfo')} maxLength={500} placeholder={t.infoExample} rows={4} />}</Field>
          <Field label={t.link} hint={t.linkHint} wide>{(field) => <input {...field} {...text('paymentLink')} type="url" maxLength={300} placeholder="https://" autoComplete="off" />}</Field>
        </div>
      </fieldset>

      <fieldset className="group">
        <legend>{t.prices}</legend>
        <div className="group__fields">
          <table className="prices">
            <thead><tr><td /><th scope="col">CHF</th><th scope="col">EUR</th></tr></thead>
            <tbody>
              <tr><th scope="row">{t.once}</th><td className="field"><input aria-label={`${t.once}, CHF`} {...price('onceChfCents')} /></td><td className="field"><input aria-label={`${t.once}, EUR`} {...price('onceEurCents')} /></td></tr>
              <tr><th scope="row">{t.weekly}</th><td className="field"><input aria-label={`${t.weekly}, CHF`} {...price('weeklyChfCents')} /></td><td className="field"><input aria-label={`${t.weekly}, EUR`} {...price('weeklyEurCents')} /></td></tr>
            </tbody>
          </table>
          <p className="hint field--wide">{t.pricesHint}</p>
          <Field label={t.goal} hint={t.goalHint}>{(field) => <input {...field} value={goal} inputMode="decimal" maxLength={10} onChange={(e) => { touched(); setGoal(e.target.value) }} />}</Field>
          <Field label={t.currency}>
            {(field) => (
              <select {...field} value={form.currency} onChange={(e) => { touched(); setForm({ ...form, currency: e.target.value as Currency }) }}>
                <option>CHF</option>
                <option>EUR</option>
              </select>
            )}
          </Field>
        </div>
      </fieldset>


      <section className="group">
        <h2>{t.ai}</h2>
        <p>{ai ? t.aiOn : t.aiOff}</p>
        {!ai && <ol className="steps">{t.aiSteps.map((step) => <li key={step}>{step}</li>)}</ol>}
      </section>

      <div className="bar">
        <p className="problem" role="alert">{problem || (failed && copy.failed)}</p>
        <p role="status">{saved && copy.saved}</p>
        <button className="button" disabled={busy}>{busy ? copy.saving : copy.save}</button>
      </div>
    </form>
  )
}
