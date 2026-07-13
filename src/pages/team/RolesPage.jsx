import React, { useState, useEffect } from 'react'
import { authApi } from '../../api/services'
import { titleCase } from '../../utils'
import { PageHeader, EmptyState, Modal, FormField, Spinner } from '../../components/ui'
import toast from 'react-hot-toast'
import { Plus, ShieldCheck, Edit, Trash2, Lock } from 'lucide-react'

export default function RolesPage() {
  const [roles, setRoles] = useState([])
  const [catalog, setCatalog] = useState({})
  const [loading, setLoading] = useState(true)
  const [modal, setModal] = useState({ open: false, role: null })
  const [form, setForm] = useState({ name: '', display_name: '', permissions: [] })
  const [saving, setSaving] = useState(false)

  const load = async () => {
    setLoading(true)
    const [r, c] = await Promise.all([authApi.listRoles(), authApi.permissionsCatalog()])
    setRoles(r.data.data || r.data.results || [])
    setCatalog(c.data.data || c.data || {})
    setLoading(false)
  }

  useEffect(() => { load() }, [])

  const openCreate = () => {
    setForm({ name: '', display_name: '', permissions: [] })
    setModal({ open: true, role: null })
  }

  const openEdit = (role) => {
    setForm({ name: role.name, display_name: role.display_name || '', permissions: [...(role.permissions || [])] })
    setModal({ open: true, role })
  }

  const togglePerm = (code) => {
    setForm(f => ({
      ...f,
      permissions: f.permissions.includes(code)
        ? f.permissions.filter(p => p !== code)
        : [...f.permissions, code]
    }))
  }

  const toggleGroup = (perms) => {
    const codes = perms.map(p => p.code)
    const allChecked = codes.every(c => form.permissions.includes(c))
    setForm(f => ({
      ...f,
      permissions: allChecked
        ? f.permissions.filter(p => !codes.includes(p))
        : [...new Set([...f.permissions, ...codes])]
    }))
  }

  const save = async () => {
    if (!modal.role && !form.name) { toast.error('Name is required'); return }
    setSaving(true)
    try {
      const payload = { permissions: form.permissions, display_name: form.display_name }
      if (!modal.role) payload.name = form.name
      if (modal.role) {
        await authApi.updateRole(modal.role.id, payload)
        toast.success('Role updated')
      } else {
        await authApi.createRole(payload)
        toast.success('Role created')
      }
      setModal({ open: false, role: null })
      load()
    } finally { setSaving(false) }
  }

  const remove = async (role) => {
    if (role.is_system_role) { toast.error('System roles cannot be deleted'); return }
    if (!window.confirm(`Delete role "${role.display_name || role.name}"?`)) return
    await authApi.deleteRole(role.id)
    toast.success('Role deleted')
    load()
  }

  return (
    <div className="animate-fade-in">
      <PageHeader
        title="Roles & permissions"
        subtitle="Define what each role can access across the platform"
        actions={
          <button className="btn-primary" onClick={openCreate}>
            <Plus size={16} /> New role
          </button>
        }
      />

      {loading ? (
        <div className="flex justify-center py-20"><Spinner size={28} /></div>
      ) : roles.length === 0 ? (
        <EmptyState icon={ShieldCheck} title="No roles yet" />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {roles.map(role => (
            <div key={role.id} className="card p-5">
              <div className="flex items-start justify-between mb-3">
                <div className="w-10 h-10 rounded-xl bg-brand-50 flex items-center justify-center flex-shrink-0">
                  {role.is_system_role
                    ? <Lock size={18} className="text-brand-500" />
                    : <ShieldCheck size={18} className="text-brand-500" />
                  }
                </div>
                <div className="flex items-center gap-1">
                  <button className="btn-icon btn-ghost text-slate-400" onClick={() => openEdit(role)}>
                    <Edit size={14} />
                  </button>
                  {!role.is_system_role && (
                    <button className="btn-icon btn-ghost text-red-400 hover:text-red-600" onClick={() => remove(role)}>
                      <Trash2 size={14} />
                    </button>
                  )}
                </div>
              </div>
              <p className="font-bold text-slate-800">{role.display_name || titleCase(role.name)}</p>
              <p className="text-xs text-slate-400 mb-3">{role.is_system_role ? 'System role' : 'Custom role'}</p>
              <div className="flex flex-wrap gap-1">
                {(role.permissions || []).slice(0, 5).map(p => (
                  <span key={p} className="badge badge-blue text-[10px]">{p}</span>
                ))}
                {(role.permissions || []).length > 5 && (
                  <span className="badge badge-gray text-[10px]">+{role.permissions.length - 5} more</span>
                )}
                {(role.permissions || []).length === 0 && (
                  <span className="text-xs text-slate-400">No permissions assigned</span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create / Edit modal */}
      <Modal
        open={modal.open}
        onClose={() => setModal({ open: false, role: null })}
        title={modal.role ? `Edit: ${modal.role.display_name || modal.role.name}` : 'New role'}
        size="lg"
        footer={
          <>
            <button className="btn-secondary" onClick={() => setModal({ open: false, role: null })}>Cancel</button>
            <button className="btn-primary" onClick={save} disabled={saving}>
              {saving && <Spinner size={14} className="text-white" />}
              {modal.role ? 'Save changes' : 'Create role'}
            </button>
          </>
        }
      >
        <div className="grid grid-cols-2 gap-3 mb-5">
          {!modal.role && (
            <FormField label="Internal name" required>
              <input
                className="input font-mono"
                placeholder="e.g. delivery_agent"
                value={form.name}
                onChange={e => setForm(f => ({ ...f, name: e.target.value.toLowerCase().replace(/\s/g, '_') }))}
              />
            </FormField>
          )}
          <FormField label="Display name" className={modal.role ? 'col-span-2' : ''}>
            <input
              className="input"
              placeholder="e.g. Delivery Agent"
              value={form.display_name}
              onChange={e => setForm(f => ({ ...f, display_name: e.target.value }))}
            />
          </FormField>
        </div>

        <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-3">Permissions</p>
        <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
          {Object.entries(catalog).map(([group, perms]) => {
            const codes = perms.map(p => p.code)
            const allChecked = codes.every(c => form.permissions.includes(c))
            const someChecked = codes.some(c => form.permissions.includes(c)) && !allChecked

            return (
              <div key={group} className="border border-slate-200 rounded-xl overflow-hidden">
                <div
                  className="flex items-center justify-between px-4 py-2.5 bg-slate-50 cursor-pointer"
                  onClick={() => toggleGroup(perms)}
                >
                  <span className="text-xs font-semibold text-slate-600 uppercase tracking-wide">{group}</span>
                  <input
                    type="checkbox"
                    checked={allChecked}
                    ref={el => { if (el) el.indeterminate = someChecked }}
                    onChange={() => toggleGroup(perms)}
                    className="rounded border-slate-300 text-brand-600"
                    onClick={e => e.stopPropagation()}
                  />
                </div>
                <div className="px-4 py-2 space-y-2">
                  {perms.map(p => (
                    <label key={p.code} className="flex items-center gap-3 cursor-pointer group">
                      <input
                        type="checkbox"
                        checked={form.permissions.includes(p.code)}
                        onChange={() => togglePerm(p.code)}
                        className="rounded border-slate-300 text-brand-600"
                      />
                      <div className="flex-1">
                        <span className="text-sm text-slate-700 group-hover:text-slate-900">{p.label}</span>
                        <span className="ml-2 text-xs text-slate-400 font-mono">{p.code}</span>
                      </div>
                    </label>
                  ))}
                </div>
              </div>
            )
          })}
        </div>

        <div className="mt-3 text-xs text-slate-400 flex items-center gap-1">
          <ShieldCheck size={12} />
          {form.permissions.length} permission{form.permissions.length !== 1 ? 's' : ''} selected
        </div>
      </Modal>
    </div>
  )
}
