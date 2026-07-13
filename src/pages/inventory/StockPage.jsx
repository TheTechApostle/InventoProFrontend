import React, { useState, useEffect, useCallback } from 'react'
import { inventoryApi, warehousesApi } from '../../api/services'
import { useAuthStore } from '../../store/authStore'
import { fmt, fmtNumber, currencySymbol } from '../../utils'
import { PageHeader, SearchInput, StatusBadge, Pagination, LoadingScreen, EmptyState, Modal, FormField, TableWrapper, StatCard, Spinner } from '../../components/ui'
import toast from 'react-hot-toast'
import { Boxes, AlertTriangle, DollarSign, Plus, SlidersHorizontal } from 'lucide-react'
import { useDebounce } from '../../hooks'

export default function StockPage() {
  const { tenant, permissions } = useAuthStore()
  const canAdjust = permissions.includes('inventory.adjust')
  const symbol = currencySymbol(tenant?.currency)

  const [stock, setStock] = useState([])
  const [valuation, setValuation] = useState(null)
  const [warehouses, setWarehouses] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [warehouse, setWarehouse] = useState('')
  const [filter, setFilter] = useState('all') // all | low | out
  const [page, setPage] = useState(1)
  const [count, setCount] = useState(0)
  const [adjustModal, setAdjustModal] = useState(false)
  const [adjustForm, setAdjustForm] = useState({ product: '', warehouse: '', movement_type: 'adjustment_in', quantity_delta: 0, unit_cost: 0, notes: '' })
  const [saving, setSaving] = useState(false)
  const dSearch = useDebounce(search, 350)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      let r
      if (filter === 'low') r = await inventoryApi.lowStock({ page, page_size: 20, search: dSearch || undefined })
      else if (filter === 'out') r = await inventoryApi.outOfStock({ page, page_size: 20, search: dSearch || undefined })
      else r = await inventoryApi.listStock({ page, page_size: 20, search: dSearch || undefined, warehouse: warehouse || undefined })
      setStock(r.data.results || [])
      setCount(r.data.count || 0)
    } finally { setLoading(false) }
  }, [page, dSearch, warehouse, filter])

  useEffect(() => { load() }, [load])
  useEffect(() => { inventoryApi.valuation().then(r => setValuation(r.data.data)) }, [])
  useEffect(() => { warehousesApi.list({ page_size: 100 }).then(r => setWarehouses(r.data.results || [])) }, [])

  const doAdjust = async () => {
    setSaving(true)
    try {
      await inventoryApi.adjustStock(adjustForm)
      toast.success('Stock adjusted successfully')
      setAdjustModal(false)
      load()
      inventoryApi.valuation().then(r => setValuation(r.data.data))
    } finally { setSaving(false) }
  }

  const af = (k, v) => setAdjustForm(f => ({ ...f, [k]: v }))

  const summary = valuation?.summary || {}

  return (
    <div className="animate-fade-in">
      <PageHeader
        title="Stock levels"
        subtitle="Current inventory across all locations"
        actions={canAdjust && (
          <button className="btn-primary" onClick={() => setAdjustModal(true)}>
            <SlidersHorizontal size={16} /> Adjust stock
          </button>
        )}
      />

      {/* Valuation summary */}
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
        <StatCard label="Total stock value" value={fmt(summary.total_value || 0, symbol)} icon={DollarSign} iconBg="bg-brand-50" iconColor="text-brand-600" />
        <StatCard label="Total units" value={fmtNumber(summary.total_units || 0)} icon={Boxes} iconBg="bg-violet-50" iconColor="text-violet-600" />
        <StatCard label="Products tracked" value={fmtNumber(summary.product_count || 0)} icon={Boxes} iconBg="bg-emerald-50" iconColor="text-emerald-600" />
      </div>

      {/* Filters */}
      <div className="card p-4 mb-4">
        <div className="flex flex-wrap gap-3">
          <SearchInput value={search} onChange={setSearch} placeholder="Search products…" className="flex-1 min-w-48" />
          <select className="select w-44" value={warehouse} onChange={e => { setWarehouse(e.target.value); setPage(1) }}>
            <option value="">All warehouses</option>
            {warehouses.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
          </select>
          <div className="flex gap-2">
            {[['all','All'],['low','Low stock'],['out','Out of stock']].map(([v,l]) => (
              <button key={v} onClick={() => { setFilter(v); setPage(1) }}
                className={filter === v ? 'btn-primary btn-sm' : 'btn-secondary btn-sm'}>{l}</button>
            ))}
          </div>
        </div>
      </div>

      <div className="card">
        <TableWrapper>
          <thead>
            <tr>
              <th>Product</th><th>Warehouse</th><th className="text-right">Qty</th>
              <th className="text-right">Available</th><th className="text-right">Avg cost</th>
              <th className="text-right">Value</th><th>Status</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={7} className="py-16 text-center"><Spinner /></td></tr>
            ) : stock.length === 0 ? (
              <tr><td colSpan={7}><EmptyState icon={Boxes} title="No stock records found" /></td></tr>
            ) : stock.map(s => {
              const status = s.is_out_of_stock ? 'out_of_stock' : s.is_low_stock ? 'low_stock' : 'in_stock'
              return (
                <tr key={s.id}>
                  <td>
                    <p className="font-semibold text-slate-700">{s.product_name}</p>
                    <p className="text-xs text-slate-400 font-mono">{s.product_sku}</p>
                  </td>
                  <td className="text-slate-500 text-sm">{s.warehouse_name}</td>
                  <td className="text-right font-semibold">{fmtNumber(s.quantity)}</td>
                  <td className="text-right text-slate-600">{fmtNumber(s.available_quantity)}</td>
                  <td className="text-right text-slate-500">{fmt(s.average_cost, symbol)}</td>
                  <td className="text-right font-semibold">{fmt(s.stock_value, symbol)}</td>
                  <td><StatusBadge status={status} /></td>
                </tr>
              )
            })}
          </tbody>
        </TableWrapper>
        <div className="flex items-center justify-between px-4 py-3 border-t border-slate-100">
          <span className="text-xs text-slate-400">{count} records</span>
          <Pagination count={count} pageSize={20} page={page} onPage={setPage} />
        </div>
      </div>

      {/* Adjust Modal */}
      <Modal open={adjustModal} onClose={() => setAdjustModal(false)} title="Adjust stock" size="md"
        footer={<>
          <button className="btn-secondary" onClick={() => setAdjustModal(false)}>Cancel</button>
          <button className="btn-primary" onClick={doAdjust} disabled={saving}>{saving && <Spinner size={14} className="text-white" />}Apply adjustment</button>
        </>}
      >
        <div className="space-y-3">
          <FormField label="Warehouse" required>
            <select className="select" value={adjustForm.warehouse} onChange={e => af('warehouse', e.target.value)}>
              <option value="">Select warehouse</option>
              {warehouses.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
            </select>
          </FormField>
          <FormField label="Product ID" required>
            <input className="input font-mono text-sm" placeholder="Paste product UUID" value={adjustForm.product} onChange={e => af('product', e.target.value)} />
            <p className="text-xs text-slate-400 mt-1">Copy from the Products page</p>
          </FormField>
          <div className="grid grid-cols-2 gap-3">
            <FormField label="Movement type">
              <select className="select" value={adjustForm.movement_type} onChange={e => af('movement_type', e.target.value)}>
                <option value="adjustment_in">Adjustment in (+)</option>
                <option value="adjustment_out">Adjustment out (-)</option>
                <option value="damage">Damage / write-off (-)</option>
                <option value="opening">Opening stock (+)</option>
              </select>
            </FormField>
            <FormField label="Quantity">
              <input type="number" step="0.01" className="input" value={adjustForm.quantity_delta} onChange={e => af('quantity_delta', e.target.value)} />
            </FormField>
          </div>
          <FormField label="Unit cost (optional)">
            <input type="number" step="0.01" className="input" value={adjustForm.unit_cost} onChange={e => af('unit_cost', e.target.value)} />
          </FormField>
          <FormField label="Notes">
            <textarea className="input" rows={2} value={adjustForm.notes} onChange={e => af('notes', e.target.value)} />
          </FormField>
        </div>
      </Modal>
    </div>
  )
}
