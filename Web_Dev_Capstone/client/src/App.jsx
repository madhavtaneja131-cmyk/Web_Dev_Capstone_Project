import { useEffect } from 'react'
import { Route, Routes, useLocation } from 'react-router-dom'
import Navbar from './components/Navbar'
import Footer from './components/Footer'
import ProtectedRoute from './components/ProtectedRoute'
import Home from './pages/Home'
import EventDetails from './pages/EventDetails'
import SeatBooking from './pages/SeatBooking'
import Login from './pages/Login'
import Register from './pages/Register'
import OAuthSuccess from './pages/OAuthSuccess'
import MyBookings from './pages/MyBookings'
import OrganizerDashboard from './pages/OrganizerDashboard'
import EventForm from './pages/EventForm'
import Attendees from './pages/Attendees'
import AdminPanel from './pages/AdminPanel'
import NotFound from './pages/NotFound'
import Movies from './pages/Movies'
import MovieDetails from './pages/MovieDetails'
import Watchlist from './pages/Watchlist'

const ORGANIZER = ['organizer', 'admin']

function ScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  return null
}

export default function App() {
  return (
    <div className="app-shell">
      <ScrollToTop />
      <Navbar />
      <main className="main">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/movies" element={<Movies />} />
          <Route path="/movies/:id" element={<MovieDetails />} />
          <Route path="/watchlist" element={<ProtectedRoute><Watchlist /></ProtectedRoute>} />
          <Route path="/events/:id" element={<EventDetails />} />
          <Route path="/events/:id/book" element={<ProtectedRoute><SeatBooking /></ProtectedRoute>} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/oauth/success" element={<OAuthSuccess />} />
          <Route path="/my-bookings" element={<ProtectedRoute><MyBookings /></ProtectedRoute>} />
          <Route path="/organizer" element={<ProtectedRoute roles={ORGANIZER}><OrganizerDashboard /></ProtectedRoute>} />
          <Route path="/organizer/events/new" element={<ProtectedRoute roles={ORGANIZER}><EventForm /></ProtectedRoute>} />
          <Route path="/organizer/events/:id/edit" element={<ProtectedRoute roles={ORGANIZER}><EventForm /></ProtectedRoute>} />
          <Route path="/organizer/events/:id/attendees" element={<ProtectedRoute roles={ORGANIZER}><Attendees /></ProtectedRoute>} />
          <Route path="/admin" element={<ProtectedRoute roles={['admin']}><AdminPanel /></ProtectedRoute>} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      <Footer />
    </div>
  )
}
