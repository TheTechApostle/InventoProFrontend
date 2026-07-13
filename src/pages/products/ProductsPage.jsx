import React, { useState, useEffect, useCallback } from 'react'
import { productsApi } from '../../api/services'
import { useAuthStore } from '../../store/authStore'
import { fmt, fmtNumber } from '../../utils'
import {
  PageHeader, SearchInput, StatusBadge, Pagination, LoadingScreen,
  EmptyState, Modal, FormField, TableWrapper, Spinner
} from '../../components/ui'
import toast from 'react-hot-toast'
import { Plus, Package, Edit, Trash2, AlertTriangle } from 'lucide-react'
import { useDebounce } from '../../hooks'

const PRODUCT_TYPES = [
  { value: 'simple', label: 'Simple product' },
  { value: 'variant', label: 'With variants' },
  { value: 'bundle', label: 'Bundle / Kit' },
  { value: 'service', label: 'Service' },
]

export default function ProductsPage() {
  const { tenant, permissions } = useAuthStore()
  const canManage = permissions.includes('products.create')
  const symbol = tenant?.currency_symbol || '₦'

  const [products, setProducts] = useState([])
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('')
  const [page, setPage] = useState(1)
  const [count, setCount] = useState(0)
  const [showLowStock, setShowLowStock] = useState(false)
  const [modal, setModal] = useState({ open: false, product: null })
  const [saving, setSaving] = useState(false)
  const dSearch = useDebounce(search, 350)

  const [form, setForm] = useState({
    name: '', sku: '', barcode: '', product_type: 'simple', category: '',
    cost_price: 0, selling_price: 0, reorder_point: 0, reorder_quantity: 0,
    description: '', track_inventory: true, unit_of_measure: 'piece',
  })

  const load = useCallback(async () => {
    setLoading(true)
    try {
      if (showLowStock) {
        const r = await productsApi.lowStock()
        setProducts(r.data.data || [])
        setCount((r.data.data || []).length)
      } else {
        const r = await productsApi.list({ page, page_size: 20, search: dSearch || undefined, category: category || undefined })
        setProducts(r.data.results || [])
        setCount(r.data.count || 0)
      }
    } finally { setLoading(false) }
  }, [page, dSearch, category, showLowStock])

  useEffect(() => { load() }, [load])
  useEffect(() => { productsApi.listCategories({ page_size: 200 }).then(r => setCategories(r.data.results || [])) }, [])

  const openCreate = () => {
    setForm({ name: '', sku: '', barcode: '', product_type: 'simple', category: '', cost_price: 0, selling_price: 0, reorder_point: 0, reorder_quantity: 0, description: '', track_inventory: true, unit_of_measure: 'piece' })
    setModal({ open: true, product: null })
  }

  const openEdit = (p) => {
    setForm({ ...p, category: p.category || '' })
    setModal({ open: true, product: p })
  }

  const save = async () => {
    if (!form.name || !form.sku) { toast.error('Name and SKU are required'); return }
    setSaving(true)
    try {
      if (modal.product) {
        await productsApi.update(modal.product.id, form)
        toast.success('Product updated')
      } else {
        await productsApi.create(form)
        toast.success('Product created')
      }
      setModal({ open: false, product: null })
      load()
    } finally { setSaving(false) }
  }

  const remove = async (id) => {
    if (!window.confirm('Delete this product?')) return
    await productsApi.delete(id)
    toast.success('Product deleted')
    load()
  }

  const sf = (k, v) => setForm(f => ({ ...f, [k]: v }))

  return (
    <div className="animate-fade-in">
      <PageHeader
        title="Products"
        subtitle="Manage your product catalog"
        actions={canManage && (
          <button className="btn-primary" onClick={openCreate}>
            <Plus size={16} /> Add product
          </button>
        )}
      />

      {/* Filters */}
      <div className="card p-4 mb-4">
        <div className="flex flex-wrap gap-3 items-center">
          <SearchInput value={search} onChange={setSearch} placeholder="Search products…" className="flex-1 min-w-48" />
          <select className="select w-44" value={category} onChange={e => { setCategory(e.target.value); setPage(1) }}>
            <option value="">All categories</option>
            {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <button
            className={showLowStock ? 'btn-primary btn-sm' : 'btn-secondary btn-sm'}
            onClick={() => { setShowLowStock(v => !v); setPage(1) }}
          >
            <AlertTriangle size={14} /> Low stock only
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="card">
        <TableWrapper>
          <thead>
            <tr>
              <th>Product</th><th>SKU</th><th>Category</th>
              <th className="text-right">Cost</th><th className="text-right">Price</th>
              <th className="text-right">Margin</th><th>Type</th><th></th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={8} className="py-16 text-center"><Spinner /></td></tr>
            ) : products.length === 0 ? (
              <tr><td colSpan={8}><EmptyState icon={Package} title="No products found" description="Add your first product to get started" /></td></tr>
            ) : products.map(p => (
              <tr key={p.id}>
                <td>
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-brand-50 flex items-center justify-center flex-shrink-0">
                      <Package size={14} className="text-brand-500" />
                    </div>
                    <span className="font-semibold text-slate-700">{p.name}</span>
                  </div>
                </td>
                <td className="text-slate-500 text-xs font-mono">{p.sku}</td>
                <td className="text-slate-500">{p.category_name || '—'}</td>
                <td className="text-right">{fmt(p.cost_price, symbol)}</td>
                <td className="text-right font-semibold">{fmt(p.selling_price, symbol)}</td>
                <td className="text-right">{(p.margin_percentage || 0).toFixed(1)}%</td>
                <td><StatusBadge status={p.is_active ? 'confirmed' : 'cancelled'} label={p.is_active ? 'Active' : 'Inactive'} /></td>
                <td>
                  {canManage && (
                    <div className="flex items-center gap-1 justify-end">
                      <button className="btn-icon btn-ghost text-slate-400" onClick={() => openEdit(p)}><Edit size={14} /></button>
                      <button className="btn-icon btn-ghost text-red-400 hover:text-red-600" onClick={() => remove(p.id)}><Trash2 size={14} /></button>
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </TableWrapper>
        <div className="flex items-center justify-between px-4 py-3 border-t border-slate-100">
          <span className="text-xs text-slate-400">{count} products total</span>
          <Pagination count={count} pageSize={20} page={page} onPage={setPage} />
        </div>
      </div>

      {/* Create/Edit Modal */}
      <Modal
        open={modal.open}
        onClose={() => setModal({ open: false, product: null })}
        title={modal.product ? 'Edit product' : 'Add product'}
        size="lg"
        footer={
          <>
            <button className="btn-secondary" onClick={() => setModal({ open: false, product: null })}>Cancel</button>
            <button className="btn-primary" onClick={save} disabled={saving}>
              {saving && <Spinner size={14} className="text-white" />}
              {modal.product ? 'Save changes' : 'Create product'}
            </button>
          </>
        }
      >
        <div className="grid grid-cols-2 gap-4">
          <FormField label="Product name" required className="col-span-2">
            <input className="input" value={form.name} onChange={e => sf('name', e.target.value)} required />
          </FormField>
          <FormField label="SKU" required>
            <input className="input font-mono" value={form.sku} onChange={e => sf('sku', e.target.value)} required />
          </FormField>
          <FormField label="Barcode">
            <input className="input" value={form.barcode} onChange={e => sf('barcode', e.target.value)} />
          </FormField>
          <FormField label="Category">
            <select className="select" value={form.category} onChange={e => sf('category', e.target.value)}>
              <option value="">None</option>
              {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </FormField>
          <FormField label="Product type">
            <select className="select" value={form.product_type} onChange={e => sf('product_type', e.target.value)}>
              {PRODUCT_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
            </select>
          </FormField>
          <FormField label="Cost price">
            <input type="number" step="0.01" className="input" value={form.cost_price} onChange={e => sf('cost_price', e.target.value)} />
          </FormField>
          <FormField label="Selling price">
            <input type="number" step="0.01" className="input" value={form.selling_price} onChange={e => sf('selling_price', e.target.value)} />
          </FormField>
          <FormField label="Reorder point">
            <input type="number" step="0.01" className="input" value={form.reorder_point} onChange={e => sf('reorder_point', e.target.value)} />
          </FormField>
          <FormField label="Unit of measure">
            <input className="input" value={form.unit_of_measure} onChange={e => sf('unit_of_measure', e.target.value)} placeholder="piece, kg, litre…" />
          </FormField>
          <FormField label="Description" className="col-span-2">
            <textarea className="input" rows={3} value={form.description} onChange={e => sf('description', e.target.value)} />
          </FormField>
          <div className="col-span-2 flex items-center gap-2">
            <input type="checkbox" id="trackInv" checked={form.track_inventory} onChange={e => sf('track_inventory', e.target.checked)} className="rounded border-slate-300" />
            <label htmlFor="trackInv" className="text-sm text-slate-600">Track inventory for this product</label>
          </div>
        </div>
      </Modal>
    </div>
  )
}
