import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react'
import { LangSwitch } from '../components/LangSwitch'
import { Link } from '../components/Link'
import { api, ApiError, useLoad } from '../lib/api'
import { useLang } from '../lib/lang'
import { usePath } from '../lib/router'
import { Context } from './context'
import { PackPage } from './PackPage'
import { SettingsPage } from './SettingsPage'
import { EditShop, NewShop } from './ShopForm'
import { ShopPage } from './ShopPage'
import { Start } from './Start'
import { STUDIO, STUDIO_LANGS, type StudioCopy } from './studio.copy'
import { Trouble } from './Trouble'
import type { Session, Settings } from './types'
import './studio.css'

export default function Studio() {
  const [lang, setLang] = useLang(STUDIO_LANGS)
  const copy = STUDIO[lang]
  const session = useLoad<Session>('/session')
  const settings = useLoad<Settings>(session.data?.signedIn ? '/studio/settings' : null)
  const ai = session.data?.ai ?? false
  const studio = useMemo(
    () => settings.data && { lang, copy, ai, settings: settings.data, reloadSettings: settings.reload },
    [lang, copy, ai, settings.data, settings.reload],
  )

  const { reload } = session
  useEffect(() => {
    document.title = 'ReklamFiks Studio'
    const check = () => void reload()
    window.addEventListener('signed-out', check)
    return () => window.removeEventListener('signed-out', check)
  }, [reload])

  const langs = <LangSwitch lang={lang} offered={STUDIO_LANGS} onChange={setLang} />
  const signOut = async () => {
    await api('POST', '/logout').catch(() => {})
    await reload()
  }

  if (session.data && !session.data.signedIn) return <Login copy={copy} possible={session.data.canSignIn} onDone={reload}>{langs}</Login>
  const problem = session.error ?? settings.error
  return (
    <div className="studio">
      <header className="studio__top">
        <Link to="/studio" aria-label={copy.home}><img src="/reklamfiks-logo-light.svg" alt="ReklamFiks" width={168} height={27} /></Link>
        <nav>
          <Link to="/studio/settings" className="studio__settings">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h9m5 0h2M4 17h2m5 0h9M13 7a2.5 2.5 0 1 0 5 0 2.5 2.5 0 0 0-5 0ZM6 17a2.5 2.5 0 1 0 5 0 2.5 2.5 0 0 0-5 0Z" /></svg>
            <span>{copy.settings}</span>
          </Link>
          <Link to="/studio/new" className="button">{copy.newShop}</Link>
        </nav>
      </header>
      <main>
        {studio ? <Context value={studio}><Screen /></Context> : problem && <Trouble copy={copy} error={problem} onRetry={() => void Promise.all([session.reload(), settings.reload()])} />}
      </main>
      <footer className="studio__foot">
        {langs}
        {session.data?.canSignIn && <button type="button" className="plain" onClick={() => void signOut()}>{copy.logout}</button>}
      </footer>
    </div>
  )
}

/** /studio, /studio/new, /studio/settings, /studio/clients/7, /studio/clients/7/details, /studio/packs/3, /studio/packs/3/details */
function Screen() {
  const [, , section, id, part] = usePath().split('/')
  const number = Number(id)
  switch (section) {
    case 'new': return <NewShop />
    case 'settings': return <SettingsPage />
    case 'clients': return part === 'details' ? <EditShop key={id} clientId={number} /> : <ShopPage key={id} id={number} />
    case 'packs': return part === 'details' ? <EditShop key={id} packId={number} /> : <PackPage key={id} id={number} />
    default: return <Start />
  }
}

function Login({ copy, possible, onDone, children }: { copy: StudioCopy; possible: boolean; onDone: () => Promise<void>; children: ReactNode }) {
  const [password, setPassword] = useState('')
  const [problem, setProblem] = useState('')
  const [busy, setBusy] = useState(false)
  const go = async (event: FormEvent) => {
    event.preventDefault()
    setBusy(true)
    try {
      await api('POST', '/login', { password })
      await onDone()
    } catch (error) {
      const status = error instanceof ApiError ? error.status : 0
      setProblem(status === 401 ? copy.login.wrong : status === 429 ? copy.login.busy : copy.failed)
      setBusy(false)
    }
  }
  return (
    <main className="login">
      <div className="login__sheet">
        <img src="/reklamfiks-logo-light.svg" alt="ReklamFiks" width={168} height={27} />
        <h1>{copy.login.title}</h1>
        {possible ? (
          <form onSubmit={go}>
            <label className="field">
              <span>{copy.login.password}</span>
              <input type="password" autoComplete="current-password" value={password} onChange={(e) => { setPassword(e.target.value); setProblem('') }} aria-invalid={problem !== ''} aria-describedby="login-problem" />
            </label>
            <p id="login-problem" className="problem" role="alert">{problem}</p>
            <button className="button button--wide" disabled={busy || !password}>{copy.login.go}</button>
          </form>
        ) : <p>{copy.login.notSet}</p>}
        {children}
      </div>
    </main>
  )
}
