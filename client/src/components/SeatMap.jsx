// Seat grid. States: available, selected (meri), held (kisi aur ne hold ki), booked
export default function SeatMap({ layout, booked, locks, mine, userId, onToggle, disabled }) {
  const heldByOthers = new Set(locks.filter((l) => l.by !== userId).map((l) => l.seat))

  return (
    <div className="seatmap">
      <div className="screen" aria-hidden="true">
        <span>Stage / Screen</span>
      </div>

      <div className="seat-rows" role="group" aria-label="Seat map">
        {layout.rows.map((row) => (
          <div className="seat-row" key={row.label}>
            <span className="seat-row-label" aria-hidden="true">
              {row.label}
            </span>
            <div className="seat-row-seats">
              {row.seats.map((id, index) => {
                const isBooked = booked.has(id)
                const isMine = mine.has(id)
                const isHeld = heldByOthers.has(id)
                const state = isBooked ? 'booked' : isMine ? 'selected' : isHeld ? 'held' : 'free'
                const label = {
                  booked: 'already booked',
                  selected: 'selected by you',
                  held: 'being selected by someone else',
                  free: 'available',
                }[state]
                return (
                  <span className="seat-cell" key={id}>
                    {index === 5 && <span className="aisle" aria-hidden="true" />}
                    <button
                      type="button"
                      className={`seat seat-${state}`}
                      aria-label={`Seat ${id}, ${label}`}
                      aria-pressed={isMine}
                      disabled={disabled || isBooked || isHeld}
                      onClick={() => onToggle(id)}
                    >
                      {index + 1}
                    </button>
                  </span>
                )
              })}
            </div>
            <span className="seat-row-label" aria-hidden="true">
              {row.label}
            </span>
          </div>
        ))}
      </div>

      <ul className="seat-legend">
        <li>
          <span className="seat seat-free" aria-hidden="true" /> Available
        </li>
        <li>
          <span className="seat seat-selected" aria-hidden="true" /> Yours
        </li>
        <li>
          <span className="seat seat-held" aria-hidden="true" /> Held by someone
        </li>
        <li>
          <span className="seat seat-booked" aria-hidden="true" /> Booked
        </li>
      </ul>
    </div>
  )
}
