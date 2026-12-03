import { Link } from 'react-router'

import { useAuth } from '../auth/context'
import { MicrosoftButton } from '../components/MicrosoftButton'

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
                <Link to="/profile" className="btn btn-primary btn-lg">
                  Мій профіль
                </Link>
              ) : (
                <MicrosoftButton size="lg" />
              )}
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

      <section className="container features">
        {FEATURES.map((feature, index) => (
          <article key={feature.title} className="feature">
            <span className="feature-index">0{index + 1}</span>
            <h2>{feature.title}</h2>
            <p>{feature.text}</p>
          </article>
        ))}
      </section>

      <section className="container">
        <div className="soon">
          <h2>Каталог уже в дорозі</h2>
          <p>Ми якраз працюємо над лотами. Увійди зараз, щоб першим виставити свої речі, коли все запрацює.</p>
        </div>
      </section>
    </>
  )
}
