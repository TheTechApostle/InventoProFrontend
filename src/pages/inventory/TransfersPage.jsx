import React, { useState, useEffect, useCallback } from 'react'
import { inventoryApi, warehousesApi } from '../../api/services'
import { fmtDate } from '../../utils'
import { PageHeader, StatusBadge, EmptyState, Modal, FormField, TableWrapper, Spinner, Pagination } from '../../components/ui'
import toast from 'react-hot-toast'
import { Plus, Truck } from 'lucide-react'

export default function TransfersPage() {
  const [transfers, setTransfers] = useState([])
  const [loading, setLoading] = useState(true)
  const [warehouses, setWarehouses] = useState([])
  const [page, setPage] = useState(1)
  const [count, setCount] = useState(0)
  const [createModal, setCreateModal] = useState(false)
  const [receiveModal, setReceiveModal] = useState({ open: false, transfer: null })
  const [form, setForm] = useState({ from_warehouse: '', to_warehouse: '', expected_date: '', product_id: '', quantity: 1 })
  const [saving, setSaving] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    const r = await inventoryApi.listTransfers({ page, page_size: 20 })
    setTransfers(r.data.results || [])
    setCount(r.data.count || 0)
    setLoading(false)
  }, [page])

  useEffect(() => { load() }, [load])
  useEffect(() => { warehousesApi.list({ page_size: 100 }).then(r => setWarehouses(r.data.results || [])) }, [])

  const createTransfer = async () => {
    setSaving(true)
    try {
      await inventoryApi.createTransfer({
        from_warehouse: form.from_warehouse, to_warehouse: form.to_warehouse,
        expected_date: form.expected_date || null,
        items: [{ product: form.product_id, quantity_requested: Number(form.quantity) }],
      })
      toast.success('Transfer created')
      setCreateModal(false)
      load()
    } finally { setSaving(false) }
  }

  const confirmTransfer = async (id) => {
    await inventoryApi.confirmTransfer(id)
    toast.success('Transfer confirmed')
    load()
  }

  const sf = (k, v) => setForm(f => ({...f, [k]: v}))

  return (
    <div className="animate-fade-in">
      <PageHeader title="Stock transfers" subtitle="Move inventory between warehouses"
        actions={<button className="btn-primary" onClick={() => setCreateModal(true)}><Plus size={16} />New transfer</button>}
      />
      <div className="card">
        <TableWrapper>
          <thead><tr><th>Transfer #</th><th>From</th><th>To</th><th>Status</th><th>Expected</th><th></th></tr></thead>
          <tbody>
            {loading ? <tr><td colSpan={6} className="py-16 text-center"><Spinner /></td></tr>
            : transfers.length === 0 ? <tr><td colSpan={6}><EmptyState icon={Truck} title="No transfers yet" /></td></tr>
            : transfers.map(t => (
              <tr key={t.id}>
                <td className="font-mono font-semibold text-sm">{t.transfer_number}</td>
                <td className="text-slate-500">{t.from_warehouse_name}</td>
                <td className="text-slate-500">{t.to_warehouse_name}</td>
                <td><StatusBadge status={t.status} /></td>
                <td className="text-slate-400 text-sm">{fmtDate(t.expected_date)}</td>
                <td className="text-right">
                  {t.status === 'draft' && <button className="btn-secondary btn-sm" onClick={() => confirmTransfer(t.id)}>Confirm</button>}
                  {t.status === 'in_transit' && (
                    <button className="btn-primary btn-sm" onClick={async () => {
                      const r = await inventoryApi.getTransfer(t.id)
                      setReceiveModal({ open: true, transfer: r.data })
                    }}>Receive</button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </TableWrapper>
        <div className="flex justify-end px-4 py-3 border-t border-slate-100">
          <Pagination count={count} pageSize={20} page={page} onPage={setPage} />
        </div>
      </div>

      {/* Create modal */}
      <Modal open={createModal} onClose={() => setCreateModal(false)} title="New stock transfer" size="md"
        footer={<><button className="btn-secondary" onClick={() => setCreateModal(false)}>Cancel</button><button className="btn-primary" onClick={createTransfer} disabled={saving}>{saving && <Spinner size={14} className="text-white" />}Create</button></>}
      >
        <div className="grid grid-cols-2 gap-3">
          <FormField label="From warehouse"><select className="select" value={form.from_warehouse} onChange={e => sf('from_warehouse', e.target.value)}><option value="">Select</option>{warehouses.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}</select></FormField>
          <FormField label="To warehouse"><select className="select" value={form.to_warehouse} onChange={e => sf('to_warehouse', e.target.value)}><option value="">Select</option>{warehouses.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}</select></FormField>
          <FormField label="Product UUID" className="col-span-2"><input className="input font-mono text-sm" placeholder="Paste product ID" value={form.product_id} onChange={e => sf('product_id', e.target.value)} /></FormField>
          <FormField label="Quantity"><input type="number" step="0.01" className="input" value={form.quantity} onChange={e => sf('quantity', e.target.value)} /></FormField>
          <FormField label="Expected date"><input type="date" className="input" value={form.expected_date} onChange={e => sf('expected_date', e.target.value)} /></FormField>
        </div>
      </Modal>

      {/* Receive modal */}
      {receiveModal.transfer && (
        <ReceiveModal transfer={receiveModal.transfer} onClose={() => { setReceiveModal({ open: false, transfer: null }); load() }} />
      )}
    </div>
  )
}

function ReceiveModal({ transfer, onClose }) {
  const [qtys, setQtys] = useState(() => Object.fromEntries((transfer.items || []).map(i => [i.id, i.quantity_requested])))
  const [saving, setSaving] = useState(false)

  const save = async () => {
    setSaving(true)
    try {
      await inventoryApi.receiveTransfer(transfer.id, {
        items: Object.entries(qtys).map(([item_id, quantity_received]) => ({ item_id, quantity_received: Number(quantity_received) }))
      })
      toast.success('Transfer received and stock updated')
      onClose()
    } finally { setSaving(false) }
  }

  return (
    <Modal open title="Receive transfer" size="md" onClose={onClose}
      footer={<><button className="btn-secondary" onClick={onClose}>Cancel</button><button className="btn-primary" onClick={save} disabled={saving}>{saving && <Spinner size={14} className="text-white" />}Confirm receipt</button></>}
    >
      <p className="text-sm text-slate-500 mb-4">Confirm the quantities actually received.</p>
      {(transfer.items || []).map(item => (
        <div key={item.id} className="flex items-center gap-3 mb-3">
          <div className="flex-1"><p className="text-sm font-medium">{item.product_name}</p><p className="text-xs text-slate-400">{item.product_sku}</p></div>
          <input type="number" step="0.01" className="input w-28" value={qtys[item.id] || 0} onChange={e => setQtys(q => ({...q, [item.id]: e.target.value}))} />
        </div>
      ))}
    </Modal>
  )
}
