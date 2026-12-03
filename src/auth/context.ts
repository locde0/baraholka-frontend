import { createContext, useContext } from 'react'

export type User = {
  id: number
  email: string
  first_name: string
  last_name: string
  role: 'user' | 'admin'
  date_joined: string
}

export type AuthState = {
  status: 'loading' | 'guest' | 'authenticated'
  user: User | null
  error: string | null
  login: (returnTo?: string) => Promise<void>
  logout: () => Promise<void>
  setUser: (user: User) => void
  dismissError: () => void
}

export const AuthContext = createContext<AuthState | null>(null)

export function useAuth(): AuthState {
  const auth = useContext(AuthContext)
  if (!auth) throw new Error('useAuth must be used inside AuthProvider')
  return auth
}
