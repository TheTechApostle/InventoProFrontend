// MovementsPage.jsx
import React, { useState, useEffect, useCallback } from 'react'
import { inventoryApi } from '../../api/services'
import { fmtNumber, fmtDatetime, titleCase } from '../../utils'
import { PageHeader, Pagination, EmptyState, TableWrapper, Spinner, StatusBadge } from '../../components/ui'
import { ArrowLeftRight } from 'lucide-react'

export function MovementsPage() {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [type, setType] = useState('')
  const [page, setPage] = useState(1)
  const [count, setCount] = useState(0)

  const load = useCallback(async () => {
    setLoading(true)
    const r = await inventoryApi.listMovements({ page, page_size: 25, movement_type: type || undefined })
    setItems(r.data.results || [])
    setCount(r.data.count || 0)
    setLoading(false)
  }, [page, type])

  useEffect(() => { load() }, [load])

  const TYPES = ['opening','purchase','sale','transfer_in','transfer_out','adjustment_in','adjustment_out','damage','return_customer','return_supplier']

  return (
    <div className="animate-fade-in">
      <PageHeader title="Stock movements" subtitle="Immutable ledger of every inventory change" />
      <div className="card p-4 mb-4">
        <select className="select w-52" value={type} onChange={e => { setType(e.target.value); setPage(1) }}>
          <option value="">All movement types</option>
          {TYPES.map(t => <option key={t} value={t}>{titleCase(t)}</option>)}
        </select>
      </div>
      <div className="card">
        <TableWrapper>
          <thead><tr><th>Date</th><th>Product</th><th>Warehouse</th><th>Type</th><th className="text-right">Qty</th><th className="text-right">Balance after</th><th>By</th></tr></thead>
          <tbody>
            {loading ? <tr><td colSpan={7} className="py-16 text-center"><Spinner /></td></tr>
            : items.length === 0 ? <tr><td colSpan={7}><EmptyState icon={ArrowLeftRight} title="No movements yet" /></td></tr>
            : items.map(m => (
              <tr key={m.id}>
                <td className="text-xs text-slate-400">{fmtDatetime(m.created_at)}</td>
                <td><p className="font-medium">{m.product_name}</p><p className="text-xs text-slate-400 font-mono">{m.product_sku}</p></td>
                <td className="text-slate-500 text-sm">{m.warehouse_name}</td>
                <td><span className="badge badge-gray">{titleCase(m.movement_type)}</span></td>
                <td className={`text-right font-semibold ${Number(m.quantity) >= 0 ? 'text-emerald-600' : 'text-red-500'}`}>
                  {Number(m.quantity) >= 0 ? '+' : ''}{fmtNumber(m.quantity)}
                </td>
                <td className="text-right text-slate-600">{fmtNumber(m.quantity_after)}</td>
                <td className="text-slate-400 text-sm">{m.performed_by_name || '—'}</td>
              </tr>
            ))}
          </tbody>
        </TableWrapper>
        <div className="flex justify-end px-4 py-3 border-t border-slate-100">
          <Pagination count={count} pageSize={25} page={page} onPage={setPage} />
        </div>
      </div>
    </div>
  )
}

export default MovementsPage
