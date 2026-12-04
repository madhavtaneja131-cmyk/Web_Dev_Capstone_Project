import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api, { errMsg } from '../api'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import ConfirmDialog from '../components/ConfirmDialog'
import Icon from '../components/Icon'
import Pagination from '../components/Pagination'
import Spinner from '../components/Spinner'
import { formatMoneyPlain, formatShort } from '../utils/format'

export default function AdminPanel() {
  const { user: me } = useAuth()
  const toast = useToast()
  const [stats, setStats] = useState(null)
  const [users, setUsers] = useState({ users: [], total: 0, pages: 1, page: 1 })
  const [search, setSearch] = useState('')
  const [query, setQuery] = useState('')
  const [page, setPage] = useState(1)
  const [error, setError] = useState('')
  const [toDelete, setToDelete] = useState(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    api.get('/admin/stats').then(({ data }) => setStats(data)).catch((e) => setError(errMsg(e)))
  }, [])

  const loadUsers = useCallback(() => {
    api
      .get('/admin/users', { params: { search: query, page } })
      .then(({ data }) => setUsers(data))
      .catch((e) => toast.error(errMsg(e)))
  }, [query, page, toast])

  useEffect(() => {
    loadUsers()
  }, [loadUsers])

  const changeRole = async (u, role) => {
    try {
      const { data } = await api.patch(`/admin/users/${u._id}/role`, { role })
      setUsers((prev) => ({ ...prev, users: prev.users.map((x) => (x._id === u._id ? data : x)) }))
      toast.success(`${u.name} is now ${role}`)
    } catch (e) {
      toast.error(errMsg(e))
    }
  }

  const remove = async () => {
    setBusy(true)
    try {
      await api.delete(`/admin/users/${toDelete._id}`)
      toast.success('User deleted')
      setToDelete(null)
      loadUsers()
    } catch (e) {
      toast.error(errMsg(e))
      setToDelete(null)
    } finally {
      setBusy(false)
    }
  }

  if (error) return <div className="container page-pad"><div className="alert alert-error">{error}</div></div>
  if (!stats) return <Spinner label="Loading admin panel" />

  const topMax = Math.max(...stats.topEvents.map((t) => t.revenue), 1)

  return (
    <div className="container page-pad">
      <header className="page-head split">
        <div>
          <h1>Admin</h1>
          <p className="muted">Everything across the platform.</p>
        </div>
        <Link to="/organizer" className="btn btn-ghost">
          <Icon name="film" size={16} /> Manage all events
        </Link>
      </header>

      <dl className="ledger">
        <div>
          <dt>Revenue</dt>
          <dd>{formatMoneyPlain(stats.revenue)}</dd>
        </div>
        <div>
          <dt>Tickets sold</dt>
          <dd>{stats.tickets}</dd>
        </div>
        <div>
          <dt>Events</dt>
          <dd>{stats.events}</dd>
        </div>
        <div>
          <dt>Users</dt>
          <dd>
            {stats.users}{' '}
            <small>
              {stats.roles.organizer || 0} organizers
            </small>
          </dd>
        </div>
      </dl>

      <section className="panel">
        <h2>Top events by revenue</h2>
        {stats.topEvents.length === 0 ? (
          <p className="muted">No confirmed bookings yet.</p>
        ) : (
          <ul className="hbars">
            {stats.topEvents.map((t) => (
              <li key={t._id}>
                <div className="hbar-top">
                  <span>{t.title}</span>
                  <strong>{formatMoneyPlain(t.revenue)}</strong>
                </div>
                <div className="hbar-track">
                  <div className="hbar-fill" style={{ width: `${Math.max((t.revenue / topMax) * 100, 2)}%` }} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="panel">
        <div className="panel-head">
          <h2>Users</h2>
          <form
            onSubmit={(e) => {
              e.preventDefault()
              setPage(1)
              setQuery(search.trim())
            }}
          >
            <input className="search-small" type="search" placeholder="Search name or email" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search users" />
          </form>
        </div>

        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>User</th>
                <th>Role</th>
                <th>Joined</th>
                <th>
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {users.users.map((u) => {
                const self = u._id === me._id
                return (
                  <tr key={u._id}>
                    <td>
                      <span className="table-title">
                        {u.name}
                        {u.githubId && <span className="chip chip-tiny">GitHub</span>}
                      </span>
                      <span className="table-sub">{u.email}</span>
                    </td>
                    <td>
                      <select value={u.role} disabled={self} onChange={(e) => changeRole(u, e.target.value)} aria-label={`Role for ${u.name}`}>
                        <option value="user">user</option>
                        <option value="organizer">organizer</option>
                        <option value="admin">admin</option>
                      </select>
                    </td>
                    <td>{formatShort(u.createdAt)}</td>
                    <td className="table-actions">
                      <button type="button" className="icon-btn danger-text" disabled={self} title="Delete user" aria-label={`Delete ${u.name}`} onClick={() => setToDelete(u)}>
                        <Icon name="trash" />
                      </button>
                    </td>
                  </tr>
                )
              })}
              {users.users.length === 0 && (
                <tr>
                  <td colSpan={4} className="muted">
                    No users found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <Pagination page={users.page || page} pages={users.pages} onChange={setPage} />
      </section>

      <ConfirmDialog
        open={Boolean(toDelete)}
        title="Delete this user?"
        message={toDelete ? `${toDelete.name} (${toDelete.email}) will be removed. This cannot be undone.` : ''}
        confirmLabel="Delete user"
        danger
        busy={busy}
        onConfirm={remove}
        onCancel={() => setToDelete(null)}
      />
    </div>
  )
}
