import { useEffect, useState } from 'react'

import { api, ApiError } from '../api/client'
import { useAuth, type User } from '../auth/context'
import { fullName, joinedFormat } from '../auth/user'
import { Avatar } from '../components/Avatar'
import { NotFoundPage } from './NotFoundPage'

type AdminUser = User & { is_active: boolean; is_superuser: boolean; last_login: string | null }
type Page = { count: number; next: string | null; results: AdminUser[] }
type Filter = 'all' | 'active' | 'blocked'

const FILTERS: { value: Filter; label: string }[] = [
  { value: 'all', label: 'Усі' },
  { value: 'active', label: 'Активні' },
  { value: 'blocked', label: 'Заблоковані' },
]

function query(search: string, filter: Filter, page: number) {
  const params = new URLSearchParams({ page: String(page) })
  if (search.trim()) params.set('search', search.trim())
  if (filter !== 'all') params.set('is_active', String(filter === 'active'))
  return `/admin/users/?${params}`
}

/** Waits until typing stops, so the search does not fire a request on every key press. */
function useDebounced<T>(value: T, delay = 300) {
  const [debounced, setDebounced] = useState(value)
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay)
    return () => clearTimeout(timer)
  }, [value, delay])
  return debounced
}

function UserRow({ user, me, onChange }: { user: AdminUser; me: User; onChange: (user: AdminUser) => void }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const locked = user.id === me.id || user.is_superuser

  async function update(changes: Partial<Pick<AdminUser, 'is_active' | 'role'>>, confirmText: string) {
    if (!window.confirm(confirmText)) return
    setBusy(true)
    setError(null)
    try {
      onChange(await api<AdminUser>(`/admin/users/${user.id}/`, { method: 'PATCH', body: changes }))
    } catch (updateError) {
      setError(updateError instanceof ApiError ? updateError.message : 'Не вдалося зберегти зміни.')
    } finally {
      setBusy(false)
    }
  }

  const name = fullName(user)
  return (
    <li className={`admin-row${user.is_active ? '' : ' is-blocked'}`}>
      <Avatar user={user} />
      <div className="admin-row-info">
        <div className="admin-row-name">
          <span>{name}</span>
          {user.role === 'admin' && <span className="badge">Адмін</span>}
          {!user.is_active && <span className="badge badge-danger">Заблоковано</span>}
        </div>
        <span className="muted">{user.email}</span>
        <span className="muted small">
          З нами з {joinedFormat.format(new Date(user.date_joined))}
          {user.last_login && ` · востаннє ${joinedFormat.format(new Date(user.last_login))}`}
        </span>
        {error && <span className="form-error">{error}</span>}
      </div>
      {locked ? (
        <span className="muted small">{user.id === me.id ? 'Це ти' : 'Суперкористувач'}</span>
      ) : (
        <div className="admin-row-actions">
          {user.role === 'admin' ? (
            <button type="button" className="btn btn-ghost btn-sm" disabled={busy}
              onClick={() => update({ role: 'user' }, `Зняти права адміністратора з ${name}?`)}>
              Зняти адміна
            </button>
          ) : (
            <button type="button" className="btn btn-ghost btn-sm" disabled={busy}
              onClick={() => update({ role: 'admin' }, `Зробити ${name} адміністратором?`)}>
              Зробити адміном
            </button>
          )}
          {user.is_active ? (
            <button type="button" className="btn btn-danger btn-sm" disabled={busy}
              onClick={() => update({ is_active: false }, `Заблокувати ${name}? Користувача одразу викине з усіх пристроїв.`)}>
              Заблокувати
            </button>
          ) : (
            <button type="button" className="btn btn-ghost btn-sm" disabled={busy}
              onClick={() => update({ is_active: true }, `Розблокувати ${name}?`)}>
              Розблокувати
            </button>
          )}
        </div>
      )}
    </li>
  )
}

function AdminUsers({ me }: { me: User }) {
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState<Filter>('all')
  const debouncedSearch = useDebounced(search)
  const [users, setUsers] = useState<AdminUser[]>([])
  const [count, setCount] = useState(0)
  const [page, setPage] = useState(1)
  const [hasMore, setHasMore] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    api<Page>(query(debouncedSearch, filter, page))
      .then((data) => {
        if (!active) return
        setUsers((previous) => (page === 1 ? data.results : [...previous, ...data.results]))
        setCount(data.count)
        setHasMore(Boolean(data.next))
        setError(null)
      })
      .catch(() => active && setError('Не вдалося завантажити користувачів.'))
      .finally(() => active && setLoading(false))
    return () => {
      active = false
    }
  }, [debouncedSearch, filter, page])

  function restart(apply: () => void) {
    apply()
    setPage(1)
    setLoading(true)
  }

  function replace(updated: AdminUser) {
    setUsers((list) => list.map((user) => (user.id === updated.id ? updated : user)))
  }

  return (
    <div className="container admin">
      <div className="admin-head">
        <div>
          <p className="eyebrow">Адмінка</p>
          <h1>Користувачі</h1>
        </div>
        <span className="muted">{loading && page === 1 ? 'Завантаження…' : `Знайдено: ${count}`}</span>
      </div>

      <div className="card admin-toolbar">
        <input
          className="input"
          type="search"
          placeholder="Пошук за ім'ям або email"
          value={search}
          onChange={(event) => restart(() => setSearch(event.target.value))}
        />
        <div className="segmented" role="group" aria-label="Фільтр">
          {FILTERS.map((option) => (
            <button
              key={option.value}
              type="button"
              className={filter === option.value ? 'is-active' : ''}
              onClick={() => restart(() => setFilter(option.value))}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>

      {error && <p className="form-error">{error}</p>}

      <ul className="card admin-list">
        {users.map((user) => (
          <UserRow key={user.id} user={user} me={me} onChange={replace} />
        ))}
        {!loading && users.length === 0 && <li className="admin-empty muted">Нікого не знайдено.</li>}
      </ul>

      {hasMore && (
        <button
          type="button"
          className="btn btn-ghost admin-more"
          disabled={loading}
          onClick={() => {
            setLoading(true)
            setPage(page + 1)
          }}
        >
          {loading ? 'Завантаження…' : 'Показати ще'}
        </button>
      )}
    </div>
  )
}

export function AdminUsersPage() {
  const { status, user } = useAuth()

  if (status === 'loading') return <div className="container narrow loading">Завантаження…</div>
  // For everyone else the page simply does not exist; the API refuses them anyway.
  if (user?.role !== 'admin') return <NotFoundPage />
  return <AdminUsers me={user} />
}
