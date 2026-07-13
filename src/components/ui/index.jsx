import React, { useEffect, useRef } from 'react'
import { cn, statusBadgeClass, titleCase } from '../../utils'
import { X, Search, ChevronLeft, ChevronRight, AlertCircle, Loader2 } from 'lucide-react'

// ── StatusBadge ──────────────────────────────────────────────────────────────
export function StatusBadge({ status, label, className }) {
  return (
    <span className={cn(statusBadgeClass(status), className)}>
      {label || titleCase(status)}
    </span>
  )
}

// ── Spinner ──────────────────────────────────────────────────────────────────
export function Spinner({ size = 20, className }) {
  return (
    <Loader2
      size={size}
      className={cn('animate-spin text-brand-500', className)}
    />
  )
}

export function LoadingScreen({ message = 'Loading…' }) {
  return (
    <div className="flex flex-col items-center justify-center py-24 gap-3 text-slate-500">
      <Spinner size={28} />
      <span className="text-sm">{message}</span>
    </div>
  )
}

// ── EmptyState ───────────────────────────────────────────────────────────────
export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center py-20 gap-3 text-center">
      {Icon && (
        <div className="w-14 h-14 rounded-2xl bg-slate-100 flex items-center justify-center mb-1">
          <Icon size={26} className="text-slate-400" />
        </div>
      )}
      <p className="text-sm font-semibold text-slate-700">{title}</p>
      {description && <p className="text-xs text-slate-400 max-w-xs">{description}</p>}
      {action}
    </div>
  )
}

// ── Modal ────────────────────────────────────────────────────────────────────
export function Modal({ open, onClose, title, children, footer, size = 'md' }) {
  const overlayRef = useRef()

  useEffect(() => {
    const handler = (e) => { if (e.key === 'Escape') onClose?.() }
    if (open) document.addEventListener('keydown', handler)
    return () => document.removeEventListener('keydown', handler)
  }, [open, onClose])

  if (!open) return null

  const sizeMap = { sm: 'max-w-md', md: 'max-w-lg', lg: 'max-w-2xl', xl: 'max-w-4xl' }

  return (
    <div
      ref={overlayRef}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm animate-fade-in"
      onClick={(e) => { if (e.target === overlayRef.current) onClose?.() }}
    >
      <div className={cn('w-full bg-white rounded-2xl shadow-2xl animate-scale-in flex flex-col max-h-[90vh]', sizeMap[size])}>
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
          <h3 className="font-semibold text-slate-800 text-base">{title}</h3>
          <button onClick={onClose} className="btn-icon btn-ghost text-slate-400 hover:text-slate-600 -mr-1">
            <X size={18} />
          </button>
        </div>
        <div className="overflow-y-auto px-6 py-5 flex-1">{children}</div>
        {footer && (
          <div className="px-6 py-4 border-t border-slate-100 flex items-center justify-end gap-3 bg-slate-50 rounded-b-2xl">
            {footer}
          </div>
        )}
      </div>
    </div>
  )
}

// ── ConfirmModal ─────────────────────────────────────────────────────────────
export function ConfirmModal({ open, onClose, onConfirm, title, message, confirmLabel = 'Confirm', danger = true, loading }) {
  return (
    <Modal open={open} onClose={onClose} title={title || 'Are you sure?'} size="sm"
      footer={
        <>
          <button className="btn-secondary" onClick={onClose}>Cancel</button>
          <button
            className={danger ? 'btn-danger' : 'btn-primary'}
            onClick={onConfirm}
            disabled={loading}
          >
            {loading ? <Spinner size={14} className="text-white" /> : null}
            {confirmLabel}
          </button>
        </>
      }
    >
      <p className="text-sm text-slate-600">{message}</p>
    </Modal>
  )
}

