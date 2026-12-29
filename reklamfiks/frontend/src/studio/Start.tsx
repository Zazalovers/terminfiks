import { useEffect, useState, type CSSProperties } from 'react'
import { CATEGORIES, type Category } from '../ads/types'
import { Link } from '../components/Link'
import { useLoad } from '../lib/api'
import { monthName } from '../lib/date'
import { KINDS } from '../lib/kinds'
import { money } from '../lib/money'
import { useStudio } from './context'
import { tornStrips } from './goal'
import { Trouble } from './Trouble'
import type { ClientRow, Dashboard, Todo } from './types'

const DAY = 24 * 60 * 60 * 1000

export function Start() {
  const { copy, settings } = useStudio()
  const { data, error, reload } = useLoad<Dashboard>('/studio/dashboard')
  const shops = useLoad<ClientRow[]>('/studio/clients')

  // Back from WhatsApp an hour later, somebody may have answered.
  const reloadShops = shops.reload
  useEffect(() => {
    const again = () => {
      if (document.visibilityState === 'visible') void Promise.all([reload(), reloadShops()])
    }
    document.addEventListener('visibilitychange', again)
    return () => document.removeEventListener('visibilitychange', again)
  }, [reload, reloadShops])

  if (!data) return error && <Trouble copy={copy} error={error} onRetry={() => void reload()} />
  if (data.clients === 0) return <FirstShop />

  const ready = settings.sellerName && settings.whatsApp && (settings.paymentInfo || settings.paymentLink)
  return (
    <div className="start">
      <Earned data={data} />
      <div className="start__work">
        {!ready && <p className="warning">{copy.start.setup} <Link to="/studio/settings">{copy.start.setupGo}</Link></p>}
        <section>
          <h2>{copy.start.todo}</h2>
          {data.todos.length === 0
            ? <p className="start__done">{copy.start.done}</p>
            : <ul className="rows">{data.todos.map((todo) => <TodoRow key={todo.clientId} todo={todo} />)}</ul>}
        </section>
        {shops.data && <Shops shops={shops.data} />}
      </div>
      <Last30Days days={data.last30Days} />
    </div>
  )
}

function FirstShop() {
  const { copy, settings } = useStudio()
  return (
    <section className="first">
      <div className="first__sheet">
        <h1>{copy.start.emptyTitle}</h1>
        <p>{copy.start.emptyText}</p>
        <Link to="/studio/new" className="button">{copy.start.emptyGo}</Link>
        {!settings.sellerName && <Link to="/studio/settings">{copy.start.setup}</Link>}
      </div>
    </section>
  )
}

/** The notice from the logo. Every strip is a tenth of the goal, and what is earned is torn off. */
function Earned({ data }: { data: Dashboard }) {
  const { copy, lang } = useStudio()
  const [today] = useState(() => new Date())
  const [own, other] = data.money
  const { goalCents, goalCurrency } = data
  const strips = Array.from({ length: 10 }, (_, i) => Math.round((goalCents * (i + 1)) / 10))
  const torn = tornStrips(own.monthCents, goalCents)
  const goal = money(goalCents, goalCurrency)
  const earned = money(own.monthCents, own.currency)
  return (
    <section className="earned">
      <div className="earned__sheet">
        <h1>{copy.start.earned(monthName(today, lang))}</h1>
        <p className="earned__sum">{earned}{other?.monthCents > 0 && <small> + {money(other.monthCents, other.currency)}</small>}</p>
        <dl>
          {data.money.filter((m) => m.recurringCents > 0).map((m) => (
            <div key={m.currency}><dt>{copy.start.monthly}</dt><dd>{copy.start.perMonth(money(m.recurringCents, m.currency))}</dd></div>
          ))}
          {data.money.filter((m) => m.openCents > 0).map((m) => (
            <div key={m.currency}><dt>{copy.start.open}</dt><dd>{money(m.openCents, m.currency)}</dd></div>
          ))}
          {goalCents > 0 && <div><dt>{copy.start.goal('').replace(/:\s*$/, '')}</dt><dd>{goal}</dd></div>}
        </dl>
        {goalCents > 0 && torn === 0 && <p className="hint">{copy.start.firstStrip}</p>}
      </div>
      {goalCents > 0 && (
        <div className="earned__strips" role="meter" aria-label={copy.start.goal(goal)} aria-valuemin={0} aria-valuemax={goalCents / 100} aria-valuenow={Math.min(own.monthCents, goalCents) / 100} aria-valuetext={earned}>
          {strips.map((cents, i) => (
            <span key={cents} className="tear" data-torn={i < torn || undefined} style={{ '--turn': `${(i % 2 ? -1 : 1) * (1 + (i % 3))}deg` } as CSSProperties}>
              <span>{money(cents, goalCurrency).replace(/^CHF\s/, '')}</span>
            </span>
          ))}
        </div>
      )}
    </section>
  )
}

