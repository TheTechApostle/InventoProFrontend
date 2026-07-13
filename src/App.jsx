import React from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import { useAuthStore } from './store/authStore'
import { AppLayout } from './components/layout/AppLayout'

// Auth pages
import LoginPage from './pages/auth/LoginPage'
import RegisterPage from './pages/auth/RegisterPage'

// App pages
import DashboardPage from './pages/dashboard/DashboardPage'
import ProductsPage from './pages/products/ProductsPage'
import CategoriesPage from './pages/products/CategoriesPage'
import StockPage from './pages/inventory/StockPage'
import MovementsPage from './pages/inventory/MovementsPage'
import TransfersPage from './pages/inventory/TransfersPage'
import BatchesPage from './pages/inventory/BatchesPage'
import WarehousesPage from './pages/inventory/WarehousesPage'
import POSPage from './pages/sales/POSPage'
import OrdersPage from './pages/sales/OrdersPage'
import CustomersPage from './pages/sales/CustomersPage'
import PurchaseOrdersPage from './pages/purchases/PurchaseOrdersPage'
import SuppliersPage from './pages/purchases/SuppliersPage'
import ExpensesPage from './pages/finance/ExpensesPage'
import ProfitLossPage from './pages/finance/ProfitLossPage'
import AnalyticsPage from './pages/analytics/AnalyticsPage'
import TeamPage from './pages/team/TeamPage'
import RolesPage from './pages/team/RolesPage'
import SettingsPage from './pages/settings/SettingsPage'

function RequireAuth({ children }) {
  const isLoggedIn = useAuthStore(s => s.isLoggedIn())
  return isLoggedIn ? children : <Navigate to="/login" replace />
}

function RequireGuest({ children }) {
  const isLoggedIn = useAuthStore(s => s.isLoggedIn())
  return !isLoggedIn ? children : <Navigate to="/dashboard" replace />
}

function Protected({ children }) {
  return (
    <RequireAuth>
      <AppLayout>{children}</AppLayout>
    </RequireAuth>
  )
}

export default function App() {
  return (
    <Routes>
      {/* Public */}
      <Route path="/login" element={<RequireGuest><LoginPage /></RequireGuest>} />
      <Route path="/register" element={<RequireGuest><RegisterPage /></RequireGuest>} />

      {/* Protected */}
      <Route path="/dashboard" element={<Protected><DashboardPage /></Protected>} />
      <Route path="/products" element={<Protected><ProductsPage /></Protected>} />
      <Route path="/categories" element={<Protected><CategoriesPage /></Protected>} />
      <Route path="/stock" element={<Protected><StockPage /></Protected>} />
      <Route path="/movements" element={<Protected><MovementsPage /></Protected>} />
      <Route path="/transfers" element={<Protected><TransfersPage /></Protected>} />
      <Route path="/batches" element={<Protected><BatchesPage /></Protected>} />
      <Route path="/warehouses" element={<Protected><WarehousesPage /></Protected>} />
      <Route path="/pos" element={<Protected><POSPage /></Protected>} />
      <Route path="/orders" element={<Protected><OrdersPage /></Protected>} />
      <Route path="/customers" element={<Protected><CustomersPage /></Protected>} />
      <Route path="/purchase-orders" element={<Protected><PurchaseOrdersPage /></Protected>} />
      <Route path="/suppliers" element={<Protected><SuppliersPage /></Protected>} />
      <Route path="/expenses" element={<Protected><ExpensesPage /></Protected>} />
      <Route path="/profit-loss" element={<Protected><ProfitLossPage /></Protected>} />
      <Route path="/analytics" element={<Protected><AnalyticsPage /></Protected>} />
      <Route path="/team" element={<Protected><TeamPage /></Protected>} />
      <Route path="/roles" element={<Protected><RolesPage /></Protected>} />
      <Route path="/settings" element={<Protected><SettingsPage /></Protected>} />

      {/* Redirects */}
      <Route path="/" element={<Navigate to="/dashboard" replace />} />
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  )
}
