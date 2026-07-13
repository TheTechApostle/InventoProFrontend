import React, { useState, useEffect } from 'react'
import { analyticsApi } from '../../api/services'
import { useAuthStore } from '../../store/authStore'
import { fmt, fmtNumber, currencySymbol } from '../../utils'
import { PageHeader, LoadingScreen, StatCard, TableWrapper } from '../../components/ui'
import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, PieChart, Pie, Cell, Legend
} from 'recharts'
import { format, parseISO } from 'date-fns'
import { TrendingUp, Package, Users, Warehouse } from 'lucide-react'

const COLORS = ['#2563eb', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4']

export default function AnalyticsPage() {
  const { tenant } = useAuthStore()
  const symbol = currencySymbol(tenant?.currency)
  const [days, setDays] = useState(30)
  const [trend, setTrend] = useState([])
  const [topProducts, setTopProducts] = useState([])
  const [topCustomers, setTopCustomers] = useState([])
  const [channels, setChannels] = useState([])
  const [warehouses, setWarehouses] = useState([])
  const [aging, setAging] = useState(null)
  const [movementTrend, setMovementTrend] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => { load() }, [days])

  async function load() {
    setLoading(true)
    const results = await Promise.allSettled([
      analyticsApi.revenueTrend(days, 'day'),
      analyticsApi.topProducts(days, 8),
      analyticsApi.topCustomers(days, 8),
      analyticsApi.salesByChannel(days),
      analyticsApi.warehouseComparison(),
      analyticsApi.inventoryAging(),
      analyticsApi.stockMovementTrend(days),
    ])
    const [tr, tp, tc, ch, wh, ag, mv] = results
    if (tr.status === 'fulfilled') setTrend((tr.value.data.data || []).map(p => ({
      date: p.period ? format(parseISO(p.period), 'MMM d') : '',
      Revenue: Number(p.revenue || 0),
      Orders: Number(p.orders || 0),
    })))
    if (tp.status === 'fulfilled') setTopProducts(tp.value.data.data || [])
    if (tc.status === 'fulfilled') setTopCustomers(tc.value.data.data || [])
    if (ch.status === 'fulfilled') setChannels((ch.value.data.data || []).map(c => ({ name: c.sale_channel?.replace(/_/g,' '), value: Number(c.revenue || 0) })))
    if (wh.status === 'fulfilled') setWarehouses(wh.value.data.data || [])
    if (ag.status === 'fulfilled') setAging(ag.value.data.data)
    if (mv.status === 'fulfilled') setMovementTrend((mv.value.data.data || []).map(p => ({
      date: p.date ? format(parseISO(p.date), 'MMM d') : '',
      'Stock in': Math.abs(Number(p.stock_in || 0)),
      'Stock out': Math.abs(Number(p.stock_out || 0)),
    })))
    setLoading(false)
  }

  const tooltip = ({ active, payload, label }) => {
    if (!active || !payload?.length) return null
    return (
      <div className="bg-white border border-slate-200 rounded-xl shadow-dropdown px-4 py-3 text-sm">
        <p className="text-slate-400 text-xs mb-1">{label}</p>
        {payload.map((p, i) => <p key={i} style={{ color: p.color }} className="font-semibold">{p.name}: {p.name.toLowerCase().includes('revenue') ? fmt(p.value, symbol) : fmtNumber(p.value)}</p>)}
      </div>
    )
  }

  if (loading) return <LoadingScreen />

  return (
    <div className="animate-fade-in space-y-4">
      <PageHeader title="Analytics" subtitle="Deep insights across your business"
        actions={
          <select className="select w-36" value={days} onChange={e => setDays(Number(e.target.value))}>
            <option value={7}>Last 7 days</option>
            <option value={30}>Last 30 days</option>
            <option value={90}>Last 90 days</option>
          </select>
        }
      />

      {/* Revenue trend + movement trend */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="card p-5">
          <p className="font-semibold text-sm text-slate-700 mb-4">Revenue trend</p>
          <ResponsiveContainer width="100%" height={200}>
            <AreaChart data={trend}>
              <defs><linearGradient id="grad1" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#2563eb" stopOpacity={0.15}/><stop offset="95%" stopColor="#2563eb" stopOpacity={0}/></linearGradient></defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#94a3b8' }} tickLine={false} axisLine={false} />
              <YAxis tick={{ fontSize: 10, fill: '#94a3b8' }} tickLine={false} axisLine={false} tickFormatter={v => `${symbol}${v >= 1000 ? `${(v/1000).toFixed(0)}k` : v}`} />
              <Tooltip content={tooltip} />
              <Area type="monotone" dataKey="Revenue" stroke="#2563eb" strokeWidth={2} fill="url(#grad1)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
        <div className="card p-5">
          <p className="font-semibold text-sm text-slate-700 mb-4">Stock movement trend</p>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={movementTrend}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#94a3b8' }} tickLine={false} axisLine={false} />
              <YAxis tick={{ fontSize: 10, fill: '#94a3b8' }} tickLine={false} axisLine={false} />
              <Tooltip content={tooltip} />
              <Bar dataKey="Stock in" fill="#10b981" radius={[4,4,0,0]} />
              <Bar dataKey="Stock out" fill="#ef4444" radius={[4,4,0,0]} />
              <Legend iconType="circle" iconSize={8} formatter={v => <span style={{ fontSize: 11, color: '#64748b' }}>{v}</span>} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Top products + Top customers */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="card">
          <div className="card-header"><span className="font-semibold text-sm text-slate-700">Top products</span><Package size={16} className="text-slate-400" /></div>
          <TableWrapper className="border-0 rounded-none">
            <thead><tr><th>Product</th><th className="text-right">Units</th><th className="text-right">Revenue</th></tr></thead>
            <tbody>
              {topProducts.length === 0 ? <tr><td colSpan={3} className="py-8 text-center text-slate-400 text-sm">No data</td></tr>
              : topProducts.map((p, i) => (
                <tr key={i}>
                  <td><div className="flex items-center gap-2"><span className="w-5 h-5 rounded-full bg-brand-100 text-brand-700 text-xs flex items-center justify-center font-bold">{i+1}</span><span className="font-medium text-slate-700">{p.product__name}</span></div></td>
                  <td className="text-right text-slate-500">{fmtNumber(p.total_qty)}</td>
                  <td className="text-right font-semibold">{fmt(p.total_revenue, symbol)}</td>
                </tr>
              ))}
            </tbody>
          </TableWrapper>
        </div>

        <div className="card">
          <div className="card-header"><span className="font-semibold text-sm text-slate-700">Top customers</span><Users size={16} className="text-slate-400" /></div>
          <TableWrapper className="border-0 rounded-none">
            <thead><tr><th>Customer</th><th className="text-right">Orders</th><th className="text-right">Spent</th></tr></thead>
            <tbody>
              {topCustomers.length === 0 ? <tr><td colSpan={3} className="py-8 text-center text-slate-400 text-sm">No data</td></tr>
              : topCustomers.map((c, i) => (
                <tr key={i}>
                  <td><div className="flex items-center gap-2"><span className="w-5 h-5 rounded-full bg-violet-100 text-violet-700 text-xs flex items-center justify-center font-bold">{i+1}</span><span className="font-medium">{(`${c.customer__first_name || ''} ${c.customer__last_name || ''}`).trim() || '—'}</span></div></td>
                  <td className="text-right text-slate-500">{c.order_count}</td>
                  <td className="text-right font-semibold">{fmt(c.total_spent, symbol)}</td>
                </tr>
              ))}
            </tbody>
          </TableWrapper>
        </div>
      </div>

      {/* Channels + Inventory aging */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="card p-5">
          <p className="font-semibold text-sm text-slate-700 mb-4">Sales by channel</p>
          {channels.length === 0 ? <p className="text-slate-400 text-sm text-center py-8">No data</p> : (
            <ResponsiveContainer width="100%" height={200}>
              <PieChart><Pie data={channels} cx="50%" cy="50%" innerRadius={50} outerRadius={80} paddingAngle={3} dataKey="value" nameKey="name">
                {channels.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
              </Pie>
              <Tooltip formatter={v => fmt(v, symbol)} />
              <Legend iconType="circle" iconSize={8} formatter={v => <span style={{ fontSize: 11, color: '#64748b' }}>{v}</span>} />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>

        <div className="card p-5">
          <p className="font-semibold text-sm text-slate-700 mb-4">Inventory aging</p>
          {aging && (
            <div className="grid grid-cols-2 gap-3">
              {[['0-30','0–30 days','badge-green'],['31-60','31–60 days','badge-blue'],['61-90','61–90 days','badge-yellow'],['90+','90+ days','badge-red']].map(([key, label, cls]) => (
                <div key={key} className="bg-slate-50 rounded-xl p-4">
                  <p className="text-2xl font-bold text-slate-800">{aging[key]?.count || 0}</p>
                  <p className="text-xs text-slate-500 mt-1">{label}</p>
                  <span className={`badge ${cls} mt-2`}>products</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Warehouse comparison */}
      {warehouses.length > 0 && (
        <div className="card p-5">
          <p className="font-semibold text-sm text-slate-700 mb-4 flex items-center gap-2"><Warehouse size={16} className="text-slate-400" />Warehouse comparison</p>
          <TableWrapper className="border-0 rounded-none">
            <thead><tr><th>Warehouse</th><th className="text-right">Products</th><th className="text-right">Total units</th><th className="text-right">Stock value</th></tr></thead>
            <tbody>
              {warehouses.map((w, i) => (
                <tr key={i}>
                  <td className="font-semibold">{w.warehouse_name}<span className="ml-2 text-xs text-slate-400 font-mono">{w.warehouse_code}</span></td>
                  <td className="text-right">{fmtNumber(w.product_count)}</td>
                  <td className="text-right">{fmtNumber(w.total_units)}</td>
                  <td className="text-right font-semibold">{fmt(w.total_value, symbol)}</td>
                </tr>
              ))}
            </tbody>
          </TableWrapper>
        </div>
      )}
    </div>
  )
}
