import React, { useState, useEffect } from 'react'
import { warehousesApi } from '../../api/services'
import { useAuthStore } from '../../store/authStore'
import { PageHeader, EmptyState, Modal, FormField, Spinner } from '../../components/ui'
import toast from 'react-hot-toast'
import { Plus, Building2, Edit, Star } from 'lucide-react'

export default function WarehousesPage() {
  const { permissions } = useAuthStore()
  const canManage = permissions.includes('settings.manage') || permissions.includes('inventory.create')
  const [warehouses, setWarehouses] = useState([])
  const [loading, setLoading] = useState(true)
  const [modal, setModal] = useState({ open: false, wh: null })
  const [form, setForm] = useState({ name: '', code: '', address: '', city: '', country: 'Nigeria', is_default: false })
  const [saving, setSaving] = useState(false)

  const load = async () => {
    setLoading(true)
    const r = await warehousesApi.list({ page_size: 100 })
    setWarehouses(r.data.results || [])
    setLoading(false)
  }

  useEffect(() => { load() }, [])

  const openCreate = () => { setForm({ name: '', code: '', address: '', city: '', country: 'Nigeria', is_default: false }); setModal({ open: true, wh: null }) }
  const openEdit = (w) => { setForm({ name: w.name, code: w.code, address: w.address || '', city: w.city || '', country: w.country || '', is_default: w.is_default }); setModal({ open: true, wh: w }) }

  const save = async () => {
    setSaving(true)
    try {
      if (modal.wh) { await warehousesApi.update(modal.wh.id, form); toast.success('Warehouse updated') }
      else { await warehousesApi.create(form); toast.success('Warehouse created') }
      setModal({ open: false, wh: null }); load()
    } finally { setSaving(false) }
  }

  const sf = (k, v) => setForm(f => ({...f, [k]: v}))

  if (loading) return <div className="flex justify-center py-20"><Spinner size={28} /></div>

  return (
    <div className="animate-fade-in">
      <PageHeader title="Warehouses" subtitle="Manage your storage locations"
        actions={canManage && <button className="btn-primary" onClick={openCreate}><Plus size={16} />Add warehouse</button>}
      />
      {warehouses.length === 0 ? (
        <EmptyState icon={Building2} title="No warehouses yet" description="Add your first warehouse to start tracking inventory" />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {warehouses.map(w => (
            <div key={w.id} className="card p-5">
              <div className="flex items-start justify-between mb-3">
                <div className="w-10 h-10 rounded-xl bg-brand-50 flex items-center justify-center">
                  <Building2 size={18} className="text-brand-600" />
                </div>
                <div className="flex gap-1">
                  {w.is_default && <span className="badge badge-green"><Star size={10} />Default</span>}
                  {canManage && <button className="btn-icon btn-ghost text-slate-400" onClick={() => openEdit(w)}><Edit size={14} /></button>}
                </div>
              </div>
              <p className="font-bold text-slate-800">{w.name}</p>
              <p className="text-xs font-mono text-slate-400 mb-2">{w.code}</p>
              <p className="text-sm text-slate-500">{w.address || 'No address'}</p>
              <p className="text-xs text-slate-400">{[w.city, w.country].filter(Boolean).join(', ')}</p>
            </div>
          ))}
        </div>
      )}

      <Modal open={modal.open} onClose={() => setModal({ open: false, wh: null })} title={modal.wh ? 'Edit warehouse' : 'Add warehouse'} size="md"
        footer={<><button className="btn-secondary" onClick={() => setModal({ open: false, wh: null })}>Cancel</button><button className="btn-primary" onClick={save} disabled={saving}>{saving && <Spinner size={14} className="text-white" />}Save</button></>}
      >
        <div className="grid grid-cols-2 gap-3">
          <FormField label="Name" required className="col-span-2"><input className="input" value={form.name} onChange={e => sf('name', e.target.value)} /></FormField>
          <FormField label="Code" required><input className="input font-mono" value={form.code} onChange={e => sf('code', e.target.value.toUpperCase())} /></FormField>
          <FormField label="City"><input className="input" value={form.city} onChange={e => sf('city', e.target.value)} /></FormField>
          <FormField label="Address" className="col-span-2"><textarea className="input" rows={2} value={form.address} onChange={e => sf('address', e.target.value)} /></FormField>
          <div className="col-span-2 flex items-center gap-2">
            <input type="checkbox" id="whDefault" checked={form.is_default} onChange={e => sf('is_default', e.target.checked)} className="rounded" />
            <label htmlFor="whDefault" className="text-sm text-slate-600">Set as default warehouse</label>
          </div>
        </div>
      </Modal>
    </div>
  )
}
