import { useState, type ReactNode } from 'react'
import { CATEGORIES, type Category } from '../ads/types'
import { Link } from '../components/Link'
import { useAction } from '../lib/action'
import { api, useLoad } from '../lib/api'
import { toBrief } from '../lib/brief'
import { dayMonth } from '../lib/date'
import { KINDS } from '../lib/kinds'
import { money } from '../lib/money'
import { showNumber } from '../lib/phone'
import { navigate } from '../lib/router'
import { ConfirmButton } from './ConfirmButton'
import { useStudio } from './context'
import { MessageBox } from './MessageBox'
import { PaidDialog } from './PaidDialog'
import { Trouble } from './Trouble'
import type { Client, PackRow } from './types'

export function ShopPage({ id }: { id: number }) {
  const { copy } = useStudio()
  const { data, error, reload } = useLoad<Client>(`/studio/clients/${id}`)
  if (!data) return error && <Trouble copy={copy} error={error} onRetry={() => void reload()} />
  return <Shop client={data} reload={reload} />
}

/** What the "Paid" dialog is open for: a pack, or the next month. */
type Paying = { pack: PackRow | null }

function Shop({ client, reload }: { client: Client; reload: () => Promise<void> }) {
  const { copy, lang } = useStudio()
  const t = copy.shop
  const [paying, setPaying] = useState<Paying | null>(null)
  /** Just paid. If it was for a pack, the shop should hear that the files are open. */
  const [paid, setPaid] = useState<Paying | null>(null)
  const { busy, failed, run } = useAction()

  const newPack = () => run(async () => {
    const pack = await api<PackRow>('POST', `/studio/clients/${client.id}/packs`)
    navigate(`/studio/packs/${pack.id}`)
  })
  const contact = { name: client.name, whatsApp: client.whatsApp, instagram: client.instagram }
  const unpaid = client.packs.find((pack) => !pack.paidAt)
  const kind = CATEGORIES.includes(client.category as Category) && KINDS[lang][client.category as Category]
  const [now] = useState(() => Date.now())
  const { monthlyPaidUntil } = client
  const untilWhen = monthlyPaidUntil && (Date.parse(monthlyPaidUntil) > now
    ? t.paidUntil(money(client.monthlyPriceCents ?? 0, client.currency), dayMonth(monthlyPaidUntil, lang))
    : t.paidOver(dayMonth(monthlyPaidUntil, lang)))
  // While the shop owes money, the button for that is on the orange part.
  const canAddPayment = unpaid !== undefined && client.todo?.kind !== 'collectPayment'

  return (
    <div className="shop">
      <header className="shop__head">
        <h1>{client.name}</h1>
        <p>{[kind, client.city].filter(Boolean).join(', ')}</p>
        <p className="shop__ways">
          {client.whatsApp && <a href={`https://wa.me/${client.whatsApp}`} target="_blank" rel="noreferrer">{showNumber(client.whatsApp)}</a>}
          {client.instagram && <a href={`https://www.instagram.com/${client.instagram}/`} target="_blank" rel="noreferrer">@{client.instagram}</a>}
          <Link to={`/studio/clients/${client.id}/details`}>{t.edit}</Link>
        </p>
        {client.source === 'landing' && <p className="hint">{copy.fromSite}</p>}
        {client.note && <p className="shop__note">{client.note}</p>}
      </header>

      <section className="due" aria-live="polite">
        <div className="due__sheet">
          {paid ? (
            <>
              <h2>{copy.pay.done}</h2>
              {!paid.pack ? <p>{untilWhen}</p>
                : paid.pack.sentAt ? <MessageBox kind="unlocked" to={contact} adLang={toBrief(client.brief).language} pack={paid.pack} currency={client.currency} />
                  : <Link to={`/studio/packs/${paid.pack.id}`} className="button">{copy.todoGo.finishPack}</Link>}
            </>
          ) : (
            <Due client={client} busy={busy} newPack={() => void newPack()} reload={reload} onPay={(pack) => setPaying({ pack })} />
          )}
          <p className="problem" role="alert">{failed && copy.failed}</p>
        </div>
      </section>

      <section className="shop__part">
        <div className="shop__title">
          <h2>{t.packs}</h2>
          <button type="button" className="button button--line" disabled={busy} onClick={() => void newPack()}>{t.newPack}</button>
        </div>
        {client.packs.length === 0 ? <p>{t.noPacks}</p> : (
          <ul className="rows">
            {client.packs.map((pack) => (
              <li key={pack.id}>
                <Link to={`/studio/packs/${pack.id}`}>
                  <strong>{t.pack(dayMonth(pack.sentAt ?? pack.createdAt, lang))}</strong>
                  <span className="rows__side" data-status={pack.status}>{copy.status[pack.expired ? 'expired' : pack.status]}</span>
                  <span>{pack.sentAt ? t.opened(pack.openCount) : t.notSent}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      {monthlyPaidUntil && (
        <section className="shop__part">
          <h2>{t.subscription}</h2>
          <p>{untilWhen}</p>
          <div className="shop__buttons">
            <button type="button" className="button button--paid" onClick={() => setPaying({ pack: null })}>{t.nextMonthPaid}</button>
            <ConfirmButton label={t.stop} question={t.stopSure(client.name)} onYes={async () => { await api('POST', `/studio/clients/${client.id}/stop-monthly`); await reload() }} />
          </div>
        </section>
      )}

      {(client.payments.length > 0 || canAddPayment) && (
        <section className="shop__part">
          <h2>{t.payments}</h2>
          <ul className="rows rows--still">
            {client.payments.map((payment) => (
              <li key={payment.id}>
                <strong>{money(payment.amountCents, payment.currency)}</strong>
                <span className="rows__side"><ConfirmButton label={t.undo} title={t.undoTitle} question={t.undoSure} onYes={async () => { await api('DELETE', `/studio/payments/${payment.id}`); setPaid(null); await reload() }} /></span>
                <span>{dayMonth(payment.paidAt, lang)}, {payment.plan === 'weekly' ? copy.monthly : copy.config.once}</span>
              </li>
            ))}
          </ul>
          {canAddPayment && <button type="button" className="button button--line" onClick={() => setPaying({ pack: unpaid })}>{t.addPayment}</button>}
        </section>
      )}

      <section className="shop__part">
        <ConfirmButton label={t.remove} question={t.removeSure(client.name)} onYes={async () => { await api('DELETE', `/studio/clients/${client.id}`); navigate('/studio', { replace: true }) }} />
      </section>

      {paying && (
        <PaidDialog
          clientId={client.id} currency={client.currency} pack={paying.pack} monthlyCents={client.monthlyPriceCents ?? 0}
          onPaid={async () => {
            setPaying(null)
            setPaid(paying)
            await reload()
            window.scrollTo(0, 0)
          }}
          onClose={() => setPaying(null)}
        />
      )}
    </div>
  )
}

interface DueProps {
  client: Client
  busy: boolean
  newPack: () => void
  reload: () => Promise<void>
  onPay: (pack: PackRow | null) => void
}

/** The one thing to do for this shop, with everything ready for it. */
function Due({ client, busy, newPack, reload, onPay }: DueProps): ReactNode {
  const { copy } = useStudio()
  const { todo } = client
  const { busy: closing, failed, run } = useAction()
  if (!todo) {
    return client.packs.length > 0
      ? <p>{copy.shop.nothing}</p>
      : <button type="button" className="button" disabled={busy} onClick={newPack}>{copy.todoGo.newWeeklyPack}</button>
  }

  const pack = client.packs.find((p) => p.id === todo.packId)
  const weekly = pack?.chosenPlan === 'weekly'
  const message = { to: { name: client.name, whatsApp: client.whatsApp, instagram: client.instagram }, adLang: toBrief(client.brief).language, currency: client.currency, pack }
  const post = (what: 'follow-up' | 'close' | 'result-asked') => api('POST', `/studio/packs/${pack!.id}/${what}`)
  const done = (what: 'close' | 'result-asked') => void run(async () => { await post(what); await reload() })

  return (
    <>
      <h2>{copy.todo[todo.kind]}</h2>
      {(() => {
        switch (todo.kind) {
          case 'collectPayment': return (
            <>
              <button type="button" className="button button--paid" onClick={() => onPay(pack!)}>{copy.pay.go}</button>
              <MessageBox kind="payment" {...message} cents={weekly ? pack!.weeklyCents : pack!.onceCents} monthly={weekly} />
            </>
          )
          case 'collectMonth': return (
            <>
              <button type="button" className="button button--paid" onClick={() => onPay(null)}>{copy.shop.nextMonthPaid}</button>
              <MessageBox kind="month" {...message} cents={client.monthlyPriceCents ?? 0} />
            </>
          )
          case 'followUp':
          case 'lastFollowUp': return <MessageBox kind={todo.kind} {...message} onUsed={() => post('follow-up')} />
          case 'askResult': return (
            <>
              <MessageBox kind="result" {...message} cents={pack!.weeklyCents} onUsed={() => post('result-asked')} />
              <button type="button" className="plain" disabled={closing} onClick={() => done('result-asked')}>{copy.todoGo.noResult}</button>
            </>
          )
          case 'close': return <button type="button" className="button" disabled={closing} onClick={() => done('close')}>{copy.todoGo.close}</button>
          case 'makeSample':
          case 'finishPack':
          case 'newWeeklyPack': return pack
            ? <Link to={`/studio/packs/${pack.id}`} className="button">{copy.todoGo[todo.kind]}</Link>
            : <button type="button" className="button" disabled={busy} onClick={newPack}>{copy.todoGo[todo.kind]}</button>
        }
      })()}
      <p className="problem" role="alert">{failed && copy.failed}</p>
    </>
  )
}
