import { useCallback, useEffect, useState } from 'react'

/** `status` 0 means the server could not be reached. `reason` is a short code from the server, e.g. "sample_used". */
export class ApiError extends Error {
  status: number
  reason: string
  constructor(status: number, reason: string) {
    super(`${status} ${reason}`)
    this.status = status
    this.reason = reason
  }
}

type Method = 'GET' | 'POST' | 'PUT' | 'DELETE'

export async function api<T = void>(method: Method, url: string, body?: unknown, signal?: AbortSignal): Promise<T> {
  const raw = body instanceof Blob
  let response: Response
  try {
    response = await fetch(`/api${url}`, {
      method, signal,
      // Finishes even if the phone switches to WhatsApp in the same moment.
      keepalive: body === undefined && method !== 'GET',
      headers: body === undefined || raw ? undefined : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : raw ? body : JSON.stringify(body),
    })
  } catch (error) {
    if (signal?.aborted) throw error
    throw new ApiError(0, 'offline')
  }
  // The login ends after 30 days. The studio then shows the password field again.
  if (response.status === 401) window.dispatchEvent(new Event('signed-out'))
  const text = await response.text()
  if (!response.ok) throw new ApiError(response.status, reasonIn(text))
  return (text ? JSON.parse(text) : undefined) as T
}

function reasonIn(text: string): string {
  try {
    return String((JSON.parse(text) as { reason?: unknown }).reason ?? '')
  } catch {
    return ''
  }
}

export interface Loaded<T> {
  data: T | null
  error: ApiError | null
  reload: () => Promise<void>
}

type Answer = { url: string | null; data: unknown; error: ApiError | null }

/** Loads something when a page opens, or when the address is known. Old data stays visible while it reloads. */
export function useLoad<T>(url: string | null): Loaded<T> {
  const [answer, setAnswer] = useState<Answer>({ url, data: null, error: null })

  const load = useCallback(async (signal?: AbortSignal) => {
    if (url === null) return
    const next: Answer = await api<unknown>('GET', url, undefined, signal).then(
      (data) => ({ url, data, error: null }),
      (error: unknown) => ({ url, data: null, error: error instanceof ApiError ? error : new ApiError(0, 'unknown') }),
    )
    if (!signal?.aborted) setAnswer((old) => (next.error && old.url === url ? { ...next, data: old.data } : next))
  }, [url])

  useEffect(() => {
    const stop = new AbortController()
    void load(stop.signal)
    return () => stop.abort()
  }, [load])

  const current = answer.url === url
  return { data: current ? (answer.data as T | null) : null, error: current ? answer.error : null, reload: useCallback(() => load(), [load]) }
}
