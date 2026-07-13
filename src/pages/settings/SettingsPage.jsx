import React, { useState, useEffect } from 'react'
import { authApi, tenantApi } from '../../api/services'
import { useAuthStore } from '../../store/authStore'
import { FormField, Spinner, PageHeader } from '../../components/ui'
import toast from 'react-hot-toast'
import { Building2, Settings2, User, Eye, EyeOff } from 'lucide-react'

const TABS = [
  { id: 'business', label: 'Business profile', icon: Building2 },
  { id: 'operations', label: 'Operations', icon: Settings2 },
  { id: 'account', label: 'My account', icon: User },
]

export default function SettingsPage() {
  const [tab, setTab] = useState('business')

  return (
    <div className="animate-fade-in">
      <PageHeader title="Settings" subtitle="Configure your business and account" />

      {/* Tab strip */}
      <div className="flex gap-1 bg-slate-100 p-1 rounded-xl w-fit mb-6">
        {TABS.map(t => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
              tab === t.id ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500 hover:text-slate-700'
            }`}
          >
            <t.icon size={15} />
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'business' && <BusinessTab />}
      {tab === 'operations' && <OperationsTab />}
      {tab === 'account' && <AccountTab />}
    </div>
  )
}

// ── Business profile tab ─────────────────────────────────────────────────────
function BusinessTab() {
  const { tenant } = useAuthStore()
  const [form, setForm] = useState(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    tenantApi.get().then(r => {
      const t = r.data.data || r.data
      setForm({
        name: t.name || '',
        business_type: t.business_type || '',
        currency: t.currency || 'NGN',
        country: t.country || '',
        phone: t.phone || '',
        email: t.email || '',
        address: t.address || '',
        primary_color: t.primary_color || '#2563eb',
        default_tax_rate: t.default_tax_rate || 0,
      })
    })
  }, [])

  const save = async () => {
    setSaving(true)
    try {
      await tenantApi.update(form)
      toast.success('Business profile updated')
    } finally { setSaving(false) }
  }

  const sf = (k, v) => setForm(f => ({ ...f, [k]: v }))

  if (!form) return <div className="flex justify-center py-20"><Spinner /></div>

  return (
    <div className="max-w-xl space-y-4">
      <div className="card p-6">
        <p className="text-sm font-semibold text-slate-700 mb-4">Business information</p>
        <div className="space-y-4">
          <FormField label="Business name" required>
            <input className="input" value={form.name} onChange={e => sf('name', e.target.value)} />
          </FormField>
          <div className="grid grid-cols-2 gap-3">
            <FormField label="Currency">
              <select className="select" value={form.currency} onChange={e => sf('currency', e.target.value)}>
                {[['NGN','₦ Naira'],['USD','$ Dollar'],['GBP','£ Pound'],['EUR','€ Euro'],['GHS','₵ Cedi'],['KES','KSh Shilling'],['ZAR','R Rand']].map(([v,l]) => (
                  <option key={v} value={v}>{l}</option>
                ))}
              </select>
            </FormField>
            <FormField label="Country">
              <input className="input" value={form.country} onChange={e => sf('country', e.target.value)} />
            </FormField>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <FormField label="Phone">
              <input className="input" value={form.phone} onChange={e => sf('phone', e.target.value)} />
            </FormField>
            <FormField label="Email">
              <input type="email" className="input" value={form.email} onChange={e => sf('email', e.target.value)} />
            </FormField>
          </div>
          <FormField label="Address">
            <textarea className="input" rows={2} value={form.address} onChange={e => sf('address', e.target.value)} />
          </FormField>
          <div className="grid grid-cols-2 gap-3">
            <FormField label="Brand colour">
              <div className="flex gap-2 items-center">
                <input type="color" className="h-10 w-16 rounded-lg border border-slate-200 cursor-pointer p-1" value={form.primary_color} onChange={e => sf('primary_color', e.target.value)} />
                <input className="input flex-1 font-mono text-sm" value={form.primary_color} onChange={e => sf('primary_color', e.target.value)} />
              </div>
            </FormField>
            <FormField label="Default tax rate (%)">
              <input type="number" step="0.01" className="input" value={form.default_tax_rate} onChange={e => sf('default_tax_rate', e.target.value)} />
            </FormField>
          </div>
        </div>
      </div>
      <div className="flex justify-end">
        <button className="btn-primary" onClick={save} disabled={saving}>
          {saving && <Spinner size={14} className="text-white" />}
          Save changes
        </button>
      </div>
    </div>
  )
}

// ── Operations tab ────────────────────────────────────────────────────────────
function OperationsTab() {
  const [form, setForm] = useState(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    tenantApi.getSettings().then(r => {
      const s = r.data.data || r.data
      setForm({
        invoice_prefix: s.invoice_prefix || 'INV',
        order_prefix: s.order_prefix || 'ORD',
        po_prefix: s.po_prefix || 'PO',
        stock_valuation_method: s.stock_valuation_method || 'avg',
        require_purchase_approval: s.require_purchase_approval ?? false,
        allow_negative_stock: s.allow_negative_stock ?? false,
        low_stock_alert_email: s.low_stock_alert_email ?? true,
        auto_reorder: s.auto_reorder ?? false,
        fiscal_year_start: s.fiscal_year_start || '01-01',
      })
    })
  }, [])

  const save = async () => {
    setSaving(true)
    try {
      await tenantApi.updateSettings(form)
      toast.success('Operational settings saved')
    } finally { setSaving(false) }
  }

  const sf = (k, v) => setForm(f => ({ ...f, [k]: v }))

  if (!form) return <div className="flex justify-center py-20"><Spinner /></div>

  return (
    <div className="max-w-xl space-y-4">
      <div className="card p-6">
        <p className="text-sm font-semibold text-slate-700 mb-4">Document numbering</p>
        <div className="grid grid-cols-3 gap-3">
          <FormField label="Invoice prefix">
            <input className="input font-mono" value={form.invoice_prefix} onChange={e => sf('invoice_prefix', e.target.value)} />
          </FormField>
          <FormField label="Order prefix">
            <input className="input font-mono" value={form.order_prefix} onChange={e => sf('order_prefix', e.target.value)} />
          </FormField>
          <FormField label="PO prefix">
            <input className="input font-mono" value={form.po_prefix} onChange={e => sf('po_prefix', e.target.value)} />
          </FormField>
        </div>
      </div>

      <div className="card p-6">
        <p className="text-sm font-semibold text-slate-700 mb-4">Inventory behaviour</p>
        <FormField label="Stock valuation method">
          <select className="select" value={form.stock_valuation_method} onChange={e => sf('stock_valuation_method', e.target.value)}>
            <option value="fifo">FIFO — First In, First Out</option>
            <option value="lifo">LIFO — Last In, First Out</option>
            <option value="avg">Weighted average cost</option>
          </select>
        </FormField>
        <div className="space-y-3 mt-4">
          {[
            ['require_purchase_approval', 'Require approval before purchase orders can be sent'],
            ['allow_negative_stock', 'Allow stock to go below zero (overselling)'],
            ['low_stock_alert_email', 'Send email alerts when stock falls below reorder point'],
            ['auto_reorder', 'Automatically create purchase orders at reorder point'],
          ].map(([key, label]) => (
            <label key={key} className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={form[key]}
                onChange={e => sf(key, e.target.checked)}
                className="rounded border-slate-300 text-brand-600 mt-0.5"
              />
              <span className="text-sm text-slate-600">{label}</span>
            </label>
          ))}
        </div>
      </div>

      <div className="flex justify-end">
        <button className="btn-primary" onClick={save} disabled={saving}>
          {saving && <Spinner size={14} className="text-white" />}
          Save changes
        </button>
      </div>
    </div>
  )
}

// ── Account tab ───────────────────────────────────────────────────────────────
function AccountTab() {
  const { user } = useAuthStore()
  const [profile, setProfile] = useState({ first_name: '', last_name: '', phone: '' })
  const [passForm, setPassForm] = useState({ old_password: '', new_password: '', confirm_password: '' })
  const [showPass, setShowPass] = useState(false)
  const [savingProfile, setSavingProfile] = useState(false)
  const [savingPass, setSavingPass] = useState(false)

  useEffect(() => {
    authApi.me().then(r => {
      const u = r.data.data || r.data
      setProfile({ first_name: u.first_name || '', last_name: u.last_name || '', phone: u.phone || '' })
    })
  }, [])

  const saveProfile = async () => {
    setSavingProfile(true)
    try {
      await authApi.updateMe(profile)
      toast.success('Profile updated')
    } finally { setSavingProfile(false) }
  }

  const savePass = async () => {
    if (passForm.new_password !== passForm.confirm_password) { toast.error('Passwords do not match'); return }
    if (passForm.new_password.length < 8) { toast.error('Password must be at least 8 characters'); return }
    setSavingPass(true)
    try {
      await authApi.changePassword(passForm)
      toast.success('Password updated')
      setPassForm({ old_password: '', new_password: '', confirm_password: '' })
    } finally { setSavingPass(false) }
  }

  const sp = (k, v) => setProfile(f => ({ ...f, [k]: v }))
  const spw = (k, v) => setPassForm(f => ({ ...f, [k]: v }))

  return (
    <div className="max-w-xl space-y-4">
      {/* Profile card */}
      <div className="card p-6">
        <div className="flex items-center gap-4 mb-5">
          <div className="avatar w-14 h-14 text-lg">
            {(user?.full_name || user?.email || '?')[0].toUpperCase()}
          </div>
          <div>
            <p className="font-bold text-slate-800">{user?.full_name || user?.email}</p>
            <p className="text-sm text-slate-400 capitalize">{user?.role?.replace(/_/g, ' ')}</p>
          </div>
        </div>

        <p className="text-sm font-semibold text-slate-700 mb-4">Edit profile</p>
        <div className="grid grid-cols-2 gap-3">
          <FormField label="First name">
            <input className="input" value={profile.first_name} onChange={e => sp('first_name', e.target.value)} />
          </FormField>
          <FormField label="Last name">
            <input className="input" value={profile.last_name} onChange={e => sp('last_name', e.target.value)} />
          </FormField>
        </div>
        <FormField label="Phone">
          <input className="input" value={profile.phone} onChange={e => sp('phone', e.target.value)} />
        </FormField>
        <FormField label="Email">
          <input className="input" value={user?.email || ''} disabled />
          <p className="text-xs text-slate-400 mt-1">Email cannot be changed here</p>
        </FormField>
        <div className="flex justify-end mt-2">
          <button className="btn-primary" onClick={saveProfile} disabled={savingProfile}>
            {savingProfile && <Spinner size={14} className="text-white" />}
            Save profile
          </button>
        </div>
      </div>

      {/* Password card */}
      <div className="card p-6">
        <p className="text-sm font-semibold text-slate-700 mb-4">Change password</p>
        <FormField label="Current password">
          <div className="relative">
            <input
              type={showPass ? 'text' : 'password'}
              className="input pr-10"
              value={passForm.old_password}
              onChange={e => spw('old_password', e.target.value)}
            />
            <button type="button" onClick={() => setShowPass(v => !v)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400">
              {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
        </FormField>
        <div className="grid grid-cols-2 gap-3">
          <FormField label="New password">
            <input type="password" className="input" placeholder="Min. 8 chars" value={passForm.new_password} onChange={e => spw('new_password', e.target.value)} />
          </FormField>
          <FormField label="Confirm new password">
            <input type="password" className="input" value={passForm.confirm_password} onChange={e => spw('confirm_password', e.target.value)} />
          </FormField>
        </div>
        <div className="flex justify-end mt-2">
          <button className="btn-primary" onClick={savePass} disabled={savingPass}>
            {savingPass && <Spinner size={14} className="text-white" />}
            Update password
          </button>
        </div>
      </div>
    </div>
  )
}
