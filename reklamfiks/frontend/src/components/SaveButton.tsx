import { useState, type ReactNode } from 'react'
import { canShareFiles, downloadFiles, fetchFiles, shareFiles } from '../lib/save'

export interface SaveLabels {
  loading: string
  /** The files are here, but the phone wants another tap before it opens the share sheet. */
  ready: string
  retry: string
}

interface Props {
  files: { url: string; name: string }[]
  labels: SaveLabels
  className?: string
  children: ReactNode
}

/** Saves files to the phone's photos, or to the downloads on a computer. */
export function SaveButton({ files, labels, className = 'button', children }: Props) {
  const [state, setState] = useState<'idle' | 'loading' | 'failed' | File[]>('idle')
  const save = async () => {
    // Browsers inside other apps ignore the file name on a link, but they do what the server says.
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
      {state === 'loading' ? labels.loading : state === 'failed' ? labels.retry : Array.isArray(state) ? labels.ready : children}
    </button>
  )
}
