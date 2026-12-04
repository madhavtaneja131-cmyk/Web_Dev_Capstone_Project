import { Link, Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import Spinner from './Spinner'

// roles diye hon to sirf wahi roles andar ja sakte hain (RBAC)
export default function ProtectedRoute({ roles, children }) {
  const { user, ready } = useAuth()
  const location = useLocation()

  if (!ready) return <Spinner label="Checking your session" />
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />

  if (roles && !roles.includes(user.role)) {
    return (
      <div className="container page-pad">
        <div className="empty">
          <h2>This page is not available for your account</h2>
          <p>You are logged in as {user.role}. This area needs {roles.join(' or ')} access.</p>
          <Link to="/" className="btn btn-primary">
            Back to events
          </Link>
        </div>
      </div>
    )
  }
  return children
}
