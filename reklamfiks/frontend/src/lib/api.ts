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
      headers: body === undefined || raw ? undefined : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : raw ? body : JSON.stringify(body),
    })
  } catch (error) {
    if (signal?.aborted) throw error
    throw new ApiError(0, 'offline')
  }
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

/** Loads something when a page opens. Old data stays visible while it reloads. */
export function useLoad<T>(url: string): Loaded<T> {
  const [state, setState] = useState<{ url: string; data: T | null; error: ApiError | null }>({ url, data: null, error: null })

  const load = useCallback(async (signal?: AbortSignal) => {
    try {
      const data = await api<T>('GET', url, undefined, signal)
      if (!signal?.aborted) setState({ url, data, error: null })
    } catch (error) {
      if (signal?.aborted) return
      const problem = error instanceof ApiError ? error : new ApiError(0, 'unknown')
      setState((old) => ({ url, data: old.url === url ? old.data : null, error: problem }))
    }
  }, [url])

  useEffect(() => {
    const stop = new AbortController()
    void load(stop.signal)
    return () => stop.abort()
  }, [load])

  const current = state.url === url
  return { data: current ? state.data : null, error: current ? state.error : null, reload: useCallback(() => load(), [load]) }
}
