import React, { useState, useEffect, useCallback } from 'react'
import { purchasesApi, warehousesApi } from '../../api/services'
import { useAuthStore } from '../../store/authStore'
import { fmt, fmtNumber, fmtDate, currencySymbol, titleCase } from '../../utils'
import { PageHeader, StatusBadge, EmptyState, Modal, FormField, TableWrapper, Spinner, Pagination } from '../../components/ui'
import toast from 'react-hot-toast'
import { Plus, ClipboardList, ChevronRight, Trash2 } from 'lucide-react'

export default function PurchaseOrdersPage() {
  const { tenant, permissions } = useAuthStore()
  const symbol = currencySymbol(tenant?.currency)
  const canApprove = permissions.includes('purchases.approve')
  const canManage = permissions.includes('purchases.create')

  const [orders, setOrders] = useState([])
  const [suppliers, setSuppliers] = useState([])
  const [warehouses, setWarehouses] = useState([])
  const [loading, setLoading] = useState(true)
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(1)
  const [count, setCount] = useState(0)
  const [detail, setDetail] = useState({ open: false, order: null })
  const [createModal, setCreateModal] = useState(false)
  const [saving, setSaving] = useState(false)
  const [newPo, setNewPo] = useState({ supplier: '', warehouse: '', items: [{ product: '', quantity_ordered: 1, unit_cost: 0 }] })
  const [receiving, setReceiving] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    const r = await purchasesApi.listOrders({ page, page_size: 20, status: status || undefined })
    setOrders(r.data.results || [])
    setCount(r.data.count || 0)
    setLoading(false)
  }, [page, status])

  useEffect(() => { load() }, [load])
  useEffect(() => {
    purchasesApi.listSuppliers({ page_size: 200 }).then(r => setSuppliers(r.data.results || []))
    warehousesApi.list({ page_size: 100 }).then(r => setWarehouses(r.data.results || []))
  }, [])

  const openDetail = async (id) => {
    setDetail({ open: true, order: null })
    const r = await purchasesApi.getOrder(id)
    setDetail({ open: true, order: r.data.data || r.data })
  }

  const approvePo = async (id) => {
    await purchasesApi.approveOrder(id)
    toast.success('Purchase order approved')
    load()
    openDetail(id)
  }

  const addLine = () => setNewPo(p => ({ ...p, items: [...p.items, { product: '', quantity_ordered: 1, unit_cost: 0 }] }))
  const removeLine = (i) => setNewPo(p => ({ ...p, items: p.items.filter((_, idx) => idx !== i) }))
  const setLine = (i, k, v) => setNewPo(p => ({ ...p, items: p.items.map((it, idx) => idx === i ? {...it, [k]: v} : it) }))

  const createPo = async () => {
    setSaving(true)
    try {
      await purchasesApi.createOrder({ supplier: newPo.supplier, warehouse: newPo.warehouse, items: newPo.items.filter(i => i.product) })
      toast.success('Purchase order created')
      setCreateModal(false)
      setNewPo({ supplier: '', warehouse: '', items: [{ product: '', quantity_ordered: 1, unit_cost: 0 }] })
      load()
    } finally { setSaving(false) }
  }

  const [receiveItems, setReceiveItems] = useState({})
  const receiveGoods = async () => {
    setReceiving(true)
    try {
      const items = Object.entries(receiveItems).map(([item_id, quantity_received]) => ({ item_id, quantity_received: Number(quantity_received) }))
      await purchasesApi.receiveOrder(detail.order.id, { items })
      toast.success('Goods received — stock updated')
      openDetail(detail.order.id)
      load()
    } finally { setReceiving(false) }
  }

  return (
    <div className="animate-fade-in">
      <PageHeader title="Purchase orders" subtitle="Manage procurement and goods receipt"
        actions={canManage && <button className="btn-primary" onClick={() => setCreateModal(true)}><Plus size={16} />New PO</button>}
      />
      <div className="card p-4 mb-4">
        <div className="flex gap-2 flex-wrap">
          {['','draft','confirmed','partial','received','cancelled'].map(s => (
            <button key={s} className={`btn-sm ${status === s ? 'btn-primary' : 'btn-secondary'}`} onClick={() => { setStatus(s); setPage(1) }}>{s ? titleCase(s) : 'All'}</button>
          ))}
        </div>
      </div>
      <div className="card">
        <TableWrapper>
          <thead><tr><th>PO #</th><th>Supplier</th><th>Status</th><th className="text-right">Total</th><th>Expected</th><th></th></tr></thead>
          <tbody>
            {loading ? <tr><td colSpan={6} className="py-16 text-center"><Spinner /></td></tr>
            : orders.length === 0 ? <tr><td colSpan={6}><EmptyState icon={ClipboardList} title="No purchase orders yet" /></td></tr>
            : orders.map(o => (
              <tr key={o.id} className="cursor-pointer" onClick={() => openDetail(o.id)}>
                <td className="font-mono font-semibold text-sm">{o.po_number}</td>
                <td className="text-slate-600">{o.supplier_name}</td>
                <td><StatusBadge status={o.status} label={o.status_display} /></td>
                <td className="text-right font-semibold">{fmt(o.total_amount, symbol)}</td>
                <td className="text-slate-400 text-sm">{fmtDate(o.expected_date)}</td>
                <td><ChevronRight size={14} className="text-slate-300" /></td>
              </tr>
            ))}
          </tbody>
        </TableWrapper>
        <div className="flex items-center justify-between px-4 py-3 border-t border-slate-100">
          <span className="text-xs text-slate-400">{count} orders</span>
          <Pagination count={count} pageSize={20} page={page} onPage={setPage} />
        </div>
      </div>

      {/* Detail Modal */}
      {detail.order && (
        <Modal open={detail.open} onClose={() => setDetail({ open: false, order: null })} title={`PO ${detail.order.po_number}`} size="lg"
          footer={<>
            {detail.order.status === 'draft' && canApprove && <button className="btn-primary" onClick={() => approvePo(detail.order.id)}>Approve</button>}
            {['confirmed','partial','sent'].includes(detail.order.status) && canManage && (
              <button className="btn-primary" onClick={receiveGoods} disabled={receiving}>{receiving && <Spinner size={14} className="text-white" />}Receive goods</button>
            )}
          </>}
        >
          <div className="mb-3"><StatusBadge status={detail.order.status} label={detail.order.status_display} /></div>
          <table className="table mb-3">
            <thead><tr><th>Item</th><th className="text-right">Ordered</th><th className="text-right">Received</th><th className="text-right">Unit cost</th><th className="text-right">Receive qty</th></tr></thead>
            <tbody>
              {(detail.order.items || []).map(i => (
                <tr key={i.id}>
                  <td>{i.product_name}</td>
                  <td className="text-right">{fmtNumber(i.quantity_ordered)}</td>
                  <td className="text-right text-emerald-600">{fmtNumber(i.quantity_received)}</td>
                  <td className="text-right">{fmt(i.unit_cost, symbol)}</td>
                  <td className="text-right">
                    <input type="number" step="0.01" className="input w-20 text-right" placeholder={i.quantity_pending}
                      value={receiveItems[i.id] || ''} onChange={e => setReceiveItems(r => ({...r, [i.id]: e.target.value}))} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="text-right font-bold">Total: {fmt(detail.order.total_amount, symbol)}</div>
        </Modal>
      )}

      {/* Create PO Modal */}
      <Modal open={createModal} onClose={() => setCreateModal(false)} title="New purchase order" size="lg"
        footer={<><button className="btn-secondary" onClick={() => setCreateModal(false)}>Cancel</button><button className="btn-primary" onClick={createPo} disabled={saving}>{saving && <Spinner size={14} className="text-white" />}Create PO</button></>}
      >
        <div className="grid grid-cols-2 gap-3 mb-4">
          <FormField label="Supplier">
            <select className="select" value={newPo.supplier} onChange={e => setNewPo(p => ({...p, supplier: e.target.value}))}>
              <option value="">Select supplier</option>
              {suppliers.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </FormField>
          <FormField label="Warehouse">
            <select className="select" value={newPo.warehouse} onChange={e => setNewPo(p => ({...p, warehouse: e.target.value}))}>
              <option value="">Select warehouse</option>
              {warehouses.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
            </select>
          </FormField>
        </div>
        <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">Line items</p>
        {newPo.items.map((item, i) => (
          <div key={i} className="flex items-center gap-2 mb-2">
            <input className="input flex-1 font-mono text-sm" placeholder="Product UUID" value={item.product} onChange={e => setLine(i, 'product', e.target.value)} />
            <input type="number" step="0.01" className="input w-24" placeholder="Qty" value={item.quantity_ordered} onChange={e => setLine(i, 'quantity_ordered', e.target.value)} />
            <input type="number" step="0.01" className="input w-28" placeholder="Unit cost" value={item.unit_cost} onChange={e => setLine(i, 'unit_cost', e.target.value)} />
            <button className="btn-icon btn-ghost text-red-400" onClick={() => removeLine(i)}><Trash2 size={14} /></button>
          </div>
        ))}
        <button className="btn-secondary btn-sm mt-1" onClick={addLine}><Plus size={14} />Add item</button>
      </Modal>
    </div>
  )
}
