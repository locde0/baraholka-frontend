import { createContext, useContext } from 'react'

export type User = {
  id: number
  email: string
  first_name: string
  last_name: string
  /** Signed S3 link that expires in an hour; a fresh one comes with every /users/me/ response. */
  avatar: string | null
  phone: string
  discord: string
  role: 'user' | 'admin'
  date_joined: string
}

/** Another student's card: what /users/{id}/ returns. */
export type PublicUser = Pick<User, 'id' | 'first_name' | 'last_name' | 'avatar' | 'date_joined'>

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
