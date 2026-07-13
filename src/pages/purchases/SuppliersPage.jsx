import React, { useState, useEffect } from 'react'
import { purchasesApi } from '../../api/services'
import { fmt, currencySymbol } from '../../utils'
import { PageHeader, EmptyState, Modal, FormField, TableWrapper, Spinner } from '../../components/ui'
import toast from 'react-hot-toast'
import { Plus, Store, Edit } from 'lucide-react'
import { useAuthStore } from '../../store/authStore'

export default function SuppliersPage() {
  const { tenant } = useAuthStore()
  const symbol = currencySymbol(tenant?.currency)
  const [suppliers, setSuppliers] = useState([])
  const [loading, setLoading] = useState(true)
  const [modal, setModal] = useState({ open: false, supplier: null })
  const [form, setForm] = useState({ name: '', contact_person: '', phone: '', email: '', payment_terms: '' })
  const [saving, setSaving] = useState(false)

  const load = async () => {
    setLoading(true)
    const r = await purchasesApi.listSuppliers({ page_size: 200 })
    setSuppliers(r.data.results || [])
    setLoading(false)
  }

  useEffect(() => { load() }, [])
  const openCreate = () => { setForm({ name: '', contact_person: '', phone: '', email: '', payment_terms: '' }); setModal({ open: true, supplier: null }) }
  const openEdit = (s) => { setForm({ name: s.name, contact_person: s.contact_person || '', phone: s.phone || '', email: s.email || '', payment_terms: s.payment_terms || '' }); setModal({ open: true, supplier: s }) }

  const save = async () => {
    setSaving(true)
    try {
      if (modal.supplier) { await purchasesApi.updateSupplier(modal.supplier.id, form); toast.success('Supplier updated') }
      else { await purchasesApi.createSupplier(form); toast.success('Supplier created') }
      setModal({ open: false, supplier: null }); load()
    } finally { setSaving(false) }
  }

  const sf = (k, v) => setForm(f => ({...f, [k]: v}))

  return (
    <div className="animate-fade-in">
      <PageHeader title="Suppliers" subtitle="Manage your vendor relationships"
        actions={<button className="btn-primary" onClick={openCreate}><Plus size={16} />Add supplier</button>}
      />
      <div className="card">
        <TableWrapper>
          <thead><tr><th>Supplier</th><th>Contact</th><th>Phone</th><th>Terms</th><th className="text-right">Outstanding</th><th></th></tr></thead>
          <tbody>
            {loading ? <tr><td colSpan={6} className="py-16 text-center"><Spinner /></td></tr>
            : suppliers.length === 0 ? <tr><td colSpan={6}><EmptyState icon={Store} title="No suppliers yet" /></td></tr>
            : suppliers.map(s => (
              <tr key={s.id}>
                <td className="font-semibold">{s.name}</td>
                <td className="text-slate-500">{s.contact_person || '—'}</td>
                <td className="text-slate-500">{s.phone || '—'}</td>
                <td className="text-slate-400 text-sm">{s.payment_terms || '—'}</td>
                <td className={`text-right font-semibold ${s.outstanding_balance > 0 ? 'text-red-500' : ''}`}>{fmt(s.outstanding_balance, symbol)}</td>
                <td><button className="btn-icon btn-ghost text-slate-400" onClick={() => openEdit(s)}><Edit size={14} /></button></td>
              </tr>
            ))}
          </tbody>
        </TableWrapper>
      </div>
      <Modal open={modal.open} onClose={() => setModal({ open: false, supplier: null })} title={modal.supplier ? 'Edit supplier' : 'Add supplier'} size="md"
        footer={<><button className="btn-secondary" onClick={() => setModal({ open: false, supplier: null })}>Cancel</button><button className="btn-primary" onClick={save} disabled={saving}>{saving && <Spinner size={14} className="text-white" />}Save</button></>}
      >
        <FormField label="Company name" required><input className="input" value={form.name} onChange={e => sf('name', e.target.value)} /></FormField>
        <div className="grid grid-cols-2 gap-3">
          <FormField label="Contact person"><input className="input" value={form.contact_person} onChange={e => sf('contact_person', e.target.value)} /></FormField>
          <FormField label="Phone"><input className="input" value={form.phone} onChange={e => sf('phone', e.target.value)} /></FormField>
        </div>
        <FormField label="Email"><input type="email" className="input" value={form.email} onChange={e => sf('email', e.target.value)} /></FormField>
        <FormField label="Payment terms"><input className="input" placeholder="e.g. Net 30" value={form.payment_terms} onChange={e => sf('payment_terms', e.target.value)} /></FormField>
      </Modal>
    </div>
  )
}
