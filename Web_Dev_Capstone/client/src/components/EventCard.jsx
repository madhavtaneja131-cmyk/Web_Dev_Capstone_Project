import { Link } from 'react-router-dom'
import Poster from './Poster'
import { daysFromToday, formatClock, formatDay, formatMoney, isPast, seatsLeftLabel } from '../utils/format'

export default function EventCard({ event, to }) {
  const soldOut = (event.availableSeats ?? 1) <= 0
  const ended = isPast(event.date)
  const when = daysFromToday(event.date) || formatDay(event.date)
  const note = ended ? 'Ended' : seatsLeftLabel(event)
  const urgent = !ended && (soldOut || note.startsWith('Only'))

  return (
    <Link to={to || `/events/${event._id}`} className={`ticket-card ${ended || soldOut ? 'is-dim' : ''}`}>
      <Poster event={event} />
      <div className="ticket-perf" aria-hidden="true" />
      <div className="ticket-stub">
        <div className="ticket-info">
          <h3>{event.title}</h3>
          <p>
            {event.venue}, {event.city}
          </p>
        </div>
        <div className="ticket-row">
          <div className="ticket-when">
            <strong>{when}</strong>
            <span>{formatClock(event.time)}</span>
          </div>
          <div className="ticket-price">
            <strong>{formatMoney(event.ticketPrice)}</strong>
            <span className={urgent ? 'is-urgent' : ''}>{note}</span>
          </div>
        </div>
      </div>
    </Link>
  )
}
