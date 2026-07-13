import React, { useState, useEffect } from 'react'
import { financeApi } from '../../api/services'
import { useAuthStore } from '../../store/authStore'
import { fmt, currencySymbol } from '../../utils'
import { PageHeader, StatCard, LoadingScreen } from '../../components/ui'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts'
import { TrendingUp, TrendingDown, DollarSign, ShoppingBag } from 'lucide-react'

export default function ProfitLossPage() {
  const { tenant } = useAuthStore()
  const symbol = currencySymbol(tenant?.currency)
  const [days, setDays] = useState(30)
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    setLoading(true)
    const to = new Date()
    const from = new Date()
    from.setDate(from.getDate() - days)
    financeApi.profitLoss({
      date_from: from.toISOString().split('T')[0],
      date_to: to.toISOString().split('T')[0],
    }).then(r => setData(r.data.data)).finally(() => setLoading(false))
  }, [days])

  if (loading) return <LoadingScreen />

  const chartData = data ? [
    { name: 'Revenue', value: Number(data.revenue.total) },
    { name: 'COGS', value: Number(data.cogs) },
    { name: 'Gross profit', value: Number(data.gross_profit) },
    { name: 'Expenses', value: Number(data.expenses) },
    { name: 'Net profit', value: Number(data.net_profit) },
  ] : []

  return (
    <div className="animate-fade-in">
      <PageHeader title="Profit & Loss" subtitle="Revenue, costs and net profit summary"
        actions={
          <select className="select w-36" value={days} onChange={e => setDays(Number(e.target.value))}>
            <option value={7}>Last 7 days</option>
            <option value={30}>Last 30 days</option>
            <option value={90}>Last 90 days</option>
          </select>
        }
      />

      {data && (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            <StatCard label="Revenue" value={fmt(data.revenue.total, symbol)} icon={DollarSign} iconBg="bg-brand-50" iconColor="text-brand-600" />
            <StatCard label="Gross profit" value={fmt(data.gross_profit, symbol)} icon={TrendingUp} iconBg="bg-emerald-50" iconColor="text-emerald-600" />
            <StatCard label="Expenses" value={fmt(data.expenses, symbol)} icon={ShoppingBag} iconBg="bg-amber-50" iconColor="text-amber-500" />
            <StatCard
              label="Net profit"
              value={fmt(data.net_profit, symbol)}
              icon={data.net_profit >= 0 ? TrendingUp : TrendingDown}
              iconBg={data.net_profit >= 0 ? 'bg-emerald-50' : 'bg-red-50'}
              iconColor={data.net_profit >= 0 ? 'text-emerald-600' : 'text-red-600'}
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Bar chart */}
            <div className="card p-5">
              <p className="font-semibold text-slate-700 text-sm mb-4">P&L breakdown</p>
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={chartData} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#94a3b8' }} tickLine={false} axisLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} tickLine={false} axisLine={false}
                    tickFormatter={v => `${symbol}${v >= 1000 ? `${(v/1000).toFixed(0)}k` : v}`}
                  />
                  <Tooltip formatter={v => fmt(v, symbol)} />
                  <Bar dataKey="value" radius={[6, 6, 0, 0]}
                    fill="#2563eb"
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>

            {/* Text breakdown */}
            <div className="card p-5">
              <p className="font-semibold text-slate-700 text-sm mb-4">Summary ({data.revenue.order_count} orders)</p>
              <div className="space-y-3">
                {[
                  { label: 'Revenue', value: data.revenue.total, color: 'text-slate-800' },
                  { label: 'Less: cost of goods sold', value: -data.cogs, color: 'text-red-500' },
                  { label: 'Gross profit', value: data.gross_profit, color: 'text-emerald-600', bold: true },
                  { label: `Gross margin`, value: null, note: `${data.gross_margin_pct}%` },
                  { label: 'Less: operating expenses', value: -data.expenses, color: 'text-red-500' },
                  { label: 'Net profit', value: data.net_profit, color: data.net_profit >= 0 ? 'text-emerald-700' : 'text-red-600', bold: true },
                  { label: 'Net margin', value: null, note: `${data.net_margin_pct}%` },
                ].map((row, i) => (
                  <div key={i} className={`flex justify-between items-center py-2 ${i > 0 ? 'border-t border-slate-50' : ''}`}>
                    <span className={`text-sm ${row.bold ? 'font-bold text-slate-800' : 'text-slate-500'}`}>{row.label}</span>
                    {row.value !== null
                      ? <span className={`text-sm font-semibold ${row.color || 'text-slate-700'} ${row.bold ? 'text-base' : ''}`}>{fmt(Math.abs(row.value), symbol)}{row.value < 0 ? ' (deducted)' : ''}</span>
                      : <span className="text-sm font-semibold text-slate-500">{row.note}</span>
                    }
                  </div>
                ))}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
