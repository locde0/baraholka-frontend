const API_URL = '/api/v1'
const TOKENS_KEY = 'baraholka.tokens'

export type Tokens = { access: string; refresh: string }

export class ApiError extends Error {
  readonly status: number
  readonly code?: string
  readonly data: unknown

  constructor(status: number, data: unknown) {
    const body = (data ?? {}) as { detail?: string; code?: string }
    super(body.detail ?? `Помилка запиту (${status})`)
    this.status = status
    this.code = body.code
    this.data = data
  }
}

export const tokenStorage = {
  get(): Tokens | null {
    try {
      const raw = localStorage.getItem(TOKENS_KEY)
      return raw ? (JSON.parse(raw) as Tokens) : null
    } catch {
      return null
    }
  },
  set(tokens: Tokens) {
    try {
      localStorage.setItem(TOKENS_KEY, JSON.stringify(tokens))
    } catch {
      // Private mode or storage disabled: the session lives until the tab is reloaded.
    }
  },
  clear() {
    try {
      localStorage.removeItem(TOKENS_KEY)
    } catch {
      // Nothing to clear.
    }
  },
}

/** Fired when the session can no longer be refreshed: AuthProvider logs the user out. */
export const SESSION_EXPIRED_EVENT = 'baraholka:session-expired'

type RequestOptions = {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE'
  body?: unknown
  auth?: boolean
}

async function send(path: string, { method = 'GET', body, auth = true }: RequestOptions) {
  const headers: Record<string, string> = { Accept: 'application/json' }
  if (body !== undefined) headers['Content-Type'] = 'application/json'

  const tokens = auth ? tokenStorage.get() : null
  if (tokens) headers.Authorization = `Bearer ${tokens.access}`

  return fetch(`${API_URL}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  })
}

async function parse(response: Response) {
  if (response.status === 204) return null
  const text = await response.text()
  try {
    return text ? JSON.parse(text) : null
  } catch {
    return text
  }
}

// Several requests may get 401 at once: they share one refresh instead of racing each other.
let refreshInFlight: Promise<boolean> | null = null

function refreshTokens(): Promise<boolean> {
  refreshInFlight ??= (async () => {
    const tokens = tokenStorage.get()
    if (!tokens) return false
    const response = await send('/auth/token/refresh/', {
      method: 'POST',
      body: { refresh: tokens.refresh },
      auth: false,
    })
    if (!response.ok) return false
    tokenStorage.set((await parse(response)) as Tokens)
    return true
  })().finally(() => {
    refreshInFlight = null
  })
  return refreshInFlight
}

export async function api<T>(path: string, options: RequestOptions = {}): Promise<T> {
  let response = await send(path, options)

  // The access token lives 15 minutes: refresh it once and repeat the request.
  if (response.status === 401 && options.auth !== false && tokenStorage.get()) {
    if (await refreshTokens()) {
      response = await send(path, options)
    } else {
      tokenStorage.clear()
      window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT))
    }
  }

  const data = await parse(response)
  if (!response.ok) throw new ApiError(response.status, data)
  return data as T
}
