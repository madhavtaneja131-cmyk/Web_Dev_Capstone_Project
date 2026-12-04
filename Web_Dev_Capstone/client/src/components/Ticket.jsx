import { formatClock, formatDayLong, formatMoneyPlain } from '../utils/format'

// Barcode jaisi decorative bars: booking code ke characters se banti hain (sirf design ke liye)
function Bars({ code }) {
  const widths = []
  for (let i = 0; i < code.length; i += 1) {
    const c = code.charCodeAt(i)
    widths.push((c % 3) + 1, ((c >> 2) % 3) + 1)
  }
  let x = 0
  const rects = widths.map((w, i) => {
    const rect = i % 2 === 0 ? <rect key={i} x={x} y="0" width={w} height="36" /> : null
    x += w + (i % 2 === 0 ? 1 : 1.5)
    return rect
  })
  return (
    <svg className="bars" viewBox={`0 0 ${Math.ceil(x)} 36`} preserveAspectRatio="none" aria-hidden="true">
      {rects}
    </svg>
  )
}

export default function Ticket({ booking, children }) {
  const { event } = booking
  const cancelled = booking.status === 'cancelled'
  const seats = booking.seats?.length ? booking.seats.join(', ') : `${booking.seatsBooked} seat${booking.seatsBooked > 1 ? 's' : ''}`

  return (
    <article className={`ticket ${cancelled ? 'is-cancelled' : ''}`}>
      <div className="ticket-main">
        <p className="ticket-kind">{event?.category || 'Event'}</p>
        <h3>{event?.title || 'Event removed'}</h3>
        {event && (
          <dl className="ticket-facts">
            <div>
              <dt>Date</dt>
              <dd>{formatDayLong(event.date)}</dd>
            </div>
            <div>
              <dt>Time</dt>
              <dd>{formatClock(event.time)}</dd>
            </div>
            <div>
              <dt>Venue</dt>
              <dd>
                {event.venue}, {event.city}
              </dd>
            </div>
            <div>
              <dt>Seats</dt>
              <dd>{seats}</dd>
            </div>
          </dl>
        )}
      </div>

      <div className="ticket-cut" aria-hidden="true" />

      <div className="ticket-side">
        <Bars code={booking.bookingCode || booking._id} />
        <p className="ticket-code">{booking.bookingCode || 'Legacy booking'}</p>
        <p className="ticket-amount">{formatMoneyPlain(booking.totalAmount)}</p>
        {cancelled && <span className="stamp">Cancelled</span>}
        {children}
      </div>
    </article>
  )
}
