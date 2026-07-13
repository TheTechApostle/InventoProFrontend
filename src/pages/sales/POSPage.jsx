import React, { useState, useEffect, useCallback } from 'react'
import { salesApi, productsApi, warehousesApi } from '../../api/services'
import { useAuthStore } from '../../store/authStore'
import { fmt, fmtNumber, currencySymbol } from '../../utils'
import { SearchInput, Modal, FormField, Spinner, EmptyState } from '../../components/ui'
import toast from 'react-hot-toast'
import { ShoppingCart, Plus, Minus, X, Lock, Unlock, Package } from 'lucide-react'
import { useDebounce } from '../../hooks'

export default function POSPage() {
  const { tenant } = useAuthStore()
  const symbol = currencySymbol(tenant?.currency)
  const taxRate = Number(tenant?.default_tax_rate || 7.5)

  const [session, setSession] = useState(null)
  const [loading, setLoading] = useState(true)
  const [products, setProducts] = useState([])
  const [warehouses, setWarehouses] = useState([])
  const [cart, setCart] = useState([])
  const [search, setSearch] = useState('')
  const [openModal, setOpenModal] = useState(false)
  const [closeModal, setCloseModal] = useState(false)
  const [chargeModal, setChargeModal] = useState(false)
  const [openForm, setOpenForm] = useState({ warehouse: '', opening_float: 0 })
  const [closeForm, setCloseForm] = useState({ closing_float: 0, notes: '' })
  const [payMethod, setPayMethod] = useState('cash')
  const [saving, setSaving] = useState(false)
  const dSearch = useDebounce(search, 250)

  useEffect(() => {
    Promise.all([
      salesApi.currentPos().then(r => setSession(r.data.data)),
      warehousesApi.list({ page_size: 100 }).then(r => setWarehouses(r.data.results || [])),
    ]).finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    if (!session) return
    productsApi.list({ page_size: 60, search: dSearch || undefined, is_active: true }).then(r => setProducts(r.data.results || []))
  }, [dSearch, session])

  const addToCart = (p) => {
    setCart(prev => {
      const ex = prev.find(i => i.id === p.id)
      if (ex) return prev.map(i => i.id === p.id ? { ...i, qty: i.qty + 1 } : i)
      return [...prev, { id: p.id, name: p.name, price: Number(p.selling_price), cost: Number(p.cost_price || 0), qty: 1 }]
    })
  }

  const updateQty = (id, delta) => {
    setCart(prev => {
      const updated = prev.map(i => i.id === id ? { ...i, qty: i.qty + delta } : i)
      return updated.filter(i => i.qty > 0)
    })
  }

  const subtotal = cart.reduce((s, i) => s + i.price * i.qty, 0)
  const tax = subtotal * taxRate / 100
  const total = subtotal + tax

  const openSession = async () => {
    setSaving(true)
    try {
      const r = await salesApi.openPos(openForm)
      setSession(r.data.data)
      toast.success('Session opened')
      setOpenModal(false)
    } finally { setSaving(false) }
  }

  const closeSession = async () => {
    setSaving(true)
    try {
      await salesApi.closePos(session.id, closeForm)
      toast.success('Session closed')
      setSession(null)
      setCart([])
      setCloseModal(false)
    } finally { setSaving(false) }
  }

  const completeSale = async () => {
    if (cart.length === 0) { toast.error('Cart is empty'); return }
    setSaving(true)
    try {
      const order = await salesApi.createOrder({
        warehouse: session.warehouse,
        sale_channel: 'pos',
        pos_session: session.id,
        items: cart.map(i => ({ product: i.id, quantity: i.qty, unit_price: i.price, cost_price: i.cost })),
      })
      const orderId = order.data.data.id
      await salesApi.confirmOrder(orderId)
      await salesApi.payOrder(orderId, { amount: total, method: payMethod })
      toast.success(`Sale of ${fmt(total, symbol)} completed!`)
      setCart([])
      setChargeModal(false)
    } finally { setSaving(false) }
  }

  if (loading) return <div className="flex justify-center py-20"><Spinner size={28} /></div>

  // No session — show open session screen
  if (!session) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="card p-8 w-full max-w-sm text-center">
          <div className="w-16 h-16 rounded-2xl bg-brand-50 flex items-center justify-center mx-auto mb-4">
            <ShoppingCart size={28} className="text-brand-600" />
          </div>
          <h2 className="font-bold text-slate-800 text-lg mb-1">Open a POS session</h2>
          <p className="text-sm text-slate-500 mb-6">Start your shift to begin selling</p>
          <button className="btn-primary w-full" onClick={() => setOpenModal(true)}>
            <Unlock size={16} /> Open session
          </button>
        </div>

        <Modal open={openModal} onClose={() => setOpenModal(false)} title="Open POS session" size="sm"
          footer={<><button className="btn-secondary" onClick={() => setOpenModal(false)}>Cancel</button><button className="btn-primary" onClick={openSession} disabled={saving}>{saving && <Spinner size={14} className="text-white" />}Open session</button></>}
        >
          <FormField label="Warehouse">
            <select className="select" value={openForm.warehouse} onChange={e => setOpenForm(f => ({...f, warehouse: e.target.value}))}>
              <option value="">Select warehouse</option>
              {warehouses.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
            </select>
          </FormField>
          <FormField label="Opening float">
            <input type="number" step="0.01" className="input" value={openForm.opening_float} onChange={e => setOpenForm(f => ({...f, opening_float: e.target.value}))} />
          </FormField>
        </Modal>
      </div>
    )
  }

  return (
    <div className="animate-fade-in h-full">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h1 className="text-xl font-bold text-slate-800">Point of sale</h1>
          <p className="text-sm text-slate-500 flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-400 inline-block"></span>
            Session open · Float {fmt(session.opening_float, symbol)}
          </p>
        </div>
        <button className="btn-secondary" onClick={() => setCloseModal(true)}>
          <Lock size={15} /> Close session
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 h-[calc(100vh-180px)]">
        {/* Product grid */}
        <div className="lg:col-span-2 flex flex-col gap-3 min-h-0">
          <SearchInput value={search} onChange={setSearch} placeholder="Search or scan barcode…" />
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 overflow-y-auto flex-1 pr-1">
            {products.length === 0 ? (
              <div className="col-span-3"><EmptyState icon={Package} title="No products found" /></div>
            ) : products.map(p => (
              <button
                key={p.id}
                onClick={() => addToCart(p)}
                className="bg-white border border-slate-200 rounded-xl p-3 text-left hover:border-brand-400 hover:shadow-card transition-all active:scale-95"
              >
                <div className="w-full aspect-square bg-brand-50 rounded-lg flex items-center justify-center mb-2">
                  <Package size={22} className="text-brand-400" />
                </div>
                <p className="text-sm font-semibold text-slate-700 truncate">{p.name}</p>
                <p className="text-xs text-brand-600 font-bold">{fmt(p.selling_price, symbol)}</p>
              </button>
            ))}
          </div>
        </div>

        {/* Cart panel */}
        <div className="card flex flex-col min-h-0">
          <div className="card-header">
            <span className="font-semibold text-slate-700 text-sm">Current order</span>
            {cart.length > 0 && <button className="text-xs text-red-500 hover:text-red-700" onClick={() => setCart([])}>Clear all</button>}
          </div>
          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {cart.length === 0 ? (
              <EmptyState icon={ShoppingCart} title="Cart is empty" description="Tap a product to add it" />
            ) : cart.map(item => (
              <div key={item.id} className="flex items-center gap-3">
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-slate-700 truncate">{item.name}</p>
                  <p className="text-xs text-slate-400">{fmt(item.price, symbol)} each</p>
                </div>
                <div className="flex items-center gap-1">
                  <button className="btn-icon btn-ghost w-6 h-6" onClick={() => updateQty(item.id, -1)}><Minus size={12} /></button>
                  <span className="w-6 text-center text-sm font-semibold">{item.qty}</span>
                  <button className="btn-icon btn-ghost w-6 h-6" onClick={() => updateQty(item.id, 1)}><Plus size={12} /></button>
                </div>
                <span className="text-sm font-bold text-slate-700 w-20 text-right">{fmt(item.price * item.qty, symbol)}</span>
                <button className="btn-icon btn-ghost text-red-400 w-6 h-6" onClick={() => setCart(c => c.filter(i => i.id !== item.id))}><X size={12} /></button>
              </div>
            ))}
          </div>
          {cart.length > 0 && (
            <div className="p-4 border-t border-slate-100 space-y-2">
              <div className="flex justify-between text-sm text-slate-500"><span>Subtotal</span><span>{fmt(subtotal, symbol)}</span></div>
              <div className="flex justify-between text-sm text-slate-500"><span>Tax ({taxRate}%)</span><span>{fmt(tax, symbol)}</span></div>
              <div className="flex justify-between font-bold text-slate-800"><span>Total</span><span className="text-lg">{fmt(total, symbol)}</span></div>
              <button className="btn-primary w-full mt-2" onClick={() => setChargeModal(true)}>
                Charge {fmt(total, symbol)}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Charge modal */}
      <Modal open={chargeModal} onClose={() => setChargeModal(false)} title="Complete sale" size="sm"
        footer={<><button className="btn-secondary" onClick={() => setChargeModal(false)}>Cancel</button><button className="btn-primary" onClick={completeSale} disabled={saving}>{saving && <Spinner size={14} className="text-white" />}Confirm payment</button></>}
      >
        <div className="text-center mb-4">
          <p className="text-slate-500 text-sm">Total due</p>
          <p className="text-3xl font-bold text-slate-800">{fmt(total, symbol)}</p>
        </div>
        <FormField label="Payment method">
          <select className="select" value={payMethod} onChange={e => setPayMethod(e.target.value)}>
            {[['cash','Cash'],['card','Card (POS)'],['transfer','Bank transfer'],['mobile_money','Mobile money']].map(([v,l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </FormField>
      </Modal>

      {/* Close session modal */}
      <Modal open={closeModal} onClose={() => setCloseModal(false)} title="Close session" size="sm"
        footer={<><button className="btn-secondary" onClick={() => setCloseModal(false)}>Cancel</button><button className="btn-danger" onClick={closeSession} disabled={saving}>{saving && <Spinner size={14} className="text-white" />}Close session</button></>}
      >
        <FormField label="Closing float (cash counted)">
          <input type="number" step="0.01" className="input" value={closeForm.closing_float} onChange={e => setCloseForm(f => ({...f, closing_float: e.target.value}))} />
        </FormField>
        <FormField label="Notes">
          <textarea className="input" rows={2} value={closeForm.notes} onChange={e => setCloseForm(f => ({...f, notes: e.target.value}))} placeholder="Any discrepancies?" />
        </FormField>
      </Modal>
    </div>
  )
}
