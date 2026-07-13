// CustomersPage.jsx
import React, { useState, useEffect, useCallback } from 'react'
import { salesApi } from '../../api/services'
import { fmt, currencySymbol, fmtNumber } from '../../utils'
import { PageHeader, SearchInput, EmptyState, Modal, FormField, TableWrapper, Spinner, Pagination } from '../../components/ui'
import toast from 'react-hot-toast'
import { Plus, Users, Edit } from 'lucide-react'
import { useAuthStore } from '../../store/authStore'
import { useDebounce } from '../../hooks'

export default function CustomersPage() {
  const { tenant } = useAuthStore()
  const symbol = currencySymbol(tenant?.currency)
  const [customers, setCustomers] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [count, setCount] = useState(0)
  const [modal, setModal] = useState({ open: false, customer: null })
  const [form, setForm] = useState({ first_name: '', last_name: '', phone: '', email: '', address: '' })
  const [saving, setSaving] = useState(false)
  const dSearch = useDebounce(search, 350)

  const load = useCallback(async () => {
    setLoading(true)
    const r = await salesApi.listCustomers({ page, page_size: 20, search: dSearch || undefined })
    setCustomers(r.data.results || [])
    setCount(r.data.count || 0)
    setLoading(false)
  }, [page, dSearch])

  useEffect(() => { load() }, [load])

  const openCreate = () => { setForm({ first_name: '', last_name: '', phone: '', email: '', address: '' }); setModal({ open: true, customer: null }) }
  const openEdit = (c) => { setForm({ first_name: c.first_name, last_name: c.last_name || '', phone: c.phone || '', email: c.email || '', address: c.address || '' }); setModal({ open: true, customer: c }) }

  const save = async () => {
    setSaving(true)
    try {
      if (modal.customer) { await salesApi.updateCustomer(modal.customer.id, form); toast.success('Customer updated') }
      else { await salesApi.createCustomer(form); toast.success('Customer created') }
      setModal({ open: false, customer: null }); load()
    } finally { setSaving(false) }
  }

  const sf = (k, v) => setForm(f => ({...f, [k]: v}))

  return (
    <div className="animate-fade-in">
      <PageHeader title="Customers" subtitle="Manage customer relationships"
        actions={<button className="btn-primary" onClick={openCreate}><Plus size={16} />Add customer</button>}
      />
      <div className="card p-4 mb-4">
        <SearchInput value={search} onChange={setSearch} placeholder="Search by name, phone, or email…" />
      </div>
      <div className="card">
        <TableWrapper>
          <thead><tr><th>Customer</th><th>Phone</th><th>Email</th><th className="text-right">Outstanding</th><th></th></tr></thead>
          <tbody>
            {loading ? <tr><td colSpan={5} className="py-16 text-center"><Spinner /></td></tr>
            : customers.length === 0 ? <tr><td colSpan={5}><EmptyState icon={Users} title="No customers yet" /></td></tr>
            : customers.map(c => (
              <tr key={c.id}>
                <td className="font-semibold">{c.full_name}</td>
                <td className="text-slate-500">{c.phone || '—'}</td>
                <td className="text-slate-500">{c.email || '—'}</td>
                <td className={`text-right font-semibold ${c.outstanding_balance > 0 ? 'text-red-500' : 'text-slate-700'}`}>{fmt(c.outstanding_balance, symbol)}</td>
                <td><button className="btn-icon btn-ghost text-slate-400" onClick={() => openEdit(c)}><Edit size={14} /></button></td>
              </tr>
            ))}
          </tbody>
        </TableWrapper>
        <div className="flex items-center justify-between px-4 py-3 border-t border-slate-100">
          <span className="text-xs text-slate-400">{count} customers</span>
          <Pagination count={count} pageSize={20} page={page} onPage={setPage} />
        </div>
      </div>
      <Modal open={modal.open} onClose={() => setModal({ open: false, customer: null })} title={modal.customer ? 'Edit customer' : 'Add customer'} size="md"
        footer={<><button className="btn-secondary" onClick={() => setModal({ open: false, customer: null })}>Cancel</button><button className="btn-primary" onClick={save} disabled={saving}>{saving && <Spinner size={14} className="text-white" />}Save</button></>}
      >
        <div className="grid grid-cols-2 gap-3">
          <FormField label="First name" required><input className="input" value={form.first_name} onChange={e => sf('first_name', e.target.value)} /></FormField>
          <FormField label="Last name"><input className="input" value={form.last_name} onChange={e => sf('last_name', e.target.value)} /></FormField>
          <FormField label="Phone"><input className="input" value={form.phone} onChange={e => sf('phone', e.target.value)} /></FormField>
          <FormField label="Email"><input type="email" className="input" value={form.email} onChange={e => sf('email', e.target.value)} /></FormField>
          <FormField label="Address" className="col-span-2"><textarea className="input" rows={2} value={form.address} onChange={e => sf('address', e.target.value)} /></FormField>
        </div>
      </Modal>
    </div>
  )
}
