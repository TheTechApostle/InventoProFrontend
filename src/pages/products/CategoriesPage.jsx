import React, { useState, useEffect } from 'react'
import { productsApi } from '../../api/services'
import { useAuthStore } from '../../store/authStore'
import { PageHeader, EmptyState, Modal, FormField, TableWrapper, Spinner, StatusBadge } from '../../components/ui'
import toast from 'react-hot-toast'
import { Plus, Tag, Edit, Trash2 } from 'lucide-react'

export default function CategoriesPage() {
  const { permissions } = useAuthStore()
  const canManage = permissions.includes('products.create')
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(true)
  const [modal, setModal] = useState({ open: false, cat: null })
  const [form, setForm] = useState({ name: '', parent: '', description: '' })
  const [saving, setSaving] = useState(false)

  const load = async () => {
    setLoading(true)
    const r = await productsApi.listCategories({ page_size: 200 })
    setCategories(r.data.results || [])
    setLoading(false)
  }

  useEffect(() => { load() }, [])

  const openCreate = () => { setForm({ name: '', parent: '', description: '' }); setModal({ open: true, cat: null }) }
  const openEdit = (c) => { setForm({ name: c.name, parent: c.parent || '', description: c.description || '' }); setModal({ open: true, cat: c }) }

  const save = async () => {
    if (!form.name) { toast.error('Name is required'); return }
    setSaving(true)
    try {
      const payload = { ...form, parent: form.parent || null }
      if (modal.cat) { await productsApi.updateCategory(modal.cat.id, payload); toast.success('Category updated') }
      else { await productsApi.createCategory(payload); toast.success('Category created') }
      setModal({ open: false, cat: null })
      load()
    } finally { setSaving(false) }
  }

  const remove = async (id) => {
    if (!window.confirm('Delete this category?')) return
    await productsApi.deleteCategory(id)
    toast.success('Category deleted')
    load()
  }

  return (
    <div className="animate-fade-in">
      <PageHeader
        title="Categories"
        subtitle="Organise your product catalog"
        actions={canManage && <button className="btn-primary" onClick={openCreate}><Plus size={16} />Add category</button>}
      />
      <div className="card">
        <TableWrapper>
          <thead><tr><th>Name</th><th>Parent</th><th>Description</th><th></th></tr></thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={4} className="py-16 text-center"><Spinner /></td></tr>
            ) : categories.length === 0 ? (
              <tr><td colSpan={4}><EmptyState icon={Tag} title="No categories yet" description="Create your first category" /></td></tr>
            ) : categories.map(c => {
              const parent = categories.find(p => p.id === c.parent)
              return (
                <tr key={c.id}>
                  <td className="font-semibold">{c.name}</td>
                  <td className="text-slate-500">{parent ? parent.name : '—'}</td>
                  <td className="text-slate-400 text-sm">{c.description || '—'}</td>
                  <td>
                    {canManage && (
                      <div className="flex gap-1 justify-end">
                        <button className="btn-icon btn-ghost text-slate-400" onClick={() => openEdit(c)}><Edit size={14} /></button>
                        <button className="btn-icon btn-ghost text-red-400 hover:text-red-600" onClick={() => remove(c.id)}><Trash2 size={14} /></button>
                      </div>
                    )}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </TableWrapper>
      </div>

      <Modal open={modal.open} onClose={() => setModal({ open: false, cat: null })}
        title={modal.cat ? 'Edit category' : 'Add category'} size="sm"
        footer={<>
          <button className="btn-secondary" onClick={() => setModal({ open: false, cat: null })}>Cancel</button>
          <button className="btn-primary" onClick={save} disabled={saving}>{saving && <Spinner size={14} className="text-white" />}Save</button>
        </>}
      >
        <FormField label="Name" required><input className="input" value={form.name} onChange={e => setForm(f => ({...f, name: e.target.value}))} /></FormField>
        <FormField label="Parent category">
          <select className="select" value={form.parent} onChange={e => setForm(f => ({...f, parent: e.target.value}))}>
            <option value="">None (top level)</option>
            {categories.filter(c => c.id !== modal.cat?.id).map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </FormField>
        <FormField label="Description">
          <textarea className="input" rows={2} value={form.description} onChange={e => setForm(f => ({...f, description: e.target.value}))} />
        </FormField>
      </Modal>
    </div>
  )
}
