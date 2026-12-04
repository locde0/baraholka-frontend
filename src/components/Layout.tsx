import { Link, NavLink, Outlet } from 'react-router'

import { useAuth } from '../auth/context'
import { useCartCount } from '../lots/orders'
import { Avatar } from './Avatar'
import { CartIcon, LogoMark } from './icons'
import { MicrosoftButton } from './MicrosoftButton'

function HeaderAuth() {
  const { status, user } = useAuth()
  const cartCount = useCartCount(Boolean(user))

  if (status === 'loading') return <span className="header-placeholder" aria-hidden="true" />
  if (!user) return <MicrosoftButton />

  return (
    <div className="header-nav">
      <Link to="/lots/new" className="btn btn-primary btn-sm">
        + Продати
      </Link>
      <NavLink to="/orders" className="header-link">
        Замовлення
      </NavLink>
      {user.role === 'admin' && (
        <NavLink to="/admin/users" className="header-link">
          Адмінка
        </NavLink>
      )}
      <NavLink to="/cart" className="header-cart" aria-label={`Кошик: ${cartCount}`}>
        <CartIcon />
        {cartCount > 0 && <span className="header-cart-count">{cartCount}</span>}
      </NavLink>
      <NavLink to="/profile" className="header-user">
        <Avatar user={user} />
        <span className="header-user-name">{user.first_name || user.email}</span>
      </NavLink>
    </div>
  )
}

function ErrorBanner() {
  const { error, dismissError } = useAuth()
  if (!error) return null

  return (
    <div className="banner" role="alert">
      <div className="container banner-inner">
        <span>{error}</span>
        <button type="button" className="banner-close" onClick={dismissError} aria-label="Закрити">
          ×
        </button>
      </div>
    </div>
  )
}

export function Layout() {
  return (
    <div className="page">
      <header className="header">
        <div className="container header-inner">
          <Link to="/" className="brand">
            <LogoMark />
            <span>
              KMA <strong>Baraholka</strong>
            </span>
          </Link>
          <HeaderAuth />
        </div>
      </header>
      <ErrorBanner />

      <main className="main">
        <Outlet />
      </main>

      <footer className="footer">
        <div className="container footer-inner">
          <span>KMA Baraholka · барахолка спільноти НаУКМА</span>
          <span>Зроблено студентами для студентів</span>
        </div>
      </footer>
    </div>
  )
}
