export type SaveState = 'saved' | 'waiting' | 'failed'

/** Saves the newest version a moment after the last change. One request at a time, so an old version never wins. */
export function makeSaver<T>(send: (value: T) => Promise<unknown>, onState: (state: SaveState) => void, pause = 700) {
  let next: { value: T } | null = null
  let timer: ReturnType<typeof setTimeout> | undefined
  let running: Promise<boolean> | null = null

  const plan = (wait: number) => {
    clearTimeout(timer)
    timer = setTimeout(() => void flush(), wait)
  }

  async function run(): Promise<boolean> {
    while (next) {
      const { value } = next
      next = null
      try {
        await send(value)
      } catch {
        next ??= { value }
        onState('failed')
        plan(5000)
        return false
      }
    }
    onState('saved')
    return true
  }

  /** Saves now. True once the newest version is on the server. */
  function flush(): Promise<boolean> {
    clearTimeout(timer)
    if (!next && !running) return Promise.resolve(true)
    running ??= run().finally(() => {
      running = null
    })
    return running
  }

  const change = (value: T) => {
    next = { value }
    onState('waiting')
    plan(pause)
  }

  return { change, flush }
}
