export function CardSkeleton() {
  return (
    <div className="ticket-card skeleton" aria-hidden="true">
      <div className="poster sk-block" />
      <div className="ticket-perf" />
      <div className="ticket-stub">
        <div className="sk-line w70" />
        <div className="sk-line w50" />
        <div className="sk-line w90" />
      </div>
    </div>
  )
}
