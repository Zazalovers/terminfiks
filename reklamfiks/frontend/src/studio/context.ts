import { createContext, useContext } from 'react'
import type { StudioCopy, StudioLang } from './studio.copy'
import type { Settings } from './types'

/** What every screen of the studio needs. */
export interface StudioContext {
  lang: StudioLang
  copy: StudioCopy
  settings: Settings
  /** The server has a key for the AI. */
  ai: boolean
  reloadSettings: () => Promise<void>
}

export const Context = createContext<StudioContext | null>(null)

export function useStudio(): StudioContext {
  const studio = useContext(Context)
  if (!studio) throw new Error('useStudio only works inside <Studio>.')
  return studio
}
