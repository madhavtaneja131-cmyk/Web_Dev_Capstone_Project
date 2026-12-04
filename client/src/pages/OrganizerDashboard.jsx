import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api, { errMsg } from '../api'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import BarChart from '../components/BarChart'
import ConfirmDialog from '../components/ConfirmDialog'
import Icon from '../components/Icon'
import Spinner from '../components/Spinner'
import { formatDay, formatMoneyPlain, isPast } from '../utils/format'

export default function OrganizerDashboard() {
  const { user } = useAuth()
  const toast = useToast()
  const [stats, setStats] = useState(null)
  const [events, setEvents] = useState(null)
  const [error, setError] = useState('')
  const [toDelete, setToDelete] = useState(null)
  const [busy, setBusy] = useState(false)

  const load = () =>
    Promise.all([api.get('/events/organizer/stats'), api.get('/events/organizer/mine')])
      .then(([s, e]) => {
        setStats(s.data)
        setEvents(e.data)
      })
      .catch((err) => setError(errMsg(err)))

  useEffect(() => {
    load()
  }, [])

  const remove = async () => {
    setBusy(true)
    try {
      const { data } = await api.delete(`/events/${toDelete._id}`)
      toast.success(data.cancelledBookings ? `Event deleted. ${data.cancelledBookings} booking(s) were cancelled.` : 'Event deleted')
      setToDelete(null)
      await load()
    } catch (e) {
      toast.error(errMsg(e))
    } finally {
      setBusy(false)
    }
  }

  if (error) return <div className="container page-pad"><div className="alert alert-error">{error}</div></div>
  if (!stats || !events) return <Spinner label="Loading dashboard" />

  const { totals, perEvent, daily } = stats
  const topRevenue = Math.max(...perEvent.map((p) => p.revenue), 1)

  return (
    <div className="container page-pad">
      <header className="page-head split">
        <div>
          <h1>{user.role === 'admin' ? 'All events' : 'Your events'}</h1>
          <p className="muted">Sales and attendance for the last 14 days and overall.</p>
        </div>
        <Link to="/organizer/events/new" className="btn btn-primary">
          <Icon name="plus" size={16} /> Create event
        </Link>
      </header>

      <dl className="ledger">
        <div>
          <dt>Revenue</dt>
          <dd>{formatMoneyPlain(totals.revenue)}</dd>
        </div>
        <div>
          <dt>Tickets sold</dt>
          <dd>{totals.tickets}</dd>
        </div>
        <div>
          <dt>Bookings</dt>
          <dd>{totals.bookings}</dd>
        </div>
        <div>
          <dt>Events</dt>
          <dd>
            {totals.events} <small>{totals.upcoming} upcoming</small>
          </dd>
        </div>
      </dl>

      <div className="dash-grid">
        <section className="panel">
          <h2>Revenue, last 14 days</h2>
          <BarChart data={daily} />
        </section>

        <section className="panel">
          <h2>Revenue by event</h2>
          {perEvent.length === 0 ? (
            <p className="muted">Sales will show up here after the first booking.</p>
          ) : (
            <ul className="hbars">
              {perEvent.slice(0, 6).map((p) => (
                <li key={p.eventId}>
                  <div className="hbar-top">
                    <span>{p.title}</span>
                    <strong>{formatMoneyPlain(p.revenue)}</strong>
                  </div>
                  <div className="hbar-track">
                    <div className="hbar-fill" style={{ width: `${Math.max((p.revenue / topRevenue) * 100, 2)}%` }} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section className="panel">
        <h2>Events</h2>
        {events.length === 0 ? (
          <div className="empty flat">
            <h3>You have not created an event yet</h3>
            <p>Add a show, set the price and the number of seats, and it goes live straight away.</p>
            <Link to="/organizer/events/new" className="btn btn-primary">
              Create your first event
            </Link>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Event</th>
                  <th>Date</th>
                  <th>Seats sold</th>
                  <th className="num">Revenue</th>
                  <th>
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {events.map((e) => {
                  const sold = e.totalSeats - e.availableSeats
                  return (
                    <tr key={e._id}>
                      <td>
                        <Link to={`/events/${e._id}`} className="table-title">
                          {e.title}
                        </Link>
                        <span className="table-sub">
                          {e.category}, {e.city}
                        </span>
                      </td>
                      <td>
                        {formatDay(e.date)}
                        {isPast(e.date) && <span className="chip chip-tiny">Ended</span>}
                      </td>
                      <td>
                        <div className="meter small" aria-hidden="true">
                          <div className="meter-fill" style={{ width: `${Math.round((sold / e.totalSeats) * 100)}%` }} />
                        </div>
                        <span className="table-sub">
                          {sold} of {e.totalSeats}
                        </span>
                      </td>
                      <td className="num">{formatMoneyPlain(e.revenue)}</td>
                      <td className="table-actions">
                        <Link to={`/organizer/events/${e._id}/attendees`} className="icon-btn" title="Attendees" aria-label={`Attendees of ${e.title}`}>
                          <Icon name="users" />
                        </Link>
                        <Link to={`/organizer/events/${e._id}/edit`} className="icon-btn" title="Edit" aria-label={`Edit ${e.title}`}>
                          <Icon name="edit" />
                        </Link>
                        <button type="button" className="icon-btn danger-text" title="Delete" aria-label={`Delete ${e.title}`} onClick={() => setToDelete(e)}>
                          <Icon name="trash" />
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <ConfirmDialog
        open={Boolean(toDelete)}
        title="Delete this event?"
        message={toDelete ? `${toDelete.title} will be removed. Any confirmed bookings (${toDelete.bookings}) will be cancelled and those people will get an email.` : ''}
        confirmLabel="Delete event"
        danger
        busy={busy}
        onConfirm={remove}
        onCancel={() => setToDelete(null)}
      />
    </div>
  )
}
