import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useNavigate, useParams } from 'react-router'

import { api, ApiError } from '../api/client'
import { useAuth, type User } from '../auth/context'
import { MicrosoftButton } from '../components/MicrosoftButton'
import { CONDITIONS, MAX_PHOTO_SIZE, MAX_PHOTOS, PHOTO_TYPES, type Condition, type Lot } from '../lots/lots'
import { NotFoundPage } from './NotFoundPage'

type Draft = { title: string; description: string; price: string; condition: Condition; photos: string[] }
type Field = keyof Draft

const EMPTY_DRAFT: Draft = { title: '', description: '', price: '', condition: 'used', photos: [] }

function PhotoPicker({ photos, onChange }: { photos: string[]; onChange: (photos: string[]) => void }) {
  const input = useRef<HTMLInputElement>(null)
  const [uploading, setUploading] = useState(0)
  const [error, setError] = useState<string | null>(null)

  async function upload(files: File[]) {
    setError(null)
    const room = MAX_PHOTOS - photos.length
    if (files.length > room) setError(`Можна додати ще ${room} фото.`)

    let current = photos
    const queue = files.slice(0, room)
    setUploading(queue.length)
    for (const file of queue) {
      if (!PHOTO_TYPES.includes(file.type)) {
        setError('Підтримуються лише JPEG, PNG та WebP.')
      } else if (file.size > MAX_PHOTO_SIZE) {
        setError(`«${file.name}» більший за 5 МБ.`)
      } else {
        const form = new FormData()
        form.append('image', file)
        try {
          const { url } = await api<{ url: string }>('/lots/upload-photo/', { method: 'POST', body: form })
          current = [...current, url]
          onChange(current)
        } catch (uploadError) {
          setError(uploadError instanceof ApiError ? uploadError.message : 'Не вдалося завантажити фото.')
        }
      }
      setUploading((left) => left - 1)
    }
  }

  function makeCover(index: number) {
    onChange([photos[index], ...photos.filter((_, photoIndex) => photoIndex !== index)])
  }

  return (
    <div className="field">
      <span>
        Фото <span className="muted small">· до {MAX_PHOTOS}, перше буде обкладинкою</span>
      </span>
      <div className="photo-grid">
        {photos.map((photo, index) => (
          <div key={photo} className="photo-item">
            <img src={photo} alt="" />
            {index === 0 ? (
              <span className="photo-cover">Обкладинка</span>
            ) : (
              <button type="button" className="photo-cover photo-cover-button" onClick={() => makeCover(index)}>
                Зробити обкладинкою
              </button>
            )}
            <button
              type="button"
              className="photo-remove"
              aria-label="Прибрати фото"
              onClick={() => onChange(photos.filter((_, photoIndex) => photoIndex !== index))}
            >
              ×
            </button>
          </div>
        ))}
        {photos.length < MAX_PHOTOS && (
          <button type="button" className="photo-add" disabled={uploading > 0} onClick={() => input.current?.click()}>
            {uploading > 0 ? 'Завантаження…' : '+ Додати фото'}
          </button>
        )}
      </div>
      <input
        ref={input}
        type="file"
        accept={PHOTO_TYPES.join(',')}
        multiple
        hidden
        onChange={(event) => {
          upload(Array.from(event.target.files ?? []))
          event.target.value = ''
        }}
      />
      {error && <span className="form-error">{error}</span>}
    </div>
  )
}

