import { useState, type FormEvent } from 'react'

import { api, ApiError } from '../api/client'
import { useAuth, type User } from '../auth/context'
import { fullName, ROLE_LABELS } from '../auth/user'
import { Avatar } from '../components/Avatar'
import { MicrosoftButton } from '../components/MicrosoftButton'

const dateFormat = new Intl.DateTimeFormat('uk-UA', { day: 'numeric', month: 'long', year: 'numeric' })

function ProfileForm({ user }: { user: User }) {
  const { setUser } = useAuth()
  const [firstName, setFirstName] = useState(user.first_name)
  const [lastName, setLastName] = useState(user.last_name)
  const [state, setState] = useState<'idle' | 'saving' | 'saved'>('idle')
  const [error, setError] = useState<string | null>(null)

  const changed = firstName.trim() !== user.first_name || lastName.trim() !== user.last_name

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setState('saving')
    setError(null)
    try {
      const updated = await api<User>('/users/me/', {
        method: 'PATCH',
        body: { first_name: firstName.trim(), last_name: lastName.trim() },
      })
      setUser(updated)
      setState('saved')
    } catch (saveError) {
      setError(saveError instanceof ApiError ? saveError.message : 'Не вдалося зберегти зміни.')
      setState('idle')
    }
  }

  return (
    <form className="card form" onSubmit={handleSubmit}>
      <h2>Як тебе звати</h2>
      <div className="form-row">
        <label className="field">
          <span>Ім'я</span>
          <input
            value={firstName}
            onChange={(event) => {
              setFirstName(event.target.value)
              setState('idle')
            }}
            maxLength={150}
            required
          />
        </label>
        <label className="field">
          <span>Прізвище</span>
          <input
            value={lastName}
            onChange={(event) => {
              setLastName(event.target.value)
              setState('idle')
            }}
            maxLength={150}
          />
        </label>
      </div>
      {error && <p className="form-error">{error}</p>}
      <div className="form-actions">
        <button type="submit" className="btn btn-primary" disabled={!changed || state === 'saving'}>
          {state === 'saving' ? 'Зберігаємо…' : 'Зберегти'}
        </button>
        {state === 'saved' && <span className="form-success">Збережено</span>}
      </div>
    </form>
  )
}

export function ProfilePage() {
  const { status, user, logout } = useAuth()

  if (status === 'loading') {
    return <div className="container narrow loading">Завантаження…</div>
  }

  if (!user) {
    return (
      <div className="container narrow">
        <div className="card empty">
          <h1>Профіль доступний після входу</h1>
          <p>Увійди з університетським акаунтом, щоб бачити свій профіль.</p>
          <MicrosoftButton returnTo="/profile" />
        </div>
      </div>
    )
  }

  return (
    <div className="container narrow profile">
      <section className="card profile-head">
        <Avatar user={user} size="lg" />
        <div className="profile-info">
          <h1>{fullName(user)}</h1>
          <p className="muted">{user.email}</p>
          <div className="profile-meta">
            <span className="badge">{ROLE_LABELS[user.role]}</span>
            <span className="muted">З нами з {dateFormat.format(new Date(user.date_joined))}</span>
          </div>
        </div>
        <button type="button" className="btn btn-ghost" onClick={logout}>
          Вийти
        </button>
      </section>

      <ProfileForm key={user.id} user={user} />
    </div>
  )
}
