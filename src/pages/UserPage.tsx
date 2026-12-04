import { useEffect, useState } from 'react'
import { Navigate, useParams } from 'react-router'

import { api, ApiError } from '../api/client'
import { useAuth, type PublicUser } from '../auth/context'
import { fullName, joinedFormat } from '../auth/user'
import { Avatar } from '../components/Avatar'
import { LotList } from '../components/LotList'
import { MicrosoftButton } from '../components/MicrosoftButton'
import { NotFoundPage } from './NotFoundPage'

type State = { status: 'loading' } | { status: 'ready'; user: PublicUser } | { status: 'missing' } | { status: 'error' }

function PublicProfile({ id }: { id: string }) {
  const [state, setState] = useState<State>({ status: 'loading' })

  useEffect(() => {
    let active = true
    api<PublicUser>(`/users/${id}/`)
      .then((user) => active && setState({ status: 'ready', user }))
      .catch((error) => {
        if (!active) return
        setState({ status: error instanceof ApiError && error.status === 404 ? 'missing' : 'error' })
      })
    // A quick switch to another profile must not show the previous answer.
    return () => {
      active = false
    }
  }, [id])

  if (state.status === 'loading') return <div className="container narrow loading">Завантаження…</div>
  if (state.status === 'missing') return <NotFoundPage />
  if (state.status === 'error') {
    return (
      <div className="container narrow">
        <div className="card empty">
          <h1>Не вдалося завантажити профіль</h1>
          <p>Спробуй оновити сторінку.</p>
        </div>
      </div>
    )
  }

  const { user } = state
  return (
    <div className="container narrow profile">
      <section className="card profile-head">
        <Avatar user={user} size="lg" />
        <div className="profile-info">
          <h1>{fullName(user)}</h1>
          <div className="profile-meta">
            <span className="badge">Студент НаУКМА</span>
            <span className="muted">З нами з {joinedFormat.format(new Date(user.date_joined))}</span>
          </div>
        </div>
      </section>
      <section className="profile-lots">
        <h2>Оголошення</h2>
        <LotList
          query={`user_id=${user.id}&status=active`}
          empty={<p className="card muted">Зараз у цього продавця немає активних оголошень.</p>}
        />
      </section>
    </div>
  )
}

export function UserPage() {
  const { id = '' } = useParams()
  const { status, user } = useAuth()

  if (!/^\d+$/.test(id)) return <NotFoundPage />
  if (status === 'loading') return <div className="container narrow loading">Завантаження…</div>

  if (!user) {
    return (
      <div className="container narrow">
        <div className="card empty">
          <h1>Профілі бачать лише свої</h1>
          <p>Увійди з університетським акаунтом, щоб переглянути цього продавця.</p>
          <MicrosoftButton returnTo={`/users/${id}`} />
        </div>
      </div>
    )
  }

  // Your own public page is your profile, where you can also edit it.
  if (String(user.id) === id) return <Navigate to="/profile" replace />

  return <PublicProfile key={id} id={id} />
}
