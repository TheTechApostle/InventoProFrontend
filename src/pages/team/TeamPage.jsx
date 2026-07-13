import React, { useState, useEffect } from 'react'
import { authApi } from '../../api/services'
import { initials, fmtDatetime, titleCase } from '../../utils'
import { PageHeader, EmptyState, Modal, FormField, TableWrapper, Spinner, StatusBadge } from '../../components/ui'
import toast from 'react-hot-toast'
import { UserPlus, UsersRound, ShieldCheck, Trash2 } from 'lucide-react'

export default function TeamPage() {
  const [members, setMembers] = useState([])
  const [roles, setRoles] = useState([])
  const [loading, setLoading] = useState(true)
  const [inviteModal, setInviteModal] = useState(false)
  const [roleModal, setRoleModal] = useState({ open: false, member: null })
  const [inviteForm, setInviteForm] = useState({ email: '', role_id: '' })
  const [newRole, setNewRole] = useState('')
  const [saving, setSaving] = useState(false)

  const load = async () => {
    setLoading(true)
    const [m, r] = await Promise.all([authApi.listTeam(), authApi.listRoles()])
    setMembers(m.data.data || m.data.results || [])
    setRoles(r.data.data || r.data.results || [])
    setLoading(false)
  }

  useEffect(() => { load() }, [])

  const invite = async () => {
    if (!inviteForm.email || !inviteForm.role_id) { toast.error('Email and role are required'); return }
    setSaving(true)
    try {
      await authApi.inviteUser(inviteForm)
      toast.success('Invitation sent')
      setInviteModal(false)
      setInviteForm({ email: '', role_id: '' })
    } finally { setSaving(false) }
  }

  const updateRole = async () => {
    if (!newRole) return
    setSaving(true)
    try {
      await authApi.updateMemberRole(roleModal.member.id, newRole)
      toast.success('Role updated')
      setRoleModal({ open: false, member: null })
      load()
    } finally { setSaving(false) }
  }

  const remove = async (memberId, name) => {
    if (!window.confirm(`Remove ${name} from your team?`)) return
    await authApi.removeMember(memberId)
    toast.success('Member removed')
    load()
  }

  return (
    <div className="animate-fade-in">
      <PageHeader
        title="Team"
        subtitle="Manage who has access to your business"
        actions={
          <button className="btn-primary" onClick={() => setInviteModal(true)}>
            <UserPlus size={16} /> Invite member
          </button>
        }
      />

      <div className="card">
        <TableWrapper>
          <thead>
            <tr>
              <th>Member</th>
              <th>Email</th>
              <th>Role</th>
              <th>Joined</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={5} className="py-16 text-center"><Spinner /></td></tr>
            ) : members.length === 0 ? (
              <tr><td colSpan={5}><EmptyState icon={UsersRound} title="No team members yet" description="Invite your first team member" /></td></tr>
            ) : members.map(m => (
              <tr key={m.id}>
                <td>
                  <div className="flex items-center gap-3">
                    <div className="avatar w-9 h-9 text-xs">{initials(m.user?.full_name || m.user?.email)}</div>
                    <div>
                      <p className="font-semibold text-slate-700">{m.user?.full_name || '—'}</p>
                      {m.is_owner && <span className="badge badge-purple text-[10px]">Owner</span>}
                    </div>
                  </div>
                </td>
                <td className="text-slate-500 text-sm">{m.user?.email}</td>
                <td>
                  <span className="badge badge-blue">{m.role?.display_name || titleCase(m.role?.name || '')}</span>
                </td>
                <td className="text-slate-400 text-xs">{fmtDatetime(m.date_joined)}</td>
                <td>
                  {!m.is_owner && (
                    <div className="flex items-center gap-1 justify-end">
                      <button
                        className="btn-icon btn-ghost text-slate-400"
                        title="Change role"
                        onClick={() => { setNewRole(m.role?.id || ''); setRoleModal({ open: true, member: m }) }}
                      >
                        <ShieldCheck size={14} />
                      </button>
                      <button
                        className="btn-icon btn-ghost text-red-400 hover:text-red-600"
                        title="Remove member"
                        onClick={() => remove(m.id, m.user?.full_name || m.user?.email)}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </TableWrapper>
      </div>

      {/* Invite modal */}
      <Modal
        open={inviteModal}
        onClose={() => setInviteModal(false)}
        title="Invite team member"
        size="sm"
        footer={
          <>
            <button className="btn-secondary" onClick={() => setInviteModal(false)}>Cancel</button>
            <button className="btn-primary" onClick={invite} disabled={saving}>
              {saving && <Spinner size={14} className="text-white" />}
              Send invitation
            </button>
          </>
        }
      >
        <FormField label="Email address" required>
          <input
            type="email"
            className="input"
            placeholder="colleague@company.com"
            value={inviteForm.email}
            onChange={e => setInviteForm(f => ({ ...f, email: e.target.value }))}
          />
        </FormField>
        <FormField label="Role" required>
          <select
            className="select"
            value={inviteForm.role_id}
            onChange={e => setInviteForm(f => ({ ...f, role_id: e.target.value }))}
          >
            <option value="">Select a role</option>
            {roles.map(r => (
              <option key={r.id} value={r.id}>{r.display_name || titleCase(r.name)}</option>
            ))}
          </select>
        </FormField>
      </Modal>

      {/* Change role modal */}
      <Modal
        open={roleModal.open}
        onClose={() => setRoleModal({ open: false, member: null })}
        title={`Change role — ${roleModal.member?.user?.full_name || ''}`}
        size="sm"
        footer={
          <>
            <button className="btn-secondary" onClick={() => setRoleModal({ open: false, member: null })}>Cancel</button>
            <button className="btn-primary" onClick={updateRole} disabled={saving}>
              {saving && <Spinner size={14} className="text-white" />}
              Update role
            </button>
          </>
        }
      >
        <FormField label="New role">
          <select className="select" value={newRole} onChange={e => setNewRole(e.target.value)}>
            <option value="">Select role</option>
            {roles.map(r => (
              <option key={r.id} value={r.id}>{r.display_name || titleCase(r.name)}</option>
            ))}
          </select>
        </FormField>
      </Modal>
    </div>
  )
}
