import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router'

import { api, ApiError } from '../api/client'
import { useAuth } from '../auth/context'
import { LotCover } from '../components/LotCard'
import { MicrosoftButton } from '../components/MicrosoftButton'
import { CONDITION_LABELS, formatPrice, STATUS_LABELS } from '../lots/lots'
import { notifyCartChanged, type CartItem, type Checkout } from '../lots/orders'

function Cart() {
  const navigate = useNavigate()
  const [items, setItems] = useState<CartItem[] | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [failed, setFailed] = useState<Checkout['failed']>([])
  const [ordered, setOrdered] = useState(0)

  useEffect(() => {
    let active = true
    api<CartItem[]>('/cart/')
      .then((data) => active && setItems(data))
      .catch(() => active && setError('Не вдалося завантажити кошик.'))
    return () => {
      active = false
    }
  }, [])

  async function remove(item: CartItem) {
    setError(null)
    try {
      await api(`/cart/${item.id}/`, { method: 'DELETE' })
      setItems((list) => list?.filter((entry) => entry.id !== item.id) ?? null)
      notifyCartChanged()
    } catch (removeError) {
      setError(removeError instanceof ApiError ? removeError.message : 'Не вдалося прибрати лот.')
    }
  }

  async function checkout() {
    setBusy(true)
    setError(null)
    try {
      const result = await api<Checkout>('/orders/checkout/', { method: 'POST' })
      notifyCartChanged()
      if (result.failed.length === 0) {
        navigate('/orders')
        return
      }
      setFailed(result.failed)
      setOrdered(result.orders.length)
      setItems(await api<CartItem[]>('/cart/'))
    } catch (checkoutError) {
      setError(checkoutError instanceof ApiError ? checkoutError.message : 'Не вдалося оформити замовлення.')
    } finally {
      setBusy(false)
    }
  }

  if (items === null) {
    return <div className="container narrow">{error ? <p className="form-error">{error}</p> : <p className="loading">Завантаження…</p>}</div>
  }

  const available = items.filter((item) => item.lot_details.status === 'active')
  const total = available.reduce((sum, item) => sum + Number(item.lot_details.price), 0)
  const failedText = (lotId: number) => failed.find((entry) => entry.lot_id === lotId)?.detail

  return (
    <div className="container narrow cart">
      <h1>Кошик</h1>

      {items.length === 0 ? (
        <div className="card empty">
          <h2>У кошику порожньо</h2>
          <p>Додавай речі з каталогу, щоб оформити їх разом.</p>
          <Link to="/" className="btn btn-primary">
            До оголошень
          </Link>
        </div>
      ) : (
        <>
          <ul className="card order-list">
            {items.map((item) => {
              const lot = item.lot_details
              const unavailable = lot.status !== 'active'
              return (
                <li key={item.id} className={`order-row${unavailable ? ' is-muted' : ''}`}>
                  <Link to={`/lots/${lot.id}`} className="order-cover">
                    <LotCover lot={lot} />
                  </Link>
                  <div className="order-info">
                    <Link to={`/lots/${lot.id}`} className="order-title">
                      {lot.title}
                    </Link>
                    <span className="order-price">{formatPrice(lot.price)}</span>
                    <div className="lot-tags">
                      <span className="chip">{CONDITION_LABELS[lot.condition]}</span>
                      {unavailable && <span className="badge badge-danger">{STATUS_LABELS[lot.status]}</span>}
                    </div>
                    {failedText(lot.id) && <span className="form-error">{failedText(lot.id)}</span>}
                  </div>
                  <button type="button" className="btn btn-ghost btn-sm" onClick={() => remove(item)}>
                    Прибрати
                  </button>
                </li>
              )
            })}
          </ul>

          <div className="card cart-summary">
            {available.length > 0 ? (
              <div>
                <span className="muted small">Разом за {available.length} шт.</span>
                <strong className="order-price">{formatPrice(String(total))}</strong>
              </div>
            ) : (
              <span className="muted">Немає доступних лотів</span>
            )}
            <button type="button" className="btn btn-primary btn-lg" disabled={busy || available.length === 0} onClick={checkout}>
              {busy ? 'Оформлення…' : 'Оформити'}
            </button>
          </div>
          <p className="muted small">
            На кожну річ створиться окреме замовлення: продавці підтверджують їх окремо, а оплата і передача — при зустрічі.
          </p>
          {ordered > 0 && (
            <p className="form-success">
              Оформлено замовлень: {ordered}. <Link to="/orders">Перейти до замовлень</Link>
            </p>
          )}
          {error && <p className="form-error">{error}</p>}
        </>
      )}
    </div>
  )
}

export function CartPage() {
  const { status, user } = useAuth()

  if (status === 'loading') return <div className="container narrow loading">Завантаження…</div>
  if (!user) {
    return (
      <div className="container narrow">
        <div className="card empty">
          <h1>Кошик доступний після входу</h1>
          <p>Увійди з університетським акаунтом, щоб збирати речі в кошик.</p>
          <MicrosoftButton returnTo="/cart" />
        </div>
      </div>
    )
  }
  return <Cart key={user.id} />
}
