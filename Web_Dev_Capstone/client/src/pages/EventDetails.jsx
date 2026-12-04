
import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import api, { errMsg } from '../api'
import { useAuth } from '../context/AuthContext'
import EventChat from '../components/EventChat'
import Icon from '../components/Icon'
import Poster from '../components/Poster'
import Spinner from '../components/Spinner'
import {
  formatClock,
  formatDayLong,
  formatDuration,
  formatMoney,
  isPast,
  seatsLeftLabel,
} from '../utils/format'

export default function EventDetails() {
  const { id } = useParams()
  const { user } = useAuth()
  const navigate = useNavigate()

  const [event, setEvent] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    setEvent(null)
    setError('')

    api
      .get(`/events/${id}`)
      .then(({ data }) => setEvent(data))
      .catch((e) =>
        setError(
          e.response?.status === 404 || e.response?.status === 400
            ? 'This event could not be found.'
            : errMsg(e)
        )
      )
  }, [id])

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

  if (!event) return <Spinner label="Loading event" />

  const ended = isPast(event.date)
  const soldOut = event.availableSeats <= 0
  const sold = event.totalSeats - event.availableSeats
  const percent =
    event.totalSeats > 0
      ? Math.min(100, Math.round((sold / event.totalSeats) * 100))
      : 0

  const canBook = !ended && !soldOut
  const isOwner =
    user &&
    (user.role === 'admin' || user._id === event.organizer?._id)

  return (
    <>
      <section
        className="detail-hero"
        style={{
          '--h': Array.from(event.title).reduce(
            (h, c) => (h * 31 + c.charCodeAt(0)) % 360,
            0
          ),
          backgroundImage: event.posterUrl
            ? `linear-gradient(90deg, rgba(10,10,18,.97), rgba(10,10,18,.85), rgba(10,10,18,.55)), url("${event.posterUrl}")`
            : undefined,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }}
      >
        <div className="container detail-grid">
          <Poster event={event} className="detail-poster" />

          <div className="detail-main">
            <span className="chip">{event.category}</span>

            <h1>{event.title}</h1>

            <p className="muted">
              Your next unforgettable experience starts here.
            </p>

            <ul className="facts">
              <li>
                <Icon name="calendar" />
                <span>{formatDayLong(event.date)}</span>
              </li>

              <li>
                <Icon name="clock" />
                <span>
                  {formatClock(event.time)}
                  {event.duration
                    ? ` • ${formatDuration(event.duration)}`
                    : ''}
                  {event.language ? ` • ${event.language}` : ''}
                </span>
              </li>

              <li>
                <Icon name="pin" />
                <span>
                  {event.venue}, {event.city}
                </span>
              </li>
            </ul>

            <div className="buy">
              <div className="buy-price">
                <strong>{formatMoney(event.ticketPrice)}</strong>
                {event.ticketPrice > 0 && <span>per seat</span>}
              </div>

              <div
                className="meter"
                aria-label={`${percent}% of seats sold`}
              >
                <div
                  className="meter-fill"
                  style={{ width: `${percent}%` }}
                />
              </div>

              <p className="meter-text">
                {ended
                  ? 'This event has ended'
                  : seatsLeftLabel(event)}
              </p>

              {canBook ? (
                <button
                  type="button"
                  className="btn btn-primary btn-lg"
                  onClick={() =>
                    navigate(`/events/${event._id}/book`)
                  }
                >
                  <Icon name="ticket" /> Book Tickets
                </button>
              ) : (
                <button
                  type="button"
                  className="btn btn-lg"
                  disabled
                >
                  {ended ? 'Event ended' : 'Sold out'}
                </button>
              )}

              {!user && canBook && (
                <p className="hint">
                  You will be asked to log in before booking.
                </p>
              )}

              {isOwner && (
                <p className="hint">
                  <Link to={`/organizer/events/${event._id}/edit`}>
                    Edit this event
                  </Link>
                  {' or '}
                  <Link to={`/organizer/events/${event._id}/attendees`}>
                    View attendees
                  </Link>
                </p>
              )}
            </div>
          </div>
        </div>
      </section>

      <section className="container detail-body">
        <div className="detail-about">
          <h2>About this event</h2>
          <p>{event.description}</p>

          {event.organizer?.name && (
            <p className="muted">
              Organised by {event.organizer.name}
            </p>
          )}

          <div className="facts">
            <div>
              <strong>{event.totalSeats}</strong>
              <p className="muted">Total seats</p>
            </div>

            <div>
              <strong>{event.availableSeats}</strong>
              <p className="muted">Available seats</p>
            </div>

            <div>
              <strong>{percent}%</strong>
              <p className="muted">Seats booked</p>
            </div>
          </div>
        </div>

        <EventChat eventId={event._id} />
      </section>
    </>
  )
}
