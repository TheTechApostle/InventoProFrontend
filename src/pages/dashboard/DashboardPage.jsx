import React, { useState, useEffect } from 'react'
import { analyticsApi, inventoryApi } from '../../api/services'
import { useAuthStore } from '../../store/authStore'
import { fmt, fmtNumber, currencySymbol } from '../../utils'
import { StatCard, LoadingScreen, StatusBadge, PageHeader, TableWrapper } from '../../components/ui'
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  BarChart, Bar, PieChart, Pie, Cell, Legend
} from 'recharts'
import {
  TrendingUp, ShoppingCart, AlertTriangle, DollarSign,
  Package, Warehouse
} from 'lucide-react'
import { format, parseISO } from 'date-fns'

const COLORS = ['#2563eb', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4']

const CustomTooltip = ({ active, payload, label, currency }) => {
  if (!active || !payload?.length) return null
  return (
    <div className="bg-white border border-slate-200 rounded-xl shadow-dropdown px-4 py-3 text-sm">
      <p className="text-slate-500 text-xs mb-1">{label}</p>
      {payload.map((p, i) => (
        <p key={i} style={{ color: p.color }} className="font-semibold">
          {p.name}: {p.name === 'Orders' ? fmtNumber(p.value) : fmt(p.value, currency)}
        </p>
      ))}
    </div>
  )
}

export default function DashboardPage() {
  const { tenant } = useAuthStore()
  const symbol = currencySymbol(tenant?.currency)
  const [period, setPeriod] = useState(30)
  const [overview, setOverview] = useState(null)
  const [trend, setTrend] = useState([])
  const [channels, setChannels] = useState([])
  const [topProducts, setTopProducts] = useState([])
  const [lowStock, setLowStock] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => { load() }, [period])

  async function load() {
    setLoading(true)
    try {
      const [ov, tr, ch, tp, ls] = await Promise.allSettled([
        analyticsApi.overview(period),
        analyticsApi.revenueTrend(period, 'day'),
        analyticsApi.salesByChannel(period),
        analyticsApi.topProducts(period, 6),
        inventoryApi.lowStock({ page_size: 6 }),
      ])
      if (ov.status === 'fulfilled') setOverview(ov.value.data.data)
      if (tr.status === 'fulfilled') setTrend(
        (tr.value.data.data || []).map(p => ({
          date: p.period ? format(parseISO(p.period), 'MMM d') : '',
          Revenue: Number(p.revenue || 0),
          Orders: Number(p.orders || 0),
        }))
      )
      if (ch.status === 'fulfilled') setChannels(
        (ch.value.data.data || []).map(c => ({
          name: c.sale_channel?.replace(/_/g, ' ').replace(/\b\w/g, x => x.toUpperCase()),
          value: Number(c.revenue || 0),
        }))
      )
      if (tp.status === 'fulfilled') setTopProducts(tp.value.data.data || [])
      if (ls.status === 'fulfilled') setLowStock(ls.value.data.results || [])
    } finally { setLoading(false) }
  }

  if (loading && !overview) return <LoadingScreen message="Loading dashboard…" />

  return (
    <div className="animate-fade-in">
      <PageHeader
        title={`Good ${getGreeting()}, ${tenant?.name || 'there'}`}
        subtitle="Here's what's happening with your business"
        actions={
          <select className="select w-36" value={period} onChange={e => setPeriod(Number(e.target.value))}>
            <option value={7}>Last 7 days</option>
            <option value={30}>Last 30 days</option>
            <option value={90}>Last 90 days</option>
          </select>
        }
      />

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard
          label="Revenue"
          value={fmt(overview?.revenue?.current || 0, symbol)}
          delta={overview?.revenue?.change_pct}
          deltaLabel="vs last period"
          icon={DollarSign}
          iconBg="bg-brand-50"
          iconColor="text-brand-600"
          loading={loading}
        />
        <StatCard
          label="Orders"
          value={fmtNumber(overview?.orders?.current || 0)}
          delta={overview?.orders?.change_pct}
          deltaLabel="vs last period"
          icon={ShoppingCart}
          iconBg="bg-violet-50"
          iconColor="text-violet-600"
          loading={loading}
        />
        <StatCard
          label="Low stock items"
          value={fmtNumber(overview?.inventory?.low_stock_count || 0)}
          icon={AlertTriangle}
          iconBg="bg-amber-50"
          iconColor="text-amber-500"
          loading={loading}
        />
        <StatCard
          label="Stock value"
          value={fmt(overview?.inventory?.total_value || 0, symbol)}
          icon={Warehouse}
          iconBg="bg-emerald-50"
          iconColor="text-emerald-600"
          loading={loading}
        />
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-6">
        {/* Revenue area chart */}
        <div className="card lg:col-span-2">
          <div className="card-header">
            <span className="font-semibold text-slate-700 text-sm">Revenue trend</span>
            <TrendingUp size={16} className="text-slate-400" />
          </div>
          <div className="p-5">
            {trend.length === 0 ? (
              <div className="h-52 flex items-center justify-center text-slate-400 text-sm">No revenue data for this period</div>
            ) : (
              <ResponsiveContainer width="100%" height={220}>
                <AreaChart data={trend} margin={{ top: 5, right: 10, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="revenueGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#2563eb" stopOpacity={0.15} />
                      <stop offset="95%" stopColor="#2563eb" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#94a3b8' }} tickLine={false} axisLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} tickLine={false} axisLine={false}
                    tickFormatter={v => `${symbol}${v >= 1000 ? `${(v/1000).toFixed(0)}k` : v}`}
                  />
                  <Tooltip content={<CustomTooltip currency={symbol} />} />
                  <Area type="monotone" dataKey="Revenue" stroke="#2563eb" strokeWidth={2} fill="url(#revenueGrad)" />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Channel pie chart */}
        <div className="card">
          <div className="card-header">
            <span className="font-semibold text-slate-700 text-sm">Sales by channel</span>
          </div>
          <div className="p-5">
            {channels.length === 0 ? (
              <div className="h-52 flex items-center justify-center text-slate-400 text-sm">No data</div>
            ) : (
              <ResponsiveContainer width="100%" height={220}>
                <PieChart>
                  <Pie data={channels} cx="50%" cy="45%" innerRadius={50} outerRadius={80}
                    paddingAngle={3} dataKey="value" nameKey="name"
                  >
                    {channels.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                  </Pie>
                  <Tooltip formatter={(v) => fmt(v, symbol)} />
                  <Legend iconType="circle" iconSize={8} formatter={v => <span style={{ fontSize: 11, color: '#64748b' }}>{v}</span>} />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>

      {/* Bottom row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Top products */}
        <div className="card">
          <div className="card-header">
            <span className="font-semibold text-slate-700 text-sm">Top products</span>
            <Package size={16} className="text-slate-400" />
          </div>
          <div className="table-wrapper rounded-none border-0">
            <table className="table">
              <thead><tr><th>Product</th><th className="text-right">Units</th><th className="text-right">Revenue</th></tr></thead>
              <tbody>
                {topProducts.length === 0 ? (
                  <tr><td colSpan={3} className="py-10 text-center text-slate-400 text-sm">No sales data yet</td></tr>
                ) : topProducts.map((p, i) => (
                  <tr key={i}>
                    <td className="font-medium">{p.product__name}</td>
                    <td className="text-right text-slate-500">{fmtNumber(p.total_qty)}</td>
                    <td className="text-right font-semibold">{fmt(p.total_revenue, symbol)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Low stock alerts */}
        <div className="card">
          <div className="card-header">
            <span className="font-semibold text-slate-700 text-sm">Low stock alerts</span>
            <AlertTriangle size={16} className="text-amber-400" />
          </div>
          <div className="table-wrapper rounded-none border-0">
            <table className="table">
              <thead><tr><th>Product</th><th>Warehouse</th><th className="text-right">Qty</th></tr></thead>
              <tbody>
                {lowStock.length === 0 ? (
                  <tr><td colSpan={3} className="py-10 text-center text-slate-400 text-sm">All stock levels are healthy ✓</td></tr>
                ) : lowStock.map((s, i) => (
                  <tr key={i}>
                    <td>
                      <p className="font-medium text-slate-700">{s.product_name}</p>
                      <p className="text-xs text-slate-400">{s.product_sku}</p>
                    </td>
                    <td className="text-slate-500 text-xs">{s.warehouse_name}</td>
                    <td className="text-right"><StatusBadge status="low_stock" label={fmtNumber(s.quantity)} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  )
}

function getGreeting() {
  const h = new Date().getHours()
  if (h < 12) return 'morning'
  if (h < 17) return 'afternoon'
  return 'evening'
}
