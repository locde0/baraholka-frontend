import type { User } from '../auth/context'
import { initials } from '../auth/user'

export function Avatar({ user, size = 'md' }: { user: User; size?: 'md' | 'lg' }) {
  return (
    <span className={`avatar avatar-${size}`} aria-hidden="true">
      {initials(user)}
    </span>
  )
}
