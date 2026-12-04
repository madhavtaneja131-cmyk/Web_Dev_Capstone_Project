import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import api, { errMsg } from '../api'
import { useToast } from '../context/ToastContext'
import ConfirmDialog from '../components/ConfirmDialog'
import Icon from '../components/Icon'
import Spinner from '../components/Spinner'
import Ticket from '../components/Ticket'
import { isPast } from '../utils/format'

const TABS = [
  { key: 'upcoming', label: 'Upcoming' },
  { key: 'past', label: 'Past' },
  { key: 'cancelled', label: 'Cancelled' },
]

const printTicket = (e) => {
  const el = e.currentTarget.closest('.ticket')
  document.body.classList.add('printing')
  el.classList.add('print-target')
  const cleanup = () => {
    document.body.classList.remove('printing')
    el.classList.remove('print-target')
    window.removeEventListener('afterprint', cleanup)
  }
  window.addEventListener('afterprint', cleanup)
  window.print()
}

export default function MyBookings() {
  const toast = useToast()
  const [bookings, setBookings] = useState(null)
  const [tab, setTab] = useState('upcoming')
  const [error, setError] = useState('')
  const [toCancel, setToCancel] = useState(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    api
      .get('/bookings/my')
      .then(({ data }) => setBookings(data))
      .catch((e) => setError(errMsg(e)))
  }, [])

  const groups = useMemo(() => {
    const g = { upcoming: [], past: [], cancelled: [] }
    ;(bookings || []).forEach((b) => {
      if (b.status === 'cancelled') g.cancelled.push(b)
      else if (b.event && isPast(b.event.date)) g.past.push(b)
      else g.upcoming.push(b)
    })
    return g
  }, [bookings])

  // Pehla tab jisme kuch ho, wahi khulna chahiye
  useEffect(() => {
    if (bookings && groups[tab].length === 0) {
      const firstFilled = TABS.find((t) => groups[t.key].length > 0)
      if (firstFilled) setTab(firstFilled.key)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bookings])

  const cancel = async () => {
    setBusy(true)
    try {
      const { data } = await api.patch(`/bookings/${toCancel._id}/cancel`)
      setBookings((list) => list.map((b) => (b._id === toCancel._id ? { ...b, ...data.booking } : b)))
      toast.success('Booking cancelled. The seats are free again.')
      setToCancel(null)
    } catch (e) {
      toast.error(errMsg(e))
    } finally {
      setBusy(false)
    }
  }

  if (error) return <div className="container page-pad"><div className="alert alert-error">{error}</div></div>
  if (!bookings) return <Spinner label="Loading your tickets" />

  const list = groups[tab]

  return (
    <div className="container page-pad">
      <header className="page-head">
        <h1>My tickets</h1>
        <p className="muted">{bookings.length === 0 ? 'Nothing booked yet.' : `${groups.upcoming.length} upcoming`}</p>
      </header>

      <div className="tabs" role="tablist">
        {TABS.map((t) => (
          <button key={t.key} type="button" role="tab" aria-selected={tab === t.key} className={`tab ${tab === t.key ? 'is-active' : ''}`} onClick={() => setTab(t.key)}>
            {t.label} <span className="tab-count">{groups[t.key].length}</span>
          </button>
        ))}
      </div>

      {list.length === 0 ? (
        <div className="empty">
          <h3>{tab === 'upcoming' ? 'No upcoming tickets' : tab === 'past' ? 'No past tickets' : 'No cancelled bookings'}</h3>
          {tab === 'upcoming' && (
            <>
              <p>Pick a show and choose your seats. Your tickets will appear here.</p>
              <Link to="/" className="btn btn-primary">
                Browse events
              </Link>
            </>
          )}
        </div>
      ) : (
        <div className="ticket-list">
          {list.map((b) => (
            <Ticket key={b._id} booking={b}>
              {b.status === 'confirmed' && (
                <div className="ticket-actions">
                  <button type="button" className="btn btn-ghost btn-sm" onClick={printTicket}>
                    <Icon name="print" size={15} /> Print
                  </button>
                  {tab === 'upcoming' && (
                    <button type="button" className="btn btn-ghost btn-sm danger-text" onClick={() => setToCancel(b)}>
                      Cancel
                    </button>
                  )}
                </div>
              )}
            </Ticket>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(toCancel)}
        title="Cancel this booking?"
        message={toCancel ? `Seats ${toCancel.seats?.join(', ') || toCancel.seatsBooked} for ${toCancel.event?.title} will be released and a cancellation email will be sent.` : ''}
        confirmLabel="Cancel booking"
        danger
        busy={busy}
        onConfirm={cancel}
        onCancel={() => setToCancel(null)}
      />
    </div>
  )
}
