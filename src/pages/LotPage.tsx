import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'

import { api, ApiError } from '../api/client'
import { useAuth, type User } from '../auth/context'
import { fullName } from '../auth/user'
import { Avatar } from '../components/Avatar'
import { MicrosoftButton } from '../components/MicrosoftButton'
import { CONDITION_LABELS, formatPrice, STATUS_LABELS, type Lot } from '../lots/lots'
import { notifyCartChanged, type CartItem } from '../lots/orders'
import { NotFoundPage } from './NotFoundPage'

type State = { status: 'loading' } | { status: 'ready'; lot: Lot } | { status: 'missing' } | { status: 'error' }

function Gallery({ lot }: { lot: Lot }) {
  const [index, setIndex] = useState(0)

  if (lot.photos.length === 0) {
    return (
      <div className="gallery">
        <div className="lot-cover gallery-main">
          <span>Без фото</span>
        </div>
      </div>
    )
  }

  return (
    <div className="gallery">
      <div className="lot-cover gallery-main">
        <img src={lot.photos[index]} alt={lot.title} />
      </div>
      {lot.photos.length > 1 && (
        <div className="gallery-thumbs">
          {lot.photos.map((photo, photoIndex) => (
            <button
              key={photo}
              type="button"
              className={`gallery-thumb${photoIndex === index ? ' is-active' : ''}`}
              onClick={() => setIndex(photoIndex)}
              aria-label={`Фото ${photoIndex + 1}`}
            >
              <img src={photo} alt="" />
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

function BuyBox({ lot, user }: { lot: Lot; user: User | null }) {
  const navigate = useNavigate()
  const [inCart, setInCart] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!user) return
    let active = true
    api<CartItem[]>('/cart/')
      .then((items) => active && setInCart(items.some((item) => item.lot_details.id === lot.id)))
      .catch(() => {})
    return () => {
      active = false
    }
  }, [user, lot.id])

  if (!user) {
    return (
      <div className="lot-buy">
        <p className="muted">Купувати можуть лише студенти НаУКМА.</p>
        <MicrosoftButton returnTo={`/lots/${lot.id}`} />
      </div>
    )
  }

  if (lot.status !== 'active') {
    return (
      <div className="lot-buy">
        <button type="button" className="btn btn-primary btn-lg" disabled>
          {STATUS_LABELS[lot.status]}
        </button>
      </div>
    )
  }

  async function run(action: () => Promise<void>) {
    setBusy(true)
    setError(null)
    try {
      await action()
    } catch (actionError) {
      setError(actionError instanceof ApiError ? actionError.message : 'Не вдалося виконати дію.')
    } finally {
      setBusy(false)
    }
  }

  function buy() {
    if (!window.confirm(`Забронювати «${lot.title}» за ${formatPrice(lot.price)}?`)) return
    return run(async () => {
      await api('/orders/', { method: 'POST', body: { lot_id: lot.id } })
      notifyCartChanged()
      navigate('/orders')
    })
  }

  function addToCart() {
    return run(async () => {
      await api('/cart/', { method: 'POST', body: { lot_id: lot.id } })
      setInCart(true)
      notifyCartChanged()
    })
  }

  return (
    <div className="lot-buy">
      <button type="button" className="btn btn-primary btn-lg" disabled={busy} onClick={buy}>
        Купити
      </button>
      {inCart ? (
        <Link to="/cart" className="btn btn-ghost">
          У кошику — перейти
        </Link>
      ) : (
        <button type="button" className="btn btn-ghost" disabled={busy} onClick={addToCart}>
          Додати в кошик
        </button>
      )}
      <p className="muted small">Лот забронюється за тобою, а продавець підтвердить угоду. Оплата і передача — при зустрічі.</p>
      {error && <p className="form-error">{error}</p>}
    </div>
  )
}

function OwnerActions({ lot, onChange }: { lot: Lot; onChange: (lot: Lot) => void }) {
  const navigate = useNavigate()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function run(action: () => Promise<void>) {
    setBusy(true)
    setError(null)
    try {
      await action()
    } catch (actionError) {
      setError(actionError instanceof ApiError ? actionError.message : 'Не вдалося виконати дію.')
    } finally {
      setBusy(false)
    }
  }

  function setStatus(status: 'active' | 'archived') {
    return run(async () => onChange(await api<Lot>(`/lots/${lot.id}/`, { method: 'PATCH', body: { status } })))
  }

  function remove() {
    if (!window.confirm(`Видалити «${lot.title}»? Це не можна скасувати.`)) return
    return run(async () => {
      await api(`/lots/${lot.id}/`, { method: 'DELETE' })
      navigate('/profile', { replace: true })
    })
  }

  if (lot.status === 'reserved' || lot.status === 'sold') {
    return (
      <div className="lot-owner">
        <p className="muted small">
          {lot.status === 'reserved' ? 'Лот заброньовано, редагувати його не можна.' : 'Лот продано.'}
        </p>
        <Link to="/orders?role=seller" className="btn btn-ghost btn-sm">
          Мої продажі
        </Link>
      </div>
    )
  }

  return (
    <div className="lot-owner">
      <p className="muted small">Це твоє оголошення</p>
      <div className="lot-owner-actions">
        <Link to={`/lots/${lot.id}/edit`} className="btn btn-ghost btn-sm">
          Редагувати
        </Link>
        {lot.status === 'active' && (
          <button type="button" className="btn btn-ghost btn-sm" disabled={busy} onClick={() => setStatus('archived')}>
            В архів
          </button>
        )}
        {lot.status === 'archived' && (
          <button type="button" className="btn btn-ghost btn-sm" disabled={busy} onClick={() => setStatus('active')}>
            Повернути в продаж
          </button>
        )}
        <button type="button" className="btn btn-danger btn-sm" disabled={busy} onClick={remove}>
          Видалити
        </button>
      </div>
      {error && <p className="form-error">{error}</p>}
    </div>
  )
}

function LotView({ id }: { id: string }) {
  const { user } = useAuth()
  const [state, setState] = useState<State>({ status: 'loading' })

  useEffect(() => {
    let active = true
    api<Lot>(`/lots/${id}/`)
      .then((lot) => active && setState({ status: 'ready', lot }))
      .catch((error) => {
        if (!active) return
        setState({ status: error instanceof ApiError && error.status === 404 ? 'missing' : 'error' })
      })
    return () => {
      active = false
    }
  }, [id])

  if (state.status === 'loading') return <div className="container loading">Завантаження…</div>
  if (state.status === 'missing') return <NotFoundPage />
  if (state.status === 'error') {
    return (
      <div className="container narrow">
        <div className="card empty">
          <h1>Не вдалося завантажити оголошення</h1>
          <p>Спробуй оновити сторінку.</p>
        </div>
      </div>
    )
  }

  const { lot } = state
  const isOwner = user?.id === lot.user

  return (
    <div className="container lot-page">
      <Gallery key={lot.id} lot={lot} />

      <div className="lot-side">
        <section className="card lot-info">
          <div className="lot-tags">
            <span className="chip">{CONDITION_LABELS[lot.condition]}</span>
            {lot.status !== 'active' && <span className="badge">{STATUS_LABELS[lot.status]}</span>}
          </div>
          <h1>{lot.title}</h1>
          <p className="lot-price">{formatPrice(lot.price)}</p>
          {isOwner ? (
            <OwnerActions lot={lot} onChange={(updated) => setState({ status: 'ready', lot: updated })} />
          ) : (
            <BuyBox lot={lot} user={user} />
          )}
        </section>

        {!isOwner && (
          <Link to={`/users/${lot.seller.id}`} className="card lot-seller">
            <Avatar user={lot.seller} />
            <div>
              <span className="muted small">Продавець</span>
              <strong>{fullName(lot.seller)}</strong>
            </div>
          </Link>
        )}

        <section className="card lot-description">
          <h2>Опис</h2>
          <p>{lot.description}</p>
        </section>
      </div>
    </div>
  )
}

export function LotPage() {
  const { id = '' } = useParams()
  if (!/^\d+$/.test(id)) return <NotFoundPage />
  return <LotView key={id} id={id} />
}
