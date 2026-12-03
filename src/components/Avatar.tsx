import type { PublicUser } from '../auth/context'
import { initials } from '../auth/user'

export function Avatar({ user, size = 'md' }: { user: PublicUser & { email?: string }; size?: 'md' | 'lg' }) {
  if (user.avatar) {
    return <img className={`avatar avatar-${size}`} src={user.avatar} alt="" />
  }
  return (
    <span className={`avatar avatar-${size}`} aria-hidden="true">
      {initials(user)}
    </span>
  )
}
