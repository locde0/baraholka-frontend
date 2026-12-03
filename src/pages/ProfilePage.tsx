import { useRef, useState, type ChangeEvent, type FormEvent } from 'react'

import { api, ApiError } from '../api/client'
import { useAuth, type User } from '../auth/context'
import { fullName, ROLE_LABELS } from '../auth/user'
import { Avatar } from '../components/Avatar'
import { MicrosoftButton } from '../components/MicrosoftButton'

const dateFormat = new Intl.DateTimeFormat('uk-UA', { day: 'numeric', month: 'long', year: 'numeric' })

const MAX_AVATAR_SIZE = 5 * 1024 * 1024

function errorText(error: unknown, fallback: string) {
  return error instanceof ApiError ? error.message : fallback
}

function AvatarEditor({ user }: { user: User }) {
  const { setUser } = useAuth()
  const input = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function run(action: () => Promise<void>, fallback: string) {
    setBusy(true)
    setError(null)
    try {
      await action()
    } catch (actionError) {
      setError(errorText(actionError, fallback))
    } finally {
      setBusy(false)
    }
  }

  function handleFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = '' // Lets the same file be picked again after an error.
    if (!file) return
    if (file.size > MAX_AVATAR_SIZE) {
      setError('Фото завелике: максимум 5 МБ.')
      return
    }
    const form = new FormData()
    form.append('avatar', file)
    void run(async () => setUser(await api<User>('/users/me/avatar/', { method: 'PUT', body: form })),
      'Не вдалося завантажити фото.')
  }

  function handleRemove() {
    void run(async () => {
      await api('/users/me/avatar/', { method: 'DELETE' })
      setUser({ ...user, avatar: null })
    }, 'Не вдалося прибрати фото.')
  }

  return (
    <div className="avatar-editor">
      <Avatar user={user} size="lg" />
      <div className="avatar-actions">
        <button type="button" className="link-button" onClick={() => input.current?.click()} disabled={busy}>
          {busy ? 'Зачекай…' : user.avatar ? 'Змінити фото' : 'Додати фото'}
        </button>
        {user.avatar && !busy && (
          <button type="button" className="link-button muted" onClick={handleRemove}>
            Прибрати
          </button>
        )}
      </div>
      <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={handleFile} />
      {error && <p className="form-error">{error}</p>}
    </div>
  )
}

type ProfileFields = Pick<User, 'first_name' | 'last_name' | 'phone' | 'discord'>

function ProfileForm({ user }: { user: User }) {
  const { setUser } = useAuth()
  const [fields, setFields] = useState<ProfileFields>({
    first_name: user.first_name,
    last_name: user.last_name,
    phone: user.phone,
    discord: user.discord,
  })
  const [state, setState] = useState<'idle' | 'saving' | 'saved'>('idle')
  const [error, setError] = useState<ApiError | string | null>(null)

  const trimmed = Object.fromEntries(
    Object.entries(fields).map(([key, value]) => [key, value.trim()]),
  ) as ProfileFields
  const changed = (Object.keys(trimmed) as (keyof ProfileFields)[]).some((key) => trimmed[key] !== user[key])

  function bind(key: keyof ProfileFields) {
    return {
      value: fields[key],
      onChange: (event: ChangeEvent<HTMLInputElement>) => {
        setFields({ ...fields, [key]: event.target.value })
        setState('idle')
      },
    }
  }

  const fieldError = (key: keyof ProfileFields) => (error instanceof ApiError ? error.fieldError(key) : undefined)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setState('saving')
    setError(null)
    try {
      setUser(await api<User>('/users/me/', { method: 'PATCH', body: trimmed }))
      setState('saved')
    } catch (saveError) {
      setError(saveError instanceof ApiError ? saveError : 'Не вдалося зберегти зміни.')
      setState('idle')
    }
  }

  return (
    <form className="card form" onSubmit={handleSubmit}>
      <h2>Як тебе звати</h2>
      <div className="form-row">
        <label className="field">
          <span>Ім'я</span>
          <input {...bind('first_name')} maxLength={150} required />
        </label>
        <label className="field">
          <span>Прізвище</span>
          <input {...bind('last_name')} maxLength={150} />
        </label>
      </div>

      <div className="form-section">
        <h2>Як з тобою зв'язатися</h2>
        <p className="muted">Бачитимуть ті, з ким у тебе угода. Заповни хоча б одне.</p>
      </div>
      <div className="form-row">
        <label className="field">
          <span>Телефон</span>
          <input {...bind('phone')} type="tel" placeholder="+380 67 123 45 67" maxLength={20} autoComplete="tel" />
          {fieldError('phone') && <small className="form-error">{fieldError('phone')}</small>}
        </label>
        <label className="field">
          <span>Discord</span>
          <input
            {...bind('discord')}
            placeholder="нікнейм, напр. ivan.petrenko"
            maxLength={33}
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
          />
          {fieldError('discord') && (
            <small className="form-error">Нікнейм Discord: 2–32 символи, малі латинські літери, цифри, _ або крапка.</small>
          )}
        </label>
      </div>

      {typeof error === 'string' && <p className="form-error">{error}</p>}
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
        <AvatarEditor user={user} />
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