// ── Pagination ───────────────────────────────────────────────────────────────
export function Pagination({ count, pageSize = 20, page, onPage }) {
  const totalPages = Math.ceil(count / pageSize)
  if (totalPages <= 1) return null

  const pages = []
  for (let p = 1; p <= totalPages; p++) {
    if (p === 1 || p === totalPages || Math.abs(p - page) <= 1) pages.push(p)
    else if (Math.abs(p - page) === 2 && !pages.includes('…')) pages.push('…')
  }

  return (
    <div className="flex items-center gap-1">
      <button className="btn-icon btn-ghost" onClick={() => onPage(page - 1)} disabled={page === 1}>
        <ChevronLeft size={15} />
      </button>
      {pages.map((p, i) =>
        p === '…' ? (
          <span key={i} className="w-8 h-8 flex items-center justify-center text-slate-400 text-sm">…</span>
        ) : (
          <button
            key={p}
            onClick={() => onPage(p)}
            className={cn(
              'w-8 h-8 rounded-lg text-sm font-medium transition-colors',
              p === page ? 'bg-brand-600 text-white' : 'text-slate-600 hover:bg-slate-100'
            )}
          >
            {p}
          </button>
        )
      )}
      <button className="btn-icon btn-ghost" onClick={() => onPage(page + 1)} disabled={page === totalPages}>
        <ChevronRight size={15} />
      </button>
    </div>
  )
}

// ── SearchInput ───────────────────────────────────────────────────────────────
export function SearchInput({ value, onChange, placeholder = 'Search…', className }) {
  return (
    <div className={cn('relative', className)}>
      <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="input pl-9"
      />
    </div>
  )
}

// ── StatCard ──────────────────────────────────────────────────────────────────
export function StatCard({ label, value, delta, deltaLabel, icon: Icon, iconBg = 'bg-brand-50', iconColor = 'text-brand-600', loading }) {
  const isPositive = Number(delta) >= 0
  return (
    <div className="metric-card flex items-start gap-4">
      {Icon && (
        <div className={cn('w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0', iconBg)}>
          <Icon size={18} className={iconColor} />
        </div>
      )}
      <div className="flex-1 min-w-0">
        <p className="metric-label">{label}</p>
        {loading ? (
          <div className="h-7 w-24 bg-slate-100 rounded animate-pulse mt-1" />
        ) : (
          <p className="metric-value">{value}</p>
        )}
        {delta !== undefined && !loading && (
          <p className={cn('text-xs font-medium mt-1', isPositive ? 'text-emerald-600' : 'text-red-500')}>
            {isPositive ? '↑' : '↓'} {Math.abs(Number(delta)).toFixed(1)}%
            {deltaLabel && <span className="text-slate-400 font-normal"> {deltaLabel}</span>}
          </p>
        )}
      </div>
    </div>
  )
}

// ── FormField ──────────────────────────────────────────────────────────────────
export function FormField({ label, error, children, required }) {
  return (
    <div className="form-group">
      {label && (
        <label className="label">
          {label} {required && <span className="text-red-400">*</span>}
        </label>
      )}
      {children}
      {error && (
        <p className="flex items-center gap-1 text-xs text-red-500 mt-1">
          <AlertCircle size={12} /> {error}
        </p>
      )}
    </div>
  )
}

// ── PageHeader ─────────────────────────────────────────────────────────────────
export function PageHeader({ title, subtitle, actions }) {
  return (
    <div className="flex items-start justify-between flex-wrap gap-3 mb-6">
      <div>
        <h1 className="text-xl font-bold text-slate-800">{title}</h1>
        {subtitle && <p className="text-sm text-slate-500 mt-0.5">{subtitle}</p>}
      </div>
      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </div>
  )
}

// ── TableWrapper ───────────────────────────────────────────────────────────────
export function TableWrapper({ children, className }) {
  return <div className={cn('table-wrapper', className)}><table className="table">{children}</table></div>
}

// ── Select ─────────────────────────────────────────────────────────────────────
export function Select({ value, onChange, options = [], placeholder = 'Select…', className }) {
  return (
    <select value={value} onChange={(e) => onChange(e.target.value)} className={cn('select', className)}>
      {placeholder && <option value="">{placeholder}</option>}
      {options.map((o) => (
        <option key={o.value} value={o.value}>{o.label}</option>
      ))}
    </select>
  )
}
