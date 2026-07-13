import React, { useState, useEffect, useCallback } from 'react'
import { financeApi } from '../../api/services'
import { useAuthStore } from '../../store/authStore'
import { fmt, fmtDate, currencySymbol, titleCase } from '../../utils'
import { PageHeader, StatusBadge, EmptyState, Modal, FormField, TableWrapper, Spinner, Pagination } from '../../components/ui'
import toast from 'react-hot-toast'
import { Plus, Receipt } from 'lucide-react'

export default function ExpensesPage() {
  const { tenant, permissions } = useAuthStore()
  const symbol = currencySymbol(tenant?.currency)
  const canApprove = permissions.includes('finance.create')
  const [expenses, setExpenses] = useState([])
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(true)
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(1)
  const [count, setCount] = useState(0)
  const [modal, setModal] = useState({ open: false })
  const [form, setForm] = useState({ title: '', category: '', amount: 0, payment_method: 'cash', expense_date: new Date().toISOString().split('T')[0], vendor: '' })
  const [saving, setSaving] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    const r = await financeApi.listExpenses({ page, page_size: 20, status: status || undefined })
    setExpenses(r.data.results || [])
    setCount(r.data.count || 0)
    setLoading(false)
  }, [page, status])

  useEffect(() => { load() }, [load])
  useEffect(() => { financeApi.listCategories().then(r => setCategories(r.data.results || r.data.data || [])) }, [])

  const save = async () => {
    setSaving(true)
    try {
      await financeApi.createExpense({ ...form, category: form.category || null })
      toast.success('Expense created')
      setModal({ open: false }); load()
    } finally { setSaving(false) }
  }

  const submitExp = async (id) => { await financeApi.submitExpense(id); toast.success('Submitted for approval'); load() }
  const approveExp = async (id) => { await financeApi.approveExpense(id); toast.success('Expense approved'); load() }

  const sf = (k, v) => setForm(f => ({...f, [k]: v}))

  return (
    <div className="animate-fade-in">
      <PageHeader title="Expenses" subtitle="Track and approve business spending"
        actions={<button className="btn-primary" onClick={() => setModal({ open: true })}><Plus size={16} />Add expense</button>}
      />
      <div className="card p-4 mb-4">
        <div className="flex gap-2 flex-wrap">
          {['','draft','submitted','approved','rejected'].map(s => (
            <button key={s} className={`btn-sm ${status === s ? 'btn-primary' : 'btn-secondary'}`} onClick={() => { setStatus(s); setPage(1) }}>{s ? titleCase(s) : 'All'}</button>
          ))}
        </div>
      </div>
      <div className="card">
        <TableWrapper>
          <thead><tr><th>Title</th><th>Category</th><th>Status</th><th className="text-right">Amount</th><th>Date</th><th></th></tr></thead>
          <tbody>
            {loading ? <tr><td colSpan={6} className="py-16 text-center"><Spinner /></td></tr>
            : expenses.length === 0 ? <tr><td colSpan={6}><EmptyState icon={Receipt} title="No expenses yet" /></td></tr>
            : expenses.map(e => (
              <tr key={e.id}>
                <td className="font-semibold">{e.title}</td>
                <td className="text-slate-500">{e.category_name || '—'}</td>
                <td><StatusBadge status={e.status} label={e.status_display} /></td>
                <td className="text-right font-semibold">{fmt(e.total_amount, symbol)}</td>
                <td className="text-slate-400 text-sm">{fmtDate(e.expense_date)}</td>
                <td className="text-right">
                  {e.status === 'draft' && <button className="btn-secondary btn-sm" onClick={() => submitExp(e.id)}>Submit</button>}
                  {e.status === 'submitted' && canApprove && <button className="btn-primary btn-sm" onClick={() => approveExp(e.id)}>Approve</button>}
                </td>
              </tr>
            ))}
          </tbody>
        </TableWrapper>
        <div className="flex items-center justify-between px-4 py-3 border-t border-slate-100">
          <span className="text-xs text-slate-400">{count} expenses</span>
          <Pagination count={count} pageSize={20} page={page} onPage={setPage} />
        </div>
      </div>
      <Modal open={modal.open} onClose={() => setModal({ open: false })} title="Add expense" size="md"
        footer={<><button className="btn-secondary" onClick={() => setModal({ open: false })}>Cancel</button><button className="btn-primary" onClick={save} disabled={saving}>{saving && <Spinner size={14} className="text-white" />}Create</button></>}
      >
        <FormField label="Title" required><input className="input" value={form.title} onChange={e => sf('title', e.target.value)} /></FormField>
        <div className="grid grid-cols-2 gap-3">
          <FormField label="Category"><select className="select" value={form.category} onChange={e => sf('category', e.target.value)}><option value="">None</option>{categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></FormField>
          <FormField label="Amount"><input type="number" step="0.01" className="input" value={form.amount} onChange={e => sf('amount', e.target.value)} /></FormField>
          <FormField label="Payment method">
            <select className="select" value={form.payment_method} onChange={e => sf('payment_method', e.target.value)}>
              {[['cash','Cash'],['card','Card'],['transfer','Bank transfer']].map(([v,l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </FormField>
          <FormField label="Date"><input type="date" className="input" value={form.expense_date} onChange={e => sf('expense_date', e.target.value)} /></FormField>
        </div>
        <FormField label="Vendor"><input className="input" value={form.vendor} onChange={e => sf('vendor', e.target.value)} /></FormField>
      </Modal>
    </div>
  )
}
