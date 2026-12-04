import type { PublicUser } from '../auth/context'

export type Condition = 'new' | 'used' | 'damaged'
export type LotStatus = 'active' | 'reserved' | 'sold' | 'archived'

export type Lot = {
  id: number
  user: number
  seller: PublicUser
  seller_name: string
  title: string
  price: string
  condition: Condition
  status: LotStatus
  description: string
  photos: string[]
}

export type LotPage = { count: number; next: string | null; previous: string | null; results: Lot[] }

export const CONDITIONS: { value: Condition; label: string }[] = [
  { value: 'new', label: 'Новий' },
  { value: 'used', label: 'Вживаний' },
  { value: 'damaged', label: 'Потребує ремонту' },
]

export const CONDITION_LABELS = Object.fromEntries(CONDITIONS.map((c) => [c.value, c.label])) as Record<Condition, string>

export const STATUS_LABELS: Record<LotStatus, string> = {
  active: 'Активний',
  reserved: 'Заброньовано',
  sold: 'Продано',
  archived: 'В архіві',
}

export const MAX_PHOTOS = 10
export const MAX_PHOTO_SIZE = 5 * 1024 * 1024
export const PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp']

const priceFormat = new Intl.NumberFormat('uk-UA', { maximumFractionDigits: 2 })

export function formatPrice(price: string) {
  const value = Number(price)
  return value === 0 ? 'Безкоштовно' : `${priceFormat.format(value)} ₴`
}
