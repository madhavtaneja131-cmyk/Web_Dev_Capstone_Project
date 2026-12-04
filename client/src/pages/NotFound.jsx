import { Link } from 'react-router-dom'

export default function NotFound() {
  return (
    <div className="container page-pad">
      <div className="empty">
        <h1>This page does not exist</h1>
        <p>The link may be broken, or the event may have been removed.</p>
        <Link to="/" className="btn btn-primary">
          Browse events
        </Link>
      </div>
    </div>
  )
}
