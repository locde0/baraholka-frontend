import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router'

import { api, ApiError } from '../api/client'
import { useAuth, type User } from '../auth/context'
import { fullName, joinedFormat } from '../auth/user'
import { LotCover } from '../components/LotCard'
import { MicrosoftButton } from '../components/MicrosoftButton'
import { formatPrice } from '../lots/lots'
import {
  ORDER_STATUS_LABELS,
  refreshAttention,
  useAttention,
  type Order,
  type OrderPage,
  type OrderStatus,
} from '../lots/orders'

type Role = 'buyer' | 'seller'
type Action = 'confirm' | 'complete' | 'cancel'

const ROLES: { value: Role; label: string }[] = [
  { value: 'buyer', label: 'Покупки' },
  { value: 'seller', label: 'Продажі' },
]

const STATUS_BADGES: Record<OrderStatus, string> = {
  pending: 'badge',
  confirmed: 'badge',
  completed: 'badge badge-success',
  cancelled: 'badge badge-muted',
}

const CONFIRM_TEXT: Partial<Record<Action, string>> = {
  complete: 'Підтвердити, що ти отримав(-ла) річ? Після цього лот стане проданим.',
  cancel: 'Скасувати замовлення? Лот повернеться в продаж.',
}

function statusHint(order: Order, role: Role, me: User) {
  if (order.status === 'pending') {
    return role === 'buyer' ? 'Чекаємо, поки продавець підтвердить.' : 'Новий запит: підтверди або відхили.'
  }
  if (order.status === 'confirmed') {
    return role === 'buyer'
      ? 'Домовтеся про зустріч. Коли забереш річ, натисни «Отримав».'
      : 'Домовтеся про зустріч. Покупець закриє угоду, коли забере річ.'
  }
  if (order.status === 'completed') return 'Угоду завершено.'
  if (order.cancelled_by === me.id) return 'Ти скасував(-ла) це замовлення.'
  return role === 'buyer' ? 'Продавець скасував замовлення.' : 'Покупець скасував замовлення.'
}

function OrderActions({ order, role, onChange }: { order: Order; role: Role; onChange: (order: Order) => void }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function run(action: Action) {
    const text = CONFIRM_TEXT[action]
    if (text && !window.confirm(text)) return
    setBusy(true)
    setError(null)
    try {
      onChange(await api<Order>(`/orders/${order.id}/${action}/`, { method: 'POST' }))
      refreshAttention()
    } catch (actionError) {
      setError(actionError instanceof ApiError ? actionError.message : 'Не вдалося виконати дію.')
    } finally {
      setBusy(false)
    }
  }

  const buttons: { action: Action; label: string; className: string }[] = []
  if (role === 'seller' && order.status === 'pending') {
    buttons.push({ action: 'confirm', label: 'Підтвердити', className: 'btn-primary' })
    buttons.push({ action: 'cancel', label: 'Відхилити', className: 'btn-danger' })
  }
  if (role === 'buyer' && order.status === 'confirmed') {
    buttons.push({ action: 'complete', label: 'Отримав', className: 'btn-primary' })
  }
  if (order.status === 'confirmed' || (role === 'buyer' && order.status === 'pending')) {
    buttons.push({ action: 'cancel', label: 'Скасувати', className: 'btn-danger' })
  }
  if (buttons.length === 0) return null

  return (
    <div className="order-actions">
      {buttons.map((button) => (
        <button
          key={button.label}
          type="button"
          className={`btn btn-sm ${button.className}`}
          disabled={busy}
          onClick={() => run(button.action)}
        >
          {button.label}
        </button>
      ))}
      {error && <span className="form-error">{error}</span>}
    </div>
  )
}

