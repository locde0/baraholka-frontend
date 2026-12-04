import { useEffect, useState } from 'react'

import { api } from '../api/client'
import type { PublicUser } from '../auth/context'
import type { Lot } from './lots'

export type OrderStatus = 'pending' | 'confirmed' | 'completed' | 'cancelled'
export type Contacts = { email: string; phone: string; discord: string }

export type Order = {
  id: number
  lot: Lot
  buyer: PublicUser
  seller: PublicUser
  price: string
  status: OrderStatus
  cancelled_by: number | null
  contacts: Contacts | null
  created_at: string
  updated_at: string
}

export type OrderPage = { count: number; next: string | null; results: Order[] }
export type CartItem = { id: number; lot_details: Lot }
export type Checkout = { orders: Order[]; failed: { lot_id: number; detail: string }[] }

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  pending: 'Очікує підтвердження',
  confirmed: 'Підтверджено',
  completed: 'Завершено',
  cancelled: 'Скасовано',
}

const CART_CHANGED_EVENT = 'baraholka:cart-changed'

export function notifyCartChanged() {
  window.dispatchEvent(new Event(CART_CHANGED_EVENT))
}

export function useCartCount(enabled: boolean) {
  const [count, setCount] = useState(0)

  useEffect(() => {
    if (!enabled) return
    let active = true
    const load = () =>
      api<{ items_count: number }>('/cart/summary/')
        .then((summary) => active && setCount(summary.items_count))
        .catch(() => {})
    load()
    window.addEventListener(CART_CHANGED_EVENT, load)
    return () => {
      active = false
      window.removeEventListener(CART_CHANGED_EVENT, load)
    }
  }, [enabled])

  return enabled ? count : 0
}
