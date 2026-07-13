import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuthStore } from '../../store/authStore'
import { authApi } from '../../api/services'
import { Spinner, Modal } from '../../components/ui'
import toast from 'react-hot-toast'
import { Copy, CheckCircle } from 'lucide-react'

const BIZ_TYPES = [
  ['retail','Retail Store'],['supermarket','Supermarket'],['pharmacy','Pharmacy'],
  ['restaurant','Restaurant'],['hotel','Hotel'],['warehouse','Warehouse'],
  ['manufacturing','Manufacturing'],['fashion','Fashion'],['construction','Construction'],
  ['distributor','Distributor'],['electronics','Electronics'],['agriculture','Agriculture'],
  ['service','Service Business'],['wholesale','Wholesale'],['other','Other'],
]

export default function RegisterPage() {
  const navigate = useNavigate()
  const { saveSession } = useAuthStore()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [successSlug, setSuccessSlug] = useState(null)
  const [copied, setCopied] = useState(false)

  const [form, setForm] = useState({
    name: '', business_type: 'retail', country: 'Nigeria', currency: 'NGN',
    owner_first_name: '', owner_last_name: '', owner_email: '', owner_password: '',
  })

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true); setError('')
    try {
      const res = await authApi.register(form)
      const d = res.data
      saveSession({
        access: d.tokens.access, refresh: d.tokens.refresh,
        user: { email: form.owner_email, name: `${form.owner_first_name} ${form.owner_last_name}` },
        tenant: d.tenant,
      })
      setSuccessSlug(d.tenant.slug)
    } catch (err) {
      setError(err.response?.data?.error?.message || 'Registration failed. Check your details.')
    } finally {
      setLoading(false)
    }
  }

  const copySlug = () => {
    navigator.clipboard.writeText(successSlug)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-brand-50 flex items-center justify-center p-4">
      <div className="w-full max-w-lg">
        <div className="flex items-center gap-3 mb-8 justify-center">
          <div className="w-10 h-10 rounded-xl bg-brand-600 flex items-center justify-center text-white font-bold">IP</div>
          <span className="text-xl font-bold text-brand-900">InventoPro</span>
        </div>

        <div className="card p-8">
          <h1 className="text-xl font-bold text-slate-800 mb-1">Set up your business</h1>
          <p className="text-sm text-slate-500 mb-6">14-day free trial · No credit card required</p>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="label">Business name <span className="text-red-400">*</span></label>
              <input className="input" placeholder="Acme Ltd" value={form.name} onChange={e => set('name', e.target.value)} required />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label">Business type</label>
                <select className="select" value={form.business_type} onChange={e => set('business_type', e.target.value)}>
                  {BIZ_TYPES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                </select>
              </div>
              <div>
                <label className="label">Currency</label>
                <select className="select" value={form.currency} onChange={e => set('currency', e.target.value)}>
                  {[['NGN','₦ Naira'],['USD','$ Dollar'],['GBP','£ Pound'],['EUR','€ Euro'],['GHS','₵ Cedi'],['KES','KSh Shilling']].map(([v,l]) => <option key={v} value={v}>{l}</option>)}
                </select>
              </div>
            </div>

            <div>
              <label className="label">Country</label>
              <input className="input" value={form.country} onChange={e => set('country', e.target.value)} />
            </div>

            <div className="border-t border-slate-100 pt-4">
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-3">Your account</p>
              <div className="grid grid-cols-2 gap-3 mb-3">
                <div>
                  <label className="label">First name <span className="text-red-400">*</span></label>
                  <input className="input" value={form.owner_first_name} onChange={e => set('owner_first_name', e.target.value)} required />
                </div>
                <div>
                  <label className="label">Last name <span className="text-red-400">*</span></label>
                  <input className="input" value={form.owner_last_name} onChange={e => set('owner_last_name', e.target.value)} required />
                </div>
              </div>
              <div className="mb-3">
                <label className="label">Email <span className="text-red-400">*</span></label>
                <input type="email" className="input" value={form.owner_email} onChange={e => set('owner_email', e.target.value)} required />
              </div>
              <div>
                <label className="label">Password <span className="text-red-400">*</span></label>
                <input type="password" className="input" placeholder="Min. 8 characters" minLength={8} value={form.owner_password} onChange={e => set('owner_password', e.target.value)} required />
              </div>
            </div>

            {error && <div className="bg-red-50 border border-red-200 text-red-700 rounded-lg px-4 py-3 text-sm">{error}</div>}

            <button type="submit" className="btn-primary w-full" disabled={loading}>
              {loading ? <><Spinner size={16} className="text-white" /> Creating account…</> : 'Create my account'}
            </button>
          </form>
        </div>

        <p className="text-center text-sm text-slate-500 mt-6">
          Already have an account? <Link to="/login" className="text-brand-600 font-semibold hover:text-brand-700">Sign in</Link>
        </p>
      </div>

      {/* Success modal with slug display */}
      <Modal
        open={!!successSlug}
        onClose={() => navigate('/dashboard')}
        title="Account created! 🎉"
        size="sm"
        footer={<button className="btn-primary" onClick={() => navigate('/dashboard')}>Go to dashboard</button>}
      >
        <p className="text-sm text-slate-600 mb-4">Your business is ready. Save your company slug — you'll need it to log in.</p>
        <div className="bg-brand-50 border border-brand-200 rounded-xl p-4">
          <p className="text-xs font-semibold text-brand-600 mb-2 uppercase tracking-wide">Your company slug</p>
          <div className="flex items-center gap-2">
            <code className="text-brand-800 font-mono text-sm flex-1 break-all">{successSlug}</code>
            <button onClick={copySlug} className="btn-icon btn-ghost text-brand-600 flex-shrink-0">
              {copied ? <CheckCircle size={16} className="text-emerald-500" /> : <Copy size={16} />}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