function TodoRow({ todo }: { todo: Todo }) {
  const { copy } = useStudio()
  const [now] = useState(() => Date.now())
  // Unfinished packs open right where the work is.
  const straightToPack = todo.packId && (todo.kind === 'makeSample' || todo.kind === 'finishPack')
  return (
    <li data-money={todo.kind === 'collectPayment' || todo.kind === 'collectMonth' || undefined}>
      <Link to={straightToPack ? `/studio/packs/${todo.packId}` : `/studio/clients/${todo.clientId}`}>
        <strong>{todo.clientName}</strong>
        <span className="rows__side">{copy.start.since(Math.floor((now - Date.parse(todo.since)) / DAY))}</span>
        <span>{copy.todo[todo.kind]}</span>
      </Link>
    </li>
  )
}

function Shops({ shops }: { shops: ClientRow[] }) {
  const { copy, lang } = useStudio()
  const [query, setQuery] = useState('')
  const words = query.toLowerCase().split(/\s+/).filter(Boolean)
  const found = shops.filter((shop) => words.every((word) => `${shop.name} ${shop.city}`.toLowerCase().includes(word)))
  return (
    <section>
      <h2>{copy.start.shops}</h2>
      {shops.length > 8 && (
        <label className="field">
          <span className="unseen">{copy.start.search}</span>
          <input type="search" value={query} placeholder={copy.start.search} onChange={(e) => setQuery(e.target.value)} />
        </label>
      )}
      <ul className="rows">
        {found.map((shop) => (
          <li key={shop.id}>
            <Link to={`/studio/clients/${shop.id}`}>
              <strong>{shop.name}</strong>
              <span className="rows__side" data-status={shop.monthly ? 'paid' : shop.packStatus}>{shop.monthly ? copy.monthly : copy.status[shop.packStatus ?? 'none']}</span>
              <span>{[CATEGORIES.includes(shop.category as Category) && KINDS[lang][shop.category as Category], shop.city].filter(Boolean).join(', ')}</span>
            </Link>
          </li>
        ))}
      </ul>
      {found.length === 0 && <p>{copy.start.nothingFound}</p>}
    </section>
  )
}

/** Four numbers that belong together: how many got a sample, looked at it, wanted it, paid. */
function Last30Days({ days }: { days: Dashboard['last30Days'] }) {
  const { copy } = useStudio()
  return (
    <section className="days">
      <h2>{copy.start.days}</h2>
      {days.sent === 0 ? <p>{copy.start.nothingSent}</p> : (
        <dl>
          {(['sent', 'opened', 'interested', 'paid'] as const).map((step) => (
            <div key={step} data-step={step} data-none={days[step] === 0 || undefined} style={{ '--share': days[step] / days.sent } as CSSProperties}>
              <dt>{copy.start[step]}</dt>
              <dd>{days[step]}</dd>
            </div>
          ))}
        </dl>
      )}
    </section>
  )
}
