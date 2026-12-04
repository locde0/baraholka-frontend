import { Link } from 'react-router'

import { CONDITION_LABELS, formatPrice, STATUS_LABELS, type Lot } from '../lots/lots'

export function LotCover({ lot }: { lot: Lot }) {
  return (
    <div className="lot-cover">
      {lot.photos[0] ? <img src={lot.photos[0]} alt="" loading="lazy" /> : <span>Без фото</span>}
    </div>
  )
}

export function LotCard({ lot }: { lot: Lot }) {
  return (
    <Link to={`/lots/${lot.id}`} className="lot-card">
      <LotCover lot={lot} />
      {lot.status !== 'active' && <span className="badge lot-card-status">{STATUS_LABELS[lot.status]}</span>}
      <div className="lot-card-body">
        <span className="lot-card-price">{formatPrice(lot.price)}</span>
        <span className="lot-card-title">{lot.title}</span>
        <span className="chip">{CONDITION_LABELS[lot.condition]}</span>
      </div>
    </Link>
  )
}