function OrderRow({ order, role, me, onChange }: { order: Order; role: Role; me: User; onChange: (order: Order) => void }) {
  const other = role === 'buyer' ? order.seller : order.buyer
  const { contacts } = order

  return (
    <li className={`order-row${order.status === 'cancelled' ? ' is-muted' : ''}`}>
      <Link to={`/lots/${order.lot.id}`} className="order-cover">
        <LotCover lot={order.lot} />
      </Link>
      <div className="order-info">
        <div className="lot-tags">
          <span className={STATUS_BADGES[order.status]}>{ORDER_STATUS_LABELS[order.status]}</span>
          <span className="muted small">{joinedFormat.format(new Date(order.created_at))}</span>
        </div>
        <Link to={`/lots/${order.lot.id}`} className="order-title">
          {order.lot.title}
        </Link>
        <span className="order-price">{formatPrice(order.price)}</span>
        <span className="small">
          {role === 'buyer' ? 'Продавець' : 'Покупець'}: <Link to={`/users/${other.id}`}>{fullName(other)}</Link>
        </span>
        <span className="muted small">{statusHint(order, role, me)}</span>
        {contacts && (
          <div className="order-contacts">
            <a href={`mailto:${contacts.email}`}>{contacts.email}</a>
            {contacts.phone && <a href={`tel:${contacts.phone.replace(/[^\d+]/g, '')}`}>{contacts.phone}</a>}
            {contacts.discord && <span>Discord: {contacts.discord}</span>}
          </div>
        )}
        <OrderActions order={order} role={role} onChange={onChange} />
      </div>
    </li>
  )
}

function OrderList({ role, me }: { role: Role; me: User }) {
  const [orders, setOrders] = useState<Order[]>([])
  const [page, setPage] = useState(1)
  const [hasMore, setHasMore] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)

  useEffect(() => {
    let active = true
    api<OrderPage>(`/orders/?role=${role}&page=${page}`)
      .then((data) => {
        if (!active) return
        setOrders((previous) => (page === 1 ? data.results : [...previous, ...data.results]))
        setHasMore(Boolean(data.next))
        setError(false)
      })
      .catch(() => active && setError(true))
      .finally(() => active && setLoading(false))
    return () => {
      active = false
    }
  }, [role, page])

  function replace(updated: Order) {
    setOrders((list) => list.map((order) => (order.id === updated.id ? updated : order)))
  }

  if (error && orders.length === 0) return <p className="form-error">Не вдалося завантажити замовлення.</p>
  if (loading && orders.length === 0) return <p className="loading">Завантаження…</p>
  if (orders.length === 0) {
    return (
      <div className="card empty">
        {role === 'buyer' ? (
          <>
            <h2>Покупок ще немає</h2>
            <p>Знайди щось у каталозі й натисни «Купити».</p>
            <Link to="/" className="btn btn-primary">
              До оголошень
            </Link>
          </>
        ) : (
          <>
            <h2>Продажів ще немає</h2>
            <p>Коли хтось купить твою річ, запит з'явиться тут.</p>
          </>
        )}
      </div>
    )
  }

  return (
    <>
      <ul className="card order-list">
        {orders.map((order) => (
          <OrderRow key={order.id} order={order} role={role} me={me} onChange={replace} />
        ))}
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
    </>
  )
}

export function OrdersPage() {
  const { status, user } = useAuth()
  const [params, setParams] = useSearchParams()
  const role: Role = params.get('role') === 'seller' ? 'seller' : 'buyer'
  const attention = useAttention()
  const waitingFor: Record<Role, number> = { buyer: attention.to_receive, seller: attention.to_confirm }

  if (status === 'loading') return <div className="container narrow loading">Завантаження…</div>
  if (!user) {
    return (
      <div className="container narrow">
        <div className="card empty">
          <h1>Замовлення доступні після входу</h1>
          <p>Увійди з університетським акаунтом, щоб бачити свої покупки й продажі.</p>
          <MicrosoftButton returnTo="/orders" />
        </div>
      </div>
    )
  }

  return (
    <div className="container narrow cart">
      <div className="profile-lots-head">
        <h1>Замовлення</h1>
        <div className="segmented" role="group" aria-label="Тип замовлень">
          {ROLES.map((option) => (
            <button
              key={option.value}
              type="button"
              className={role === option.value ? 'is-active' : ''}
              onClick={() => setParams(option.value === 'buyer' ? {} : { role: option.value })}
            >
              {option.label}
              {waitingFor[option.value] > 0 && <span className="tab-count">{waitingFor[option.value]}</span>}
            </button>
          ))}
        </div>
      </div>
      <OrderList key={`${role}:${attention.to_confirm}:${attention.to_receive}`} role={role} me={user} />
    </div>
  )
}