function LotForm({ lot }: { lot?: Lot }) {
  const navigate = useNavigate()
  const [draft, setDraft] = useState<Draft>(
    lot
      ? { title: lot.title, description: lot.description, price: lot.price, condition: lot.condition, photos: lot.photos }
      : EMPTY_DRAFT,
  )
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<ApiError | null>(null)

  function set<K extends Field>(field: K, value: Draft[K]) {
    setDraft((current) => ({ ...current, [field]: value }))
  }

  async function submit(event: FormEvent) {
    event.preventDefault()
    setSaving(true)
    setError(null)
    const body = { ...draft, title: draft.title.trim(), description: draft.description.trim(), price: draft.price || '0' }
    try {
      const saved = lot
        ? await api<Lot>(`/lots/${lot.id}/`, { method: 'PATCH', body })
        : await api<Lot>('/lots/', { method: 'POST', body })
      navigate(`/lots/${saved.id}`, { replace: Boolean(lot) })
    } catch (submitError) {
      setError(submitError instanceof ApiError ? submitError : new ApiError(0, null))
      setSaving(false)
    }
  }

  const fieldError = (field: Field) => error?.fieldError(field)
  const otherError = error && !(['title', 'description', 'price', 'condition', 'photos'] as Field[]).some(fieldError)

  return (
    <div className="container narrow">
      <form className="card form" onSubmit={submit}>
        <div>
          <p className="eyebrow">{lot ? 'Редагування' : 'Нове оголошення'}</p>
          <h1 className="form-title">{lot ? lot.title : 'Що продаєш?'}</h1>
        </div>

        <label className="field">
          Назва
          <input
            required
            maxLength={120}
            value={draft.title}
            placeholder="Наприклад, підручник з матаналізу"
            onChange={(event) => set('title', event.target.value)}
          />
          {fieldError('title') && <span className="form-error">{fieldError('title')}</span>}
        </label>

        <label className="field">
          Опис
          <textarea
            required
            rows={5}
            value={draft.description}
            placeholder="Стан, комплектація, де можна забрати"
            onChange={(event) => set('description', event.target.value)}
          />
          {fieldError('description') && <span className="form-error">{fieldError('description')}</span>}
        </label>

        <div className="form-row">
          <label className="field">
            Ціна, ₴
            <input
              type="number"
              min="0"
              step="0.01"
              inputMode="decimal"
              value={draft.price}
              placeholder="0 — віддам безкоштовно"
              onChange={(event) => set('price', event.target.value)}
            />
            {fieldError('price') && <span className="form-error">{fieldError('price')}</span>}
          </label>

          <div className="field">
            Стан
            <div className="segmented" role="group" aria-label="Стан">
              {CONDITIONS.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  className={draft.condition === option.value ? 'is-active' : ''}
                  onClick={() => set('condition', option.value)}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <PhotoPicker photos={draft.photos} onChange={(photos) => set('photos', photos)} />
        {fieldError('photos') && <span className="form-error">{fieldError('photos')}</span>}

        <div className="form-actions">
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? 'Збереження…' : lot ? 'Зберегти' : 'Опублікувати'}
          </button>
          <button type="button" className="btn btn-ghost" onClick={() => navigate(-1)}>
            Скасувати
          </button>
          {otherError && <span className="form-error">{error.message}</span>}
        </div>
      </form>
    </div>
  )
}

function EditLot({ id, user }: { id: string; user: User }) {
  const [lot, setLot] = useState<Lot | null | undefined>(undefined)

  useEffect(() => {
    let active = true
    api<Lot>(`/lots/${id}/`)
      .then((data) => active && setLot(data))
      .catch(() => active && setLot(null))
    return () => {
      active = false
    }
  }, [id])

  if (lot === undefined) return <div className="container narrow loading">Завантаження…</div>
  if (lot === null || lot.user !== user.id) return <NotFoundPage />
  return <LotForm lot={lot} />
}

export function LotFormPage() {
  const { id } = useParams()
  const { status, user } = useAuth()

  if (id !== undefined && !/^\d+$/.test(id)) return <NotFoundPage />
  if (status === 'loading') return <div className="container narrow loading">Завантаження…</div>

  if (!user) {
    return (
      <div className="container narrow">
        <div className="card empty">
          <h1>Продавати можуть лише свої</h1>
          <p>Увійди з університетським акаунтом, щоб виставити річ.</p>
          <MicrosoftButton returnTo={id ? `/lots/${id}/edit` : '/lots/new'} />
        </div>
      </div>
    )
  }

  return id ? <EditLot key={id} id={id} user={user} /> : <LotForm />
}
