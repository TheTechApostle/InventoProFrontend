import { clsx } from 'clsx'
import { format, parseISO, isValid } from 'date-fns'

export function cn(...inputs) {
  return clsx(inputs)
}

export function fmt(value, currency = '₦') {
  const n = Number(value || 0)
  return `${currency}${n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

export function fmtNumber(value) {
  return Number(value || 0).toLocaleString()
}

export function fmtDate(value) {
  if (!value) return '—'
  try {
    const d = typeof value === 'string' ? parseISO(value) : value
    return isValid(d) ? format(d, 'MMM d, yyyy') : '—'
  } catch { return '—' }
}

export function fmtDatetime(value) {
  if (!value) return '—'
  try {
    const d = typeof value === 'string' ? parseISO(value) : value
    return isValid(d) ? format(d, 'MMM d, yyyy · h:mm a') : '—'
  } catch { return '—' }
}

export function fmtPct(value) {
  const n = Number(value || 0)
  return `${n > 0 ? '+' : ''}${n.toFixed(1)}%`
}

export function initials(name = '') {
  return name.split(' ').map(p => p[0]).join('').substring(0, 2).toUpperCase() || '?'
}

export function titleCase(str = '') {
  return str.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())
}

export function statusBadgeClass(status) {
  const map = {
    draft: 'badge-gray',
    confirmed: 'badge-blue',
    processing: 'badge-blue',
    packed: 'badge-blue',
    shipped: 'badge-blue',
    delivered: 'badge-green',
    received: 'badge-green',
    paid: 'badge-green',
    approved: 'badge-green',
    open: 'badge-blue',
    closed: 'badge-gray',
    cancelled: 'badge-red',
    rejected: 'badge-red',
    unpaid: 'badge-red',
    partial: 'badge-yellow',
    submitted: 'badge-yellow',
    sent: 'badge-blue',
    in_transit: 'badge-purple',
    in_stock: 'badge-green',
    low_stock: 'badge-yellow',
    out_of_stock: 'badge-red',
  }
  return map[status] || 'badge-gray'
}

export function paginate(data, page, pageSize) {
  const start = (page - 1) * pageSize
  return data.slice(start, start + pageSize)
}

export function currencySymbol(currency = 'NGN') {
  const map = { NGN: '₦', USD: '$', GBP: '£', EUR: '€', GHS: '₵', KES: 'KSh', ZAR: 'R' }
  return map[currency] || currency
}
