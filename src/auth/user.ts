import type { PublicUser, User } from './context'

type Person = PublicUser & { email?: string }

export function initials(user: Person) {
  const letters = `${user.first_name.charAt(0)}${user.last_name.charAt(0)}`.trim()
  return (letters || user.email?.charAt(0) || '?').toUpperCase()
}

export function fullName(user: Person) {
  return `${user.first_name} ${user.last_name}`.trim() || user.email || 'Студент НаУКМА'
}

export const joinedFormat = new Intl.DateTimeFormat('uk-UA', { day: 'numeric', month: 'long', year: 'numeric' })

export const ROLE_LABELS: Record<User['role'], string> = {
  user: 'Студент',
  admin: 'Адміністратор',
}
