// BatchesPage.jsx
import React, { useState, useEffect } from 'react'
import { inventoryApi } from '../../api/services'
import { fmtDate, fmtNumber } from '../../utils'
import { PageHeader, EmptyState, TableWrapper, Spinner, StatusBadge } from '../../components/ui'
import { CalendarClock } from 'lucide-react'

export function BatchesPage() {
  const [batches, setBatches] = useState([])
  const [loading, setLoading] = useState(true)
  const [days, setDays] = useState(30)

  useEffect(() => {
    setLoading(true)
    inventoryApi.expiringSoon(days).then(r => { setBatches(r.data.data || []); setLoading(false) })
  }, [days])

  return (
    <div className="animate-fade-in">
      <PageHeader title="Batches & expiry" subtitle="Track batch numbers and upcoming expirations"
        actions={
          <select className="select w-36" value={days} onChange={e => setDays(Number(e.target.value))}>
            <option value={7}>7 days</option>
            <option value={30}>30 days</option>
            <option value={60}>60 days</option>
            <option value={90}>90 days</option>
          </select>
        }
      />
      <div className="card">
        <TableWrapper>
          <thead><tr><th>Product</th><th>Batch #</th><th>Warehouse</th><th className="text-right">Qty</th><th>Expiry date</th><th>Days left</th></tr></thead>
          <tbody>
            {loading ? <tr><td colSpan={6} className="py-16 text-center"><Spinner /></td></tr>
            : batches.length === 0 ? <tr><td colSpan={6}><EmptyState icon={CalendarClock} title="No batches expiring in this window" description="All your batches are safe" /></td></tr>
            : batches.map(b => (
              <tr key={b.id}>
                <td className="font-semibold">{b.product_name}</td>
                <td className="font-mono text-sm text-slate-500">{b.batch_number}</td>
                <td className="text-slate-500">{b.warehouse_name}</td>
                <td className="text-right">{fmtNumber(b.quantity)}</td>
                <td>{fmtDate(b.expiry_date)}</td>
                <td><StatusBadge status={b.days_to_expiry <= 7 ? 'cancelled' : 'partial'} label={`${b.days_to_expiry}d`} /></td>
              </tr>
            ))}
          </tbody>
        </TableWrapper>
      </div>
    </div>
  )
}

export default BatchesPage
