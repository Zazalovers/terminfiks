import { useState, type FormEvent } from 'react'
import { Dialog } from '../components/Dialog'
import { useAction } from '../lib/action'
import { api } from '../lib/api'
import { centsOf, money, type Currency } from '../lib/money'
import { useStudio } from './context'
import { Field } from './Field'
import type { Plan } from './types'

interface Props {
  clientId: number
  currency: Currency
  /** The pack that was paid. Without one it is the next month of a subscription. */
  pack: { id: number; onceCents: number; weeklyCents: number; chosenPlan: Plan | null } | null
  monthlyCents: number
  onPaid: (plan: Plan) => Promise<unknown>
  onClose: () => void
}

export function PaidDialog({ clientId, currency, pack, monthlyCents, onPaid, onClose }: Props) {
  const { copy } = useStudio()
  const [plan, setPlan] = useState<Plan>(pack ? (pack.chosenPlan ?? 'once') : 'weekly')
  const [typed, setTyped] = useState<string | null>(null)
  const { busy, failed, run } = useAction()

  const usual = plan === 'once' && pack ? pack.onceCents : pack ? pack.weeklyCents : monthlyCents
  const amount = typed ?? money(usual, currency)
  const cents = centsOf(amount)

  const save = (event: FormEvent) => {
    event.preventDefault()
    if (!cents) return
    void run(async () => {
      await api('POST', `/studio/clients/${clientId}/payments`, { plan, packId: pack?.id ?? null, amountCents: cents })
      await onPaid(plan)
    })
  }

  return (
    <Dialog title={copy.pay.title} onClose={onClose}>
      <form onSubmit={save} noValidate>
        {pack && (
          <fieldset className="choices">
            {(['once', 'weekly'] as const).map((p) => (
              <label key={p}>
                <input type="radio" name="plan" checked={plan === p} onChange={() => { setPlan(p); setTyped(null) }} />
                <span>{copy.pay[p]}</span>
                <span>{p === 'once' ? money(pack.onceCents, currency) : copy.start.perMonth(money(pack.weeklyCents, currency))}</span>
              </label>
            ))}
          </fieldset>
        )}
        <Field label={copy.pay.amount} problem={cents ? undefined : copy.pay.amountWrong}>
          {(field) => <input {...field} value={amount} inputMode="decimal" maxLength={14} onChange={(e) => setTyped(e.target.value)} />}
        </Field>
        <p className="problem" role="alert">{failed && copy.failed}</p>
        <button className="button button--paid" disabled={busy || !cents}>{copy.pay.go}</button>
        <button type="button" className="button button--line" onClick={onClose}>{copy.cancel}</button>
      </form>
    </Dialog>
  )
}
