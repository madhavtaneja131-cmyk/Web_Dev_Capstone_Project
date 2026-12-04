import { useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { BRAND, initials } from '../utils/format'
import Icon from './Icon'

export default function Navbar() {
  const { user, logout } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)

  const close = () => setOpen(false)

  const handleLogout = async () => {
    await logout()
    close()
    toast.info('You have been logged out')
    navigate('/')
  }

  return (
    <header className="nav">
      <div className="nav-inner">
        <Link to="/" className="brand" onClick={close}>
          <span className="brand-mark">
            <Icon name="ticket" size={20} />
          </span>
          <span className="brand-name">{BRAND}</span>
        </Link>

        <button type="button" className="nav-toggle" aria-label="Menu" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
          <Icon name={open ? 'x' : 'menu'} size={22} />
        </button>

        <nav className={`nav-links ${open ? 'is-open' : ''}`}>
          <NavLink to="/" end onClick={close}>
            Explore
          </NavLink>
          <NavLink to="/movies" onClick={close}>Movies</NavLink>
          {user && <NavLink to="/watchlist" onClick={close}>Watchlist</NavLink>}

          {user && (
            <NavLink to="/my-bookings" onClick={close}>
              My tickets
            </NavLink>
          )}
          {user && (user.role === 'organizer' || user.role === 'admin') && (
            <NavLink to="/organizer" onClick={close}>
              Dashboard
            </NavLink>
          )}
          {user?.role === 'admin' && (
            <NavLink to="/admin" onClick={close}>
              Admin
            </NavLink>
          )}

          <span className="nav-spacer" />

          {user ? (
            <div className="nav-user">
              <span className="avatar" aria-hidden="true">
                {user.avatar ? <img src={user.avatar} alt="" /> : initials(user.name)}
              </span>
              <span className="nav-user-text">
                <strong>{user.name}</strong>
                <small>{user.role}</small>
              </span>
              <button type="button" className="btn btn-ghost btn-sm" onClick={handleLogout}>
                <Icon name="logout" size={16} />
                Log out
              </button>
            </div>
          ) : (
            <div className="nav-auth">
              <Link to="/login" className="btn btn-ghost btn-sm" onClick={close}>
                Log in
              </Link>
              <Link to="/register" className="btn btn-primary btn-sm" onClick={close}>
                Sign up
              </Link>
            </div>
          )}
        </nav>
      </div>
    </header>
  )
}
