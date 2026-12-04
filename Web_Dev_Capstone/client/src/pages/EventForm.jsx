import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import api, { errMsg } from '../api'
import { useToast } from '../context/ToastContext'
import EventCard from '../components/EventCard'
import Spinner from '../components/Spinner'
import { CATEGORIES, toInputDate } from '../utils/format'

const EMPTY = {
  title: '', description: '', category: 'Movie', language: '', duration: '',
  venue: '', city: '', date: '', time: '19:00', ticketPrice: '', totalSeats: '', posterUrl: '',
}

const validate = (f, minSeats) => {
  const e = {}
  if (f.title.trim().length < 2) e.title = 'Give the event a title'
  if (f.description.trim().length < 10) e.description = 'Describe the event in at least 10 characters'
  if (f.venue.trim().length < 2) e.venue = 'Where is it happening?'
  if (f.city.trim().length < 2) e.city = 'Which city?'
  if (!f.date) e.date = 'Pick a date'
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(f.time)) e.time = 'Pick a start time'
  if (f.ticketPrice === '' || Number(f.ticketPrice) < 0) e.ticketPrice = 'Enter a price (0 for free)'
  const seats = Number(f.totalSeats)
  if (!Number.isInteger(seats) || seats < 1 || seats > 500) e.totalSeats = 'Enter a whole number from 1 to 500'
  else if (seats < minSeats) e.totalSeats = `${minSeats} seats are already sold, so this cannot be lower`
  if (f.posterUrl && !/^https?:\/\/.+/i.test(f.posterUrl.trim())) e.posterUrl = 'Use a link that starts with http:// or https://'
  return e
}

