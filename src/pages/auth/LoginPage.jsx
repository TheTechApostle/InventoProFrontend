import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuthStore } from '../../store/authStore'
import { authApi } from '../../api/services'
import { Spinner } from '../../components/ui'
import toast from 'react-hot-toast'
import { Eye, EyeOff, Lock } from 'lucide-react'

export default function LoginPage() {
  const [slug, setSlug] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPass, setShowPass] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const { saveSession } = useAuthStore()
  const navigate = useNavigate()

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!slug || !email || !password) { setError('All fields are required.'); return }
    setLoading(true); setError('')
    try {
      const res = await authApi.login(slug.trim().toLowerCase(), email.trim(), password)
      const d = res.data
      saveSession({ access: d.access, refresh: d.refresh, user: d.user, tenant: d.tenant })
      toast.success(`Welcome back, ${d.user?.name?.split(' ')[0] || 'there'}!`)
      navigate('/dashboard')
    } catch (err) {
      setError(err.response?.data?.error?.message || err.response?.data?.detail || 'Login failed. Check your details.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-brand-50 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Brand */}
        <div className="flex items-center gap-3 mb-8 justify-center">
          <div className="w-10 h-10 rounded-xl bg-brand-600 flex items-center justify-center text-white font-bold">IP</div>
          <span className="text-xl font-bold text-brand-900">InventoPro</span>
        </div>

        <div className="card p-8">
          <h1 className="text-xl font-bold text-slate-800 mb-1">Welcome back</h1>
          <p className="text-sm text-slate-500 mb-6">Sign in to your business account</p>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="label">Company slug</label>
              <input
                type="text"
                className="input"
                placeholder="e.g. acme-ltd-x9k2p1"
                value={slug}
                onChange={e => setSlug(e.target.value)}
                autoComplete="organization"
              />
              <p className="text-xs text-slate-400 mt-1">Your business identifier shown at signup</p>
            </div>

            <div>
              <label className="label">Email address</label>
              <input
                type="email"
                className="input"
                placeholder="you@company.com"
                value={email}
                onChange={e => setEmail(e.target.value)}
                autoComplete="email"
              />
            </div>

            <div>
              <label className="label">Password</label>
              <div className="relative">
                <input
                  type={showPass ? 'text' : 'password'}
                  className="input pr-10"
                  placeholder="••••••••"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  onClick={() => setShowPass(v => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 rounded-lg px-4 py-3 text-sm">
                {error}
              </div>
            )}

            <button type="submit" className="btn-primary w-full" disabled={loading}>
              {loading ? <Spinner size={16} className="text-white" /> : <Lock size={16} />}
              {loading ? 'Signing in…' : 'Sign in'}
            </button>
          </form>
        </div>

        <p className="text-center text-sm text-slate-500 mt-6">
          Don't have an account?{' '}
          <Link to="/register" className="text-brand-600 font-semibold hover:text-brand-700">
            Register your business
          </Link>
        </p>
      </div>
    </div>
  )
}
