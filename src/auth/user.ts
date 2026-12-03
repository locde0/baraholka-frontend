import type { User } from './context'

export function initials(user: User) {
  const letters = `${user.first_name.charAt(0)}${user.last_name.charAt(0)}`.trim()
  return (letters || user.email.charAt(0)).toUpperCase()
}

export function fullName(user: User) {
  return `${user.first_name} ${user.last_name}`.trim() || user.email
}

export const ROLE_LABELS: Record<User['role'], string> = {
  user: 'Студент',
  admin: 'Адміністратор',
}
