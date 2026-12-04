import { useEffect, useState, type ReactNode } from 'react'

import { api } from '../api/client'
import type { Lot, LotPage } from '../lots/lots'
import { LotCard } from './LotCard'

export function LotList({ query, empty }: { query: string; empty: ReactNode }) {
  const [lots, setLots] = useState<Lot[]>([])
  const [page, setPage] = useState(1)
  const [hasMore, setHasMore] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)

  useEffect(() => {
    let active = true
    const params = new URLSearchParams(query)
    params.set('page', String(page))
    api<LotPage>(`/lots/?${params}`)
      .then((data) => {
        if (!active) return
        setLots((previous) => (page === 1 ? data.results : [...previous, ...data.results]))
        setHasMore(Boolean(data.next))
        setError(false)
      })
      .catch(() => active && setError(true))
      .finally(() => active && setLoading(false))
    return () => {
      active = false
    }
  }, [query, page])

  if (error && lots.length === 0) return <p className="form-error">Не вдалося завантажити оголошення.</p>
  if (loading && lots.length === 0) return <p className="loading">Завантаження…</p>
  if (lots.length === 0) return <>{empty}</>

  return (
    <div className="lot-list">
      <div className="lot-grid">
        {lots.map((lot) => (
          <LotCard key={lot.id} lot={lot} />
        ))}
      </div>
      {hasMore && (
        <button
          type="button"
          className="btn btn-ghost"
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