export default function EventForm() {
  const { id } = useParams()
  const editing = Boolean(id)
  const navigate = useNavigate()
  const toast = useToast()

  const [form, setForm] = useState(EMPTY)
  const [sold, setSold] = useState(0)
  const [errors, setErrors] = useState({})
  const [serverError, setServerError] = useState('')
  const [loading, setLoading] = useState(editing)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!editing) return
    api
      .get(`/events/${id}`)
      .then(({ data }) => {
        setForm({
          title: data.title, description: data.description, category: data.category,
          language: data.language || '', duration: data.duration || '', venue: data.venue, city: data.city,
          date: toInputDate(data.date), time: data.time, ticketPrice: data.ticketPrice,
          totalSeats: data.totalSeats, posterUrl: data.posterUrl || '',
        })
        setSold(data.totalSeats - data.availableSeats)
      })
      .catch((e) => setServerError(errMsg(e)))
      .finally(() => setLoading(false))
  }, [editing, id])

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value })

  const preview = useMemo(() => {
    const seats = Number(form.totalSeats) || 0
    return {
      _id: 'preview',
      title: form.title.trim() || 'Your event title',
      category: form.category,
      venue: form.venue.trim() || 'Venue',
      city: form.city.trim() || 'City',
      date: form.date || new Date().toISOString(),
      time: form.time || '19:00',
      ticketPrice: Number(form.ticketPrice) || 0,
      totalSeats: seats || 1,
      availableSeats: seats ? seats - sold : 1,
      posterUrl: form.posterUrl.trim(),
    }
  }, [form, sold])

  const submit = async (e) => {
    e.preventDefault()
    setServerError('')
    const found = validate(form, sold)
    setErrors(found)
    if (Object.keys(found).length) return

    const payload = {
      ...form,
      title: form.title.trim(),
      description: form.description.trim(),
      venue: form.venue.trim(),
      city: form.city.trim(),
      language: form.language.trim(),
      posterUrl: form.posterUrl.trim(),
      duration: Number(form.duration) || 0,
      ticketPrice: Number(form.ticketPrice),
      totalSeats: Number(form.totalSeats),
    }

    setBusy(true)
    try {
      if (editing) await api.put(`/events/${id}`, payload)
      else await api.post('/events', payload)
      toast.success(editing ? 'Event updated' : 'Event published')
      navigate('/organizer')
    } catch (err) {
      setServerError(errMsg(err))
    } finally {
      setBusy(false)
    }
  }

  if (loading) return <Spinner label="Loading event" />

  const Field = ({ name, label, hint, children }) => (
    <label className="field">
      <span>{label}</span>
      {children}
      {hint && !errors[name] && <small className="field-hint">{hint}</small>}
      {errors[name] && <em className="field-error">{errors[name]}</em>}
    </label>
  )

  return (
    <div className="container page-pad">
      <Link to="/organizer" className="back-link">
        Back to dashboard
      </Link>
      <header className="page-head">
        <h1>{editing ? 'Edit event' : 'Create an event'}</h1>
      </header>

      <div className="form-grid">
        <form className="panel form" onSubmit={submit} noValidate>
          {serverError && (
            <div className="alert alert-error" role="alert">
              {serverError}
            </div>
          )}

          {Field({ name: 'title', label: 'Title', children: <input value={form.title} onChange={set('title')} maxLength={120} aria-invalid={Boolean(errors.title)} /> })}

          <div className="field-pair">
            {Field({
              name: 'category',
              label: 'Category',
              children: (
                <select value={form.category} onChange={set('category')}>
                  {CATEGORIES.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              ),
            })}
            {Field({ name: 'language', label: 'Language', hint: 'Optional', children: <input value={form.language} onChange={set('language')} /> })}
          </div>

          {Field({
            name: 'description',
            label: 'Description',
            children: <textarea rows={5} value={form.description} onChange={set('description')} maxLength={2000} aria-invalid={Boolean(errors.description)} />,
          })}

          <div className="field-pair">
            {Field({ name: 'venue', label: 'Venue', children: <input value={form.venue} onChange={set('venue')} aria-invalid={Boolean(errors.venue)} /> })}
            {Field({ name: 'city', label: 'City', children: <input value={form.city} onChange={set('city')} aria-invalid={Boolean(errors.city)} /> })}
          </div>

          <div className="field-trio">
            {Field({ name: 'date', label: 'Date', children: <input type="date" value={form.date} onChange={set('date')} aria-invalid={Boolean(errors.date)} /> })}
            {Field({ name: 'time', label: 'Start time', children: <input type="time" value={form.time} onChange={set('time')} aria-invalid={Boolean(errors.time)} /> })}
            {Field({ name: 'duration', label: 'Duration (minutes)', hint: 'Optional', children: <input type="number" min="0" value={form.duration} onChange={set('duration')} /> })}
          </div>

          <div className="field-pair">
            {Field({ name: 'ticketPrice', label: 'Price per seat (₹)', hint: 'Use 0 for a free event', children: <input type="number" min="0" value={form.ticketPrice} onChange={set('ticketPrice')} aria-invalid={Boolean(errors.ticketPrice)} /> })}
            {Field({ name: 'totalSeats', label: 'Total seats', hint: 'Up to 500, laid out 10 per row', children: <input type="number" min="1" max="500" value={form.totalSeats} onChange={set('totalSeats')} aria-invalid={Boolean(errors.totalSeats)} /> })}
          </div>

          {Field({ name: 'posterUrl', label: 'Poster image link', hint: 'Optional. We create a poster from the title if you leave this empty.', children: <input type="url" placeholder="https://" value={form.posterUrl} onChange={set('posterUrl')} aria-invalid={Boolean(errors.posterUrl)} /> })}

          <div className="row-actions">
            <button type="submit" className="btn btn-primary btn-lg" disabled={busy}>
              {busy ? 'Saving' : editing ? 'Save changes' : 'Publish event'}
            </button>
            <Link to="/organizer" className="btn btn-ghost btn-lg">
              Cancel
            </Link>
          </div>
        </form>

        <aside className="form-preview" aria-label="Preview">
          <h2>How it looks to buyers</h2>
          <div className="preview-card" aria-hidden="true">
            <EventCard event={preview} to="#" />
          </div>
          {editing && sold > 0 && <p className="muted">{sold} seats are already sold. Changing the date or venue does not notify buyers.</p>}
        </aside>
      </div>
    </div>
  )
}
