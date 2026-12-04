import { useEffect, useState, useSyncExternalStore } from 'react'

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

export type Attention = { to_confirm: number; to_receive: number }

const NO_ATTENTION: Attention = { to_confirm: 0, to_receive: 0 }
const ATTENTION_POLL_MS = 30_000

let attention = NO_ATTENTION
const attentionListeners = new Set<() => void>()

function setAttention(next: Attention) {
  if (next.to_confirm === attention.to_confirm && next.to_receive === attention.to_receive) return
  attention = next
  attentionListeners.forEach((listener) => listener())
}

export function refreshAttention() {
  return api<Attention>('/orders/attention/')
    .then(setAttention)
    .catch(() => {})
}

export function useAttention() {
  return useSyncExternalStore(
    (listener) => {
      attentionListeners.add(listener)
      return () => attentionListeners.delete(listener)
    },
    () => attention,
  )
}

export function useAttentionPolling(enabled: boolean) {
  useEffect(() => {
    if (!enabled) return
    const refreshVisible = () => {
      if (document.visibilityState === 'visible') refreshAttention()
    }
    refreshAttention()
    const timer = setInterval(refreshVisible, ATTENTION_POLL_MS)
    document.addEventListener('visibilitychange', refreshVisible)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', refreshVisible)
      setAttention(NO_ATTENTION)
    }
  }, [enabled])
}
