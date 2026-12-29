import { useState } from 'react'

/** For buttons that ask the server for something: busy while it runs, failed until the next try. */
export function useAction() {
  const [state, setState] = useState<'idle' | 'busy' | 'failed'>('idle')
  const run = async (work: () => Promise<unknown>) => {
    setState('busy')
    try {
      await work()
      setState('idle')
    } catch {
      setState('failed')
    }
  }
  return { busy: state === 'busy', failed: state === 'failed', run }
}
