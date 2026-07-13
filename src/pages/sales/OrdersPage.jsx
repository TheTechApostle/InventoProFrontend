import React, { useState, useEffect, useCallback } from 'react'
import { salesApi } from '../../api/services'
import { useAuthStore } from '../../store/authStore'
import { fmt, fmtNumber, fmtDate, fmtDatetime, currencySymbol, titleCase } from '../../utils'
import { PageHeader, StatusBadge, Pagination, EmptyState, Modal, TableWrapper, Spinner } from '../../components/ui'
import toast from 'react-hot-toast'
import { ClipboardList, ChevronRight } from 'lucide-react'
import { useDebounce } from '../../hooks'

const STATUSES = ['draft','confirmed','processing','packed','shipped','delivered','cancelled','returned']

export default function OrdersPage() {
  const { tenant, permissions } = useAuthStore()
  const canVoid = permissions.includes('sales.void')
  const symbol = currencySymbol(tenant?.currency)

  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(1)
  const [count, setCount] = useState(0)
  const [detail, setDetail] = useState({ open: false, order: null, loading: false })
  const [paying, setPaying] = useState(false)
  const [payForm, setPayForm] = useState({ amount: 0, method: 'cash' })
  const [payModal, setPayModal] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    const r = await salesApi.listOrders({ page, page_size: 20, status: status || undefined })
    setOrders(r.data.results || [])
    setCount(r.data.count || 0)
    setLoading(false)
  }, [page, status])

  useEffect(() => { load() }, [load])

  const openDetail = async (id) => {
    setDetail({ open: true, order: null, loading: true })
    const r = await salesApi.getOrder(id)
    setDetail({ open: true, order: r.data.data, loading: false })
  }

  const confirmOrder = async (id) => {
    await salesApi.confirmOrder(id)
    toast.success('Order confirmed — stock deducted')
    load()
    if (detail.order?.id === id) openDetail(id)
  }

  const cancelOrder = async (id) => {
    if (!window.confirm('Cancel this order? Stock will be reversed.')) return
    await salesApi.cancelOrder(id, 'Cancelled via dashboard')
    toast.success('Order cancelled')
    load()
    setDetail({ open: false, order: null, loading: false })
  }

  const openPayModal = (order) => {
    setPayForm({ amount: order.amount_due, method: 'cash' })
    setPayModal(true)
  }

  const recordPayment = async () => {
    setPaying(true)
    try {
      await salesApi.payOrder(detail.order.id, payForm)
      toast.success('Payment recorded')
      setPayModal(false)
      openDetail(detail.order.id)
      load()
    } finally { setPaying(false) }
  }

  return (
    <div className="animate-fade-in">
      <PageHeader title="Sales orders" subtitle="All customer orders and invoices" />

      <div className="card p-4 mb-4">
        <div className="flex gap-2 flex-wrap">
          <button className={`btn-sm ${!status ? 'btn-primary' : 'btn-secondary'}`} onClick={() => { setStatus(''); setPage(1) }}>All</button>
          {STATUSES.map(s => (
            <button key={s} className={`btn-sm ${status === s ? 'btn-primary' : 'btn-secondary'}`} onClick={() => { setStatus(s); setPage(1) }}>
              {titleCase(s)}
            </button>
          ))}
        </div>
      </div>

      <div className="card">
        <TableWrapper>
          <thead><tr><th>Order #</th><th>Customer</th><th>Status</th><th>Payment</th><th className="text-right">Total</th><th>Date</th><th></th></tr></thead>
          <tbody>
            {loading ? <tr><td colSpan={7} className="py-16 text-center"><Spinner /></td></tr>
            : orders.length === 0 ? <tr><td colSpan={7}><EmptyState icon={ClipboardList} title="No orders found" /></td></tr>
            : orders.map(o => (
              <tr key={o.id} className="cursor-pointer" onClick={() => openDetail(o.id)}>
                <td className="font-mono font-semibold text-sm">{o.order_number}</td>
                <td className="text-slate-600">{o.customer_name || <span className="text-slate-400">Walk-in</span>}</td>
                <td><StatusBadge status={o.status} label={o.status_display} /></td>
                <td><StatusBadge status={o.payment_status} label={o.payment_status_display} /></td>
                <td className="text-right font-semibold">{fmt(o.total_amount, symbol)}</td>
                <td className="text-slate-400 text-sm">{fmtDate(o.order_date)}</td>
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

      {/* Order detail modal */}
      <Modal open={detail.open} onClose={() => setDetail({ open: false, order: null, loading: false })} title={`Order ${detail.order?.order_number || '…'}`} size="lg"
        footer={detail.order && (
          <>
            {detail.order.status === 'draft' && <button className="btn-primary" onClick={() => confirmOrder(detail.order.id)}>Confirm & deduct stock</button>}
            {detail.order.amount_due > 0 && detail.order.status !== 'cancelled' && <button className="btn-secondary" onClick={() => openPayModal(detail.order)}>Record payment</button>}
            {canVoid && !['cancelled','delivered'].includes(detail.order.status) && <button className="btn-danger" onClick={() => cancelOrder(detail.order.id)}>Cancel order</button>}
          </>
        )}
      >
        {detail.loading ? <div className="py-16 flex justify-center"><Spinner /></div>
        : detail.order && (
          <div>
            <div className="flex items-start justify-between mb-4">
              <div className="flex gap-2 flex-wrap">
                <StatusBadge status={detail.order.status} label={detail.order.status_display} />
                <StatusBadge status={detail.order.payment_status} label={detail.order.payment_status_display} />
              </div>
              <div className="text-right">
                <p className="text-xs text-slate-400">Total</p>
                <p className="text-xl font-bold">{fmt(detail.order.total_amount, symbol)}</p>
              </div>
            </div>
            <p className="text-sm text-slate-500 mb-4">{detail.order.customer_name || 'Walk-in customer'} · {fmtDate(detail.order.order_date)}</p>

            <table className="table mb-4">
              <thead><tr><th>Item</th><th className="text-right">Qty</th><th className="text-right">Price</th><th className="text-right">Total</th></tr></thead>
              <tbody>
                {(detail.order.items || []).map(i => (
                  <tr key={i.id}>
                    <td>{i.product_name}</td>
                    <td className="text-right">{fmtNumber(i.quantity)}</td>
                    <td className="text-right">{fmt(i.unit_price, symbol)}</td>
                    <td className="text-right font-semibold">{fmt(i.line_total, symbol)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="text-right text-sm space-y-1 text-slate-500">
              <div className="flex justify-end gap-4"><span>Subtotal</span><span>{fmt(detail.order.subtotal, symbol)}</span></div>
              <div className="flex justify-end gap-4"><span>Tax</span><span>{fmt(detail.order.tax_amount, symbol)}</span></div>
              <div className="flex justify-end gap-4 font-bold text-slate-800"><span>Total due</span><span>{fmt(detail.order.amount_due, symbol)}</span></div>
            </div>
          </div>
        )}
      </Modal>

      {/* Pay modal */}
      <Modal open={payModal} onClose={() => setPayModal(false)} title="Record payment" size="sm"
        footer={<><button className="btn-secondary" onClick={() => setPayModal(false)}>Cancel</button><button className="btn-primary" onClick={recordPayment} disabled={paying}>{paying && <Spinner size={14} className="text-white" />}Record</button></>}
      >
        <div className="space-y-3">
          <div><label className="label">Amount</label><input type="number" step="0.01" className="input" value={payForm.amount} onChange={e => setPayForm(f => ({...f, amount: e.target.value}))} /></div>
          <div><label className="label">Method</label>
            <select className="select" value={payForm.method} onChange={e => setPayForm(f => ({...f, method: e.target.value}))}>
              {[['cash','Cash'],['card','Card'],['transfer','Bank transfer'],['mobile_money','Mobile money'],['credit','Store credit']].map(([v,l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </div>
        </div>
      </Modal>
    </div>
  )
}
