import React, { useState } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import { cn, initials, fmtDatetime } from '../../utils'
import { useAuthStore } from '../../store/authStore'
import { authApi, notificationsApi } from '../../api/services'
import { Spinner } from '../ui'
import toast from 'react-hot-toast'
import {
  LayoutDashboard, Package, Tag, Boxes, ArrowLeftRight, Truck, CalendarClock,
  Building2, ShoppingCart, Users, ClipboardList, Store, Receipt, TrendingUp,
  BarChart3, UsersRound, ShieldCheck, Settings, Bell, LogOut, Menu, X,
  ChevronDown, RefreshCw
} from 'lucide-react'

const NAV = [
  { section: 'Overview', items: [
    { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  ]},
  { section: 'Catalog', items: [
    { to: '/products', icon: Package, label: 'Products', perm: 'products.view' },
    { to: '/categories', icon: Tag, label: 'Categories', perm: 'products.view' },
  ]},
  { section: 'Inventory', items: [
    { to: '/stock', icon: Boxes, label: 'Stock levels', perm: 'inventory.view' },
    { to: '/movements', icon: ArrowLeftRight, label: 'Movements', perm: 'inventory.view' },
    { to: '/transfers', icon: Truck, label: 'Transfers', perm: 'inventory.view' },
    { to: '/batches', icon: CalendarClock, label: 'Batches & expiry', perm: 'inventory.view' },
    { to: '/warehouses', icon: Building2, label: 'Warehouses', perm: 'inventory.view' },
  ]},
  { section: 'Sales', items: [
    { to: '/pos', icon: ShoppingCart, label: 'Point of sale', perm: 'sales.create' },
    { to: '/orders', icon: ClipboardList, label: 'Orders', perm: 'sales.view' },
    { to: '/customers', icon: Users, label: 'Customers', perm: 'sales.view' },
  ]},
  { section: 'Purchases', items: [
    { to: '/purchase-orders', icon: ClipboardList, label: 'Purchase orders', perm: 'purchases.view' },
    { to: '/suppliers', icon: Store, label: 'Suppliers', perm: 'purchases.view' },
  ]},
  { section: 'Finance', items: [
    { to: '/expenses', icon: Receipt, label: 'Expenses', perm: 'finance.view' },
    { to: '/profit-loss', icon: TrendingUp, label: 'Profit & Loss', perm: 'finance.view' },
  ]},
  { section: 'Analytics', items: [
    { to: '/analytics', icon: BarChart3, label: 'Reports', perm: 'analytics.view' },
  ]},
  { section: 'Administration', items: [
    { to: '/team', icon: UsersRound, label: 'Team', perm: 'users.manage' },
    { to: '/roles', icon: ShieldCheck, label: 'Roles & Permissions', perm: 'users.manage' },
    { to: '/settings', icon: Settings, label: 'Settings', perm: 'settings.manage' },
  ]},
]

export function AppLayout({ children }) {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const { user, tenant, permissions, clearSession, refreshToken } = useAuthStore()
  const navigate = useNavigate()
  const [notifications, setNotifications] = useState([])
  const [notifOpen, setNotifOpen] = useState(false)
  const [unreadCount, setUnreadCount] = useState(0)
  const [loggingOut, setLoggingOut] = useState(false)

  React.useEffect(() => {
    notificationsApi.count().then(r => setUnreadCount(r.data.unread_count || 0)).catch(() => {})
  }, [])

  const loadNotifications = async () => {
    if (!notifOpen) {
      try {
        const r = await notificationsApi.list({ page_size: 8 })
        setNotifications(r.data.results || [])
      } catch {}
    }
    setNotifOpen(v => !v)
  }

  const markAllRead = async () => {
    await notificationsApi.markAllRead()
    setUnreadCount(0)
    setNotifications(prev => prev.map(n => ({ ...n, is_read: true })))
  }

  const handleLogout = async () => {
    setLoggingOut(true)
    try {
      await authApi.logout(refreshToken)
    } catch {}
    clearSession()
    navigate('/login')
  }

  const filteredNav = NAV.map(section => ({
    ...section,
    items: section.items.filter(item => !item.perm || permissions.includes(item.perm))
  })).filter(s => s.items.length > 0)

  return (
    <div className="flex h-screen bg-slate-50 overflow-hidden">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-20 bg-slate-900/40 lg:hidden" onClick={() => setSidebarOpen(false)} />
      )}

      {/* Sidebar */}
      <aside className={cn(
        'fixed top-0 left-0 z-30 h-full w-60 bg-white border-r border-slate-200 flex flex-col transition-transform duration-200 lg:translate-x-0 lg:static lg:z-auto',
        sidebarOpen ? 'translate-x-0' : '-translate-x-full'
      )}>
        {/* Brand */}
        <div className="flex items-center gap-2.5 px-5 py-4 border-b border-slate-100">
          <div className="w-8 h-8 rounded-lg bg-brand-600 flex items-center justify-center text-white font-bold text-sm">IP</div>
          <span className="font-bold text-brand-900 text-[15px]">InventoPro</span>
          <button className="ml-auto lg:hidden btn-icon btn-ghost -mr-1" onClick={() => setSidebarOpen(false)}>
            <X size={16} />
          </button>
        </div>

        {/* Tenant badge */}
        <div className="px-4 py-2 mx-3 mt-3 bg-brand-50 rounded-lg">
          <p className="text-xs font-semibold text-brand-700 truncate">{tenant?.name}</p>
          <p className="text-[11px] text-brand-500 capitalize">{tenant?.plan} plan · {tenant?.currency}</p>
        </div>

        {/* Nav */}
        <nav className="flex-1 overflow-y-auto py-3 px-3">
          {filteredNav.map((section) => (
            <div key={section.section}>
              <p className="nav-section">{section.section}</p>
              {section.items.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={() => setSidebarOpen(false)}
                  className={({ isActive }) => cn('nav-link', isActive && 'active')}
                >
                  <item.icon size={16} />
                  <span>{item.label}</span>
                </NavLink>
              ))}
            </div>
          ))}
        </nav>

        {/* User footer */}
        <div className="border-t border-slate-100 p-3">
          <div className="flex items-center gap-2.5 px-2 py-1.5 rounded-lg hover:bg-slate-50">
            <div className="avatar w-8 h-8 text-xs">{initials(user?.full_name || user?.name || user?.email)}</div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-semibold text-slate-700 truncate">{user?.full_name || user?.name || user?.email}</p>
              <p className="text-[11px] text-slate-400 capitalize">{user?.role?.replace(/_/g,' ')}</p>
            </div>
            <button
              onClick={handleLogout}
              className="btn-icon btn-ghost text-slate-400 hover:text-red-500"
              title="Log out"
              disabled={loggingOut}
            >
              {loggingOut ? <Spinner size={14} /> : <LogOut size={14} />}
            </button>
          </div>
        </div>
      </aside>

      {/* Main content */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Topbar */}
        <header className="bg-white border-b border-slate-200 px-4 lg:px-6 h-14 flex items-center justify-between flex-shrink-0 z-10">
          <div className="flex items-center gap-3">
            <button className="btn-icon btn-ghost lg:hidden" onClick={() => setSidebarOpen(true)}>
              <Menu size={18} />
            </button>
          </div>
          <div className="flex items-center gap-2">
            {/* Notification bell */}
            <div className="relative">
              <button
                className="btn-icon btn-ghost relative"
                onClick={loadNotifications}
              >
                <Bell size={18} />
                {unreadCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-red-500 rounded-full text-white text-[10px] flex items-center justify-center font-bold">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 top-10 w-80 bg-white rounded-xl border border-slate-200 shadow-dropdown z-50 animate-scale-in">
                  <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100">
                    <span className="text-sm font-semibold">Notifications</span>
                    <button onClick={markAllRead} className="text-xs text-brand-600 hover:text-brand-700 font-medium">
                      Mark all read
                    </button>
                  </div>
                  <div className="max-h-72 overflow-y-auto">
                    {notifications.length === 0 ? (
                      <p className="text-xs text-slate-400 text-center py-8">No notifications yet</p>
                    ) : (
                      notifications.map(n => (
                        <div key={n.id} className={cn('px-4 py-3 border-b border-slate-50 last:border-0', !n.is_read && 'bg-brand-50/40')}>
                          <p className="text-xs font-semibold text-slate-700">{n.title}</p>
                          <p className="text-xs text-slate-500 mt-0.5">{n.body}</p>
                          <p className="text-[11px] text-slate-400 mt-1">{fmtDatetime(n.created_at)}</p>
                        </div>
                      ))
                    )}
                  </div>
                  <button className="w-full py-2.5 text-xs text-slate-500 hover:text-slate-700 text-center border-t border-slate-100" onClick={() => setNotifOpen(false)}>
                    Close
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-y-auto p-4 lg:p-6">
          {children}
        </main>
      </div>
    </div>
  )
}
