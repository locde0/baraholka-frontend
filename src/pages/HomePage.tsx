import { useState } from 'react'
import { Link } from 'react-router'

import { useAuth } from '../auth/context'
import { LotList } from '../components/LotList'
import { MicrosoftButton } from '../components/MicrosoftButton'
import { useDebounced } from '../hooks/useDebounced'
import { CONDITIONS, type Condition } from '../lots/lots'

const PREVIEW_LOTS = [
  { title: 'Підручник з матаналізу', price: '150 ₴', place: '1-й корпус', tone: 'sand' },
  { title: 'Настільна лампа', price: 'Безкоштовно', place: 'Гуртожиток на Оболоні', tone: 'sage' },
  { title: 'Велосипед міський', price: '4 500 ₴', place: '2-й плац', tone: 'sky' },
]

const FEATURES = [
  {
    title: 'Лише свої',
    text: 'Увійти можна тільки з університетським акаунтом @ukma.edu.ua. Ніяких випадкових людей і ботів.',
  },
  {
    title: 'Передача на кампусі',
    text: 'Домовляйся зустрітися на плацу чи в гуртожитку, а не їхати через усе місто.',
  },
  {
    title: 'Чесні угоди',
    text: 'Бронь, підтвердження продавцем і «передали» від обох сторін. Річ не продадуть двічі.',
  },
]

function Catalog() {
  const { user } = useAuth()
  const [search, setSearch] = useState('')
  const [condition, setCondition] = useState<Condition | ''>('')
  const debouncedSearch = useDebounced(search.trim())

  const params = new URLSearchParams()
  if (debouncedSearch) params.set('search', debouncedSearch)
  if (condition) params.set('condition', condition)
  const query = params.toString()

  return (
    <section id="catalog" className="container catalog">
      <h2>Оголошення</h2>
      <div className="card toolbar">
        <input
          className="input"
          type="search"
          placeholder="Пошук: підручник, лампа, велосипед…"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
        <div className="segmented" role="group" aria-label="Стан">
          {[{ value: '' as const, label: 'Усі' }, ...CONDITIONS].map((option) => (
            <button
              key={option.value}
              type="button"
              className={condition === option.value ? 'is-active' : ''}
              onClick={() => setCondition(option.value)}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>
      <LotList
        key={query}
        query={query}
        empty={
          <div className="card empty">
            {query ? (
              <>
                <h2>Нічого не знайшли</h2>
                <p>Спробуй інший запит або прибери фільтр.</p>
              </>
            ) : (
              <>
                <h2>Поки порожньо</h2>
                <p>Тут з'являться речі, які виставлять студенти. Можеш стати першим.</p>
                {user && (
                  <Link to="/lots/new" className="btn btn-primary">
                    Виставити річ
                  </Link>
                )}
              </>
            )}
          </div>
        }
      />
    </section>
  )
}

export function HomePage() {
  const { user } = useAuth()

  return (
    <>
      <section className="hero">
        <div className="container hero-inner">
          <div className="hero-copy">
            <p className="eyebrow">Тільки для спільноти НаУКМА</p>
            <h1>
              Барахолка Могилянки <span className="accent-text">без хаосу в чатах</span>
            </h1>
            <p className="lead">
              Продавай, віддавай і знаходь речі серед своїх. Оголошення не тонуть у стрічці, а кожна угода має зрозумілий
              статус.
            </p>
            <div className="hero-actions">
              {user ? (
                <Link to="/lots/new" className="btn btn-primary btn-lg">
                  Виставити річ
                </Link>
              ) : (
                <MicrosoftButton size="lg" />
              )}
              <a href="#catalog" className="btn btn-ghost btn-lg">
                Дивитися оголошення
              </a>
            </div>
            {!user && <p className="hint">Вхід через університетську пошту Microsoft — без окремих паролів.</p>}
          </div>

          <div className="hero-preview" aria-hidden="true">
            {PREVIEW_LOTS.map((lot) => (
              <div key={lot.title} className={`preview-card tone-${lot.tone}`}>
                <div className="preview-image" />
                <div className="preview-body">
                  <span className="preview-title">{lot.title}</span>
                  <span className="preview-price">{lot.price}</span>
                  <span className="chip">{lot.place}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <Catalog />

      <section className="container features">
        {FEATURES.map((feature, index) => (
          <article key={feature.title} className="feature">
            <span className="feature-index">0{index + 1}</span>
            <h2>{feature.title}</h2>
            <p>{feature.text}</p>
          </article>
        ))}
      </section>

    </>
  )
}
