import { Link } from 'react-router'

export function NotFoundPage() {
  return (
    <div className="container narrow">
      <div className="card empty">
        <p className="eyebrow">404</p>
        <h1>Такої сторінки немає</h1>
        <p>Можливо, лот уже забрали. Або посилання просто неправильне.</p>
        <Link to="/" className="btn btn-primary">
          На головну
        </Link>
      </div>
    </div>
  )
}
