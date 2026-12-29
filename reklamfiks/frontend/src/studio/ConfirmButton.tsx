import { useState } from 'react'
import { Dialog } from '../components/Dialog'
import { useAction } from '../lib/action'
import { useStudio } from './context'

/** For everything that can't be taken back. */
export function ConfirmButton({ label, title = label, question, onYes }: { label: string; title?: string; question: string; onYes: () => Promise<unknown> }) {
  const { copy } = useStudio()
  const [asking, setAsking] = useState(false)
  const { busy, failed, run } = useAction()
  return (
    <>
      <button type="button" className="plain" onClick={() => setAsking(true)}>{label}</button>
      {asking && (
        <Dialog title={title} onClose={() => setAsking(false)}>
          <p>{question}</p>
          <p className="problem" role="alert">{failed && copy.failed}</p>
          <button type="button" className="button button--ink" disabled={busy} onClick={() => void run(async () => { await onYes(); setAsking(false) })}>{title}</button>
          <button type="button" className="button button--line" onClick={() => setAsking(false)}>{copy.cancel}</button>
        </Dialog>
      )}
    </>
  )
}
