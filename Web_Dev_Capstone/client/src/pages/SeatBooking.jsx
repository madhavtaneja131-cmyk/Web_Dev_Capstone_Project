import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import api, { errMsg } from '../api'
import { getSocket } from '../socket'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import SeatMap from '../components/SeatMap'
import Spinner from '../components/Spinner'
import Ticket from '../components/Ticket'
import Icon from '../components/Icon'
import { formatClock, formatDay, formatMoney, formatMoneyPlain, isPast } from '../utils/format'

const mmss = (ms) => {
  const s = Math.max(0, Math.ceil(ms / 1000))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

export default function SeatBooking() {
  const { id } = useParams()
  const { user } = useAuth()
  const toast = useToast()

  const [event, setEvent] = useState(null)
  const [seatInfo, setSeatInfo] = useState(null)
  const [booked, setBooked] = useState(() => new Set())
  const [locks, setLocks] = useState([])
  const [selected, setSelected] = useState([])
  const [viewers, setViewers] = useState(0)
  const [busy, setBusy] = useState(false)
  const [confirmed, setConfirmed] = useState(null)
  const [error, setError] = useState('')
  const [now, setNow] = useState(Date.now())

  const selectedRef = useRef([])
  selectedRef.current = selected
  const doneRef = useRef(false)

  const loadSeats = useCallback(async () => {
    const [ev, seats] = await Promise.all([api.get(`/events/${id}`), api.get(`/events/${id}/seats`)])
    setEvent(ev.data)
    setSeatInfo(seats.data)
    setBooked(new Set(seats.data.booked))
    setLocks(seats.data.locks)
  }, [id])

  useEffect(() => {
    loadSeats().catch((e) => setError(e.response?.status === 404 ? 'This event could not be found.' : errMsg(e)))
  }, [loadSeats])

  // Meri jo seats ka hold khatam ho gaya (ya server restart hua), unhe selection se hata do
  const applyLocks = useCallback(
    (list) => {
      setLocks(list)
      const mine = new Set(list.filter((l) => l.by === user._id).map((l) => l.seat))
      const kept = selectedRef.current.filter((s) => mine.has(s))
      if (kept.length !== selectedRef.current.length) {
        toast.info('Your hold on some seats ended. Please select them again.')
        setSelected(kept)
      }
    },
    [user._id, toast]
  )

  // Live updates (Socket.IO)
  useEffect(() => {
    const socket = getSocket()
    const join = () =>
      socket.emit('room:join', id, (res) => {
        if (res?.ok) applyLocks(res.locks)
      })

    const onLocks = (p) => p.eventId === id && applyLocks(p.locks)
    const onBooked = (p) => {
      if (p.eventId !== id) return
      setBooked((prev) => new Set([...prev, ...p.seats]))
      setEvent((ev) => (ev ? { ...ev, availableSeats: p.availableSeats } : ev))
    }
    const onReleased = (p) => {
      if (p.eventId !== id) return
      setBooked((prev) => {
        const next = new Set(prev)
        p.seats.forEach((s) => next.delete(s))
        return next
      })
      setEvent((ev) => (ev ? { ...ev, availableSeats: p.availableSeats } : ev))
    }
    const onCount = (p) => p.eventId === id && setViewers(p.count)

    socket.on('connect', join)
    socket.on('seats:locks', onLocks)
    socket.on('seats:booked', onBooked)
    socket.on('seats:released', onReleased)
    socket.on('room:count', onCount)
    if (socket.connected) join()

    return () => {
      socket.off('connect', join)
      socket.off('seats:locks', onLocks)
      socket.off('seats:booked', onBooked)
      socket.off('seats:released', onReleased)
      socket.off('room:count', onCount)
      // Page chhodte waqt apni hold ki hui seats free kar do
      if (!doneRef.current) {
        selectedRef.current.forEach((seat) => socket.emit('seat:unlock', { eventId: id, seat }))
      }
      socket.emit('room:leave', id)
    }
  }, [id, applyLocks])

  // Countdown ke liye
  useEffect(() => {
    if (selected.length === 0) return undefined
    const t = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(t)
  }, [selected.length])

  const toggle = (seat) => {
    const socket = getSocket()
    if (selected.includes(seat)) {
      setSelected((p) => p.filter((s) => s !== seat))
      socket.emit('seat:unlock', { eventId: id, seat })
      return
    }
    if (selected.length >= seatInfo.maxPerBooking) {
      toast.info(`You can select up to ${seatInfo.maxPerBooking} seats`)
      return
    }
    if (!socket.connected) {
      toast.error('Live connection lost. Reconnecting, please try again in a moment.')
      return
    }
    socket.emit('seat:lock', { eventId: id, seat }, (res) => {
      if (res?.ok) setSelected((p) => (p.includes(seat) ? p : [...p, seat]))
      else toast.error(res?.reason || 'This seat is not available')
    })
  }

  const confirm = async () => {
    setBusy(true)
    try {
      const { data } = await api.post('/bookings', { eventId: id, seats: selected })
      doneRef.current = true
      setSelected([])
      setConfirmed(data)
      toast.success('Booking confirmed')
    } catch (e) {
      toast.error(errMsg(e))
      if (e.response?.status === 409) {
        selected.forEach((seat) => getSocket().emit('seat:unlock', { eventId: id, seat }))
        setSelected([])
        loadSeats().catch(() => {})
      }
    } finally {
      setBusy(false)
    }
  }

  if (error) {
    return (
      <div className="container page-pad">
        <div className="empty">
          <h1>{error}</h1>
          <Link to="/" className="btn btn-primary">
            Browse events
          </Link>
        </div>
      </div>
    )
  }
  if (!event || !seatInfo) return <Spinner label="Loading seat map" />

  // ---------- Booking ho gayi ----------
  if (confirmed) {
    return (
      <div className="container page-pad narrow">
        <div className="success-head">
          <span className="success-badge">
            <Icon name="check" size={26} />
          </span>
          <h1>You are going to {confirmed.event?.title}</h1>
          <p>We have emailed your confirmation. Show the code below at the entry.</p>
        </div>
        <Ticket booking={confirmed} />
        <div className="row-actions center">
          <Link to="/my-bookings" className="btn btn-primary">
            View my tickets
          </Link>
          <Link to="/" className="btn btn-ghost">
            Find more shows
          </Link>
        </div>
      </div>
    )
  }

  const ended = isPast(event.date)
  const soldOut = event.availableSeats <= 0
  const myLocks = locks.filter((l) => l.by === user._id && selected.includes(l.seat))
  const remaining = myLocks.length ? Math.min(...myLocks.map((l) => l.expiresAt)) - now : 0
  const total = selected.length * event.ticketPrice

  return (
    <div className="container page-pad">
      <Link to={`/events/${event._id}`} className="back-link">
        Back to event details
      </Link>
      <header className="book-head">
        <h1>{event.title}</h1>
        <p>
          {formatDay(event.date)}, {formatClock(event.time)}, {event.venue}, {event.city}
        </p>
      </header>

      {(ended || soldOut) && (
        <div className="alert alert-error">{ended ? 'This event has already taken place.' : 'All seats for this event are booked.'}</div>
      )}

      <div className="book-grid">
        <div className="book-map">
          <SeatMap
            layout={seatInfo.layout}
            booked={booked}
            locks={locks}
            mine={new Set(selected)}
            userId={user._id}
            onToggle={toggle}
            disabled={ended}
          />
        </div>

        <aside className="book-summary" aria-label="Your selection">
          <h2>Your seats</h2>

          {selected.length === 0 ? (
            <p className="muted">Tap a seat on the map to start. Seats stay yours for 3 minutes while you decide.</p>
          ) : (
            <>
              <ul className="seat-chips">
                {selected.map((s) => (
                  <li key={s}>
                    <button type="button" onClick={() => toggle(s)} aria-label={`Remove seat ${s}`}>
                      {s} <Icon name="x" size={12} />
                    </button>
                  </li>
                ))}
              </ul>
              <p className="hold-timer">
                <Icon name="clock" size={16} /> Held for {mmss(remaining)}
              </p>
            </>
          )}

          <dl className="price-lines">
            <div>
              <dt>
                {selected.length} x {formatMoney(event.ticketPrice)}
              </dt>
              <dd>{formatMoneyPlain(total)}</dd>
            </div>
            <div className="price-total">
              <dt>Total</dt>
              <dd>{event.ticketPrice === 0 ? 'Free' : formatMoneyPlain(total)}</dd>
            </div>
          </dl>

          <button type="button" className="btn btn-primary btn-lg block" disabled={busy || selected.length === 0 || ended} onClick={confirm}>
            {busy ? 'Booking' : selected.length ? `Book ${selected.length} ${selected.length === 1 ? 'seat' : 'seats'}` : 'Select seats'}
          </button>

          <p className="live-dot small">{viewers > 1 ? `${viewers} people are looking at this show` : 'Seat map updates live'}</p>
        </aside>
      </div>
    </div>
  )
}
