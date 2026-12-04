import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import api, { errMsg } from '../api'
import Icon from '../components/Icon'
import Spinner from '../components/Spinner'
import { downloadCsv, formatClock, formatDateTime, formatDay, formatMoneyPlain } from '../utils/format'

export default function Attendees() {
  const { id } = useParams()
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [query, setQuery] = useState('')

  useEffect(() => {
    api
      .get(`/events/${id}/attendees`)
      .then(({ data: d }) => setData(d))
      .catch((e) => setError(errMsg(e)))
  }, [id])

  const rows = useMemo(() => {
    if (!data) return []
    const q = query.trim().toLowerCase()
    return q ? data.attendees.filter((a) => a.name.toLowerCase().includes(q) || a.email.toLowerCase().includes(q) || (a.bookingCode || '').toLowerCase().includes(q)) : data.attendees
  }, [data, query])

  if (error) return <div className="container page-pad"><div className="alert alert-error">{error}</div></div>
  if (!data) return <Spinner label="Loading attendees" />

  const { event, attendees } = data
  const seatsSold = attendees.reduce((s, a) => s + a.seatsBooked, 0)
  const revenue = attendees.reduce((s, a) => s + a.totalAmount, 0)

  const exportCsv = () =>
    downloadCsv(`attendees-${event.title.replace(/\W+/g, '-').toLowerCase()}.csv`, [
      ['Name', 'Email', 'Seats', 'Tickets', 'Amount', 'Booking code', 'Booked at'],
      ...attendees.map((a) => [a.name, a.email, a.seats.join(' '), a.seatsBooked, a.totalAmount, a.bookingCode, a.bookedAt]),
    ])

  return (
    <div className="container page-pad">
      <Link to="/organizer" className="back-link">
        Back to dashboard
      </Link>
      <header className="page-head split">
        <div>
          <h1>{event.title}</h1>
          <p className="muted">
            {formatDay(event.date)}, {formatClock(event.time)}, {event.venue}, {event.city}
          </p>
        </div>
        <button type="button" className="btn btn-ghost" onClick={exportCsv} disabled={attendees.length === 0}>
          <Icon name="download" size={16} /> Export CSV
        </button>
      </header>

      <dl className="ledger compact">
        <div>
          <dt>Bookings</dt>
          <dd>{attendees.length}</dd>
        </div>
        <div>
          <dt>Seats filled</dt>
          <dd>
            {seatsSold} <small>of {event.totalSeats}</small>
          </dd>
        </div>
        <div>
          <dt>Revenue</dt>
          <dd>{formatMoneyPlain(revenue)}</dd>
        </div>
      </dl>

      <section className="panel">
        <div className="panel-head">
          <h2>Who is coming</h2>
          <input className="search-small" type="search" placeholder="Search name, email or code" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search attendees" />
        </div>

        {rows.length === 0 ? (
          <div className="empty flat">
            <h3>{attendees.length === 0 ? 'No bookings yet' : 'No one matches that search'}</h3>
            {attendees.length === 0 && <p>Share the event link. Bookings will show up here as they come in.</p>}
          </div>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Attendee</th>
                  <th>Seats</th>
                  <th>Code</th>
                  <th>Booked</th>
                  <th className="num">Paid</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((a) => (
                  <tr key={a._id}>
                    <td>
                      <span className="table-title">{a.name}</span>
                      <span className="table-sub">{a.email}</span>
                    </td>
                    <td>{a.seats.length ? a.seats.join(', ') : a.seatsBooked}</td>
                    <td className="code">{a.bookingCode || '-'}</td>
                    <td>{formatDateTime(a.bookedAt)}</td>
                    <td className="num">{formatMoneyPlain(a.totalAmount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}
