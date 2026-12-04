import { Route, Routes } from 'react-router'

import { Layout } from './components/Layout'
import { AdminUsersPage } from './pages/AdminUsersPage'
import { CartPage } from './pages/CartPage'
import { HomePage } from './pages/HomePage'
import { LotFormPage } from './pages/LotFormPage'
import { LotPage } from './pages/LotPage'
import { NotFoundPage } from './pages/NotFoundPage'
import { OrdersPage } from './pages/OrdersPage'
import { ProfilePage } from './pages/ProfilePage'
import { UserPage } from './pages/UserPage'

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<HomePage />} />
        <Route path="lots/new" element={<LotFormPage />} />
        <Route path="lots/:id" element={<LotPage />} />
        <Route path="lots/:id/edit" element={<LotFormPage />} />
        <Route path="cart" element={<CartPage />} />
        <Route path="orders" element={<OrdersPage />} />
        <Route path="profile" element={<ProfilePage />} />
        <Route path="users/:id" element={<UserPage />} />
        <Route path="admin/users" element={<AdminUsersPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  )
}
