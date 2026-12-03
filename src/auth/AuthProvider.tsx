import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router'

import { api, ApiError, SESSION_EXPIRED_EVENT, tokenStorage, type Tokens } from '../api/client'
import { AuthContext, type AuthState, type User } from './context'
import { completeMicrosoftLogin, describeMicrosoftError, startMicrosoftLogin } from './microsoft'

export function AuthProvider({ children }: { children: ReactNode }) {
  const navigate = useNavigate()
  const [status, setStatus] = useState<AuthState['status']>('loading')
  const [user, setUserState] = useState<User | null>(null)
  const [error, setError] = useState<string | null>(null)
  const started = useRef(false)

  const setUser = useCallback((next: User) => {
    setUserState(next)
    setStatus('authenticated')
  }, [])

  const becomeGuest = useCallback(() => {
    tokenStorage.clear()
    setUserState(null)
    setStatus('guest')
  }, [])

  useEffect(() => {
    // StrictMode runs effects twice in dev; the Microsoft response can only be processed once.
    if (started.current) return
    started.current = true

    async function restoreSession() {
      try {
        const microsoft = await completeMicrosoftLogin()
        if (microsoft) {
          const tokens = await api<Tokens>('/auth/microsoft/', {
            method: 'POST',
            body: { id_token: microsoft.idToken },
            auth: false,
          })
          tokenStorage.set(tokens)
          navigate(microsoft.returnTo, { replace: true })
        }
      } catch (loginError) {
        setError(loginError instanceof ApiError ? loginError.message : describeMicrosoftError(loginError))
        navigate('/', { replace: true })
      }

      if (!tokenStorage.get()) {
        becomeGuest()
        return
      }
      try {
        setUser(await api<User>('/users/me/'))
      } catch {
        becomeGuest()
      }
    }

    void restoreSession()
  }, [becomeGuest, navigate, setUser])

  useEffect(() => {
    window.addEventListener(SESSION_EXPIRED_EVENT, becomeGuest)
    return () => window.removeEventListener(SESSION_EXPIRED_EVENT, becomeGuest)
  }, [becomeGuest])

  const login = useCallback(async (returnTo = window.location.pathname) => {
    setError(null)
    try {
      await startMicrosoftLogin(returnTo)
    } catch (loginError) {
      setError(
        loginError instanceof ApiError && loginError.code === 'microsoft_not_configured'
          ? 'Вхід тимчасово недоступний.'
          : describeMicrosoftError(loginError),
      )
    }
  }, [])

  const logout = useCallback(async () => {
    const tokens = tokenStorage.get()
    becomeGuest()
    navigate('/')
    if (tokens) {
      // Blacklist the refresh token so it cannot be reused. If the request fails, the local session is already cleared.
      await api('/auth/logout/', { method: 'POST', body: { refresh: tokens.refresh }, auth: false }).catch(() => {})
    }
  }, [becomeGuest, navigate])

  const value = useMemo<AuthState>(
    () => ({ status, user, error, login, logout, setUser, dismissError: () => setError(null) }),
    [status, user, error, login, logout, setUser],
  )

  return <AuthContext value={value}>{children}</AuthContext>
}
