import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import api, { API_URL, errMsg } from '../api'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import Icon from '../components/Icon'

const DEMO = [
  { label: 'Attendee', email: 'user@bookmyshow.dev', password: 'User@123' },
  { label: 'Organizer', email: 'organizer@bookmyshow.dev', password: 'Organizer@123' },
  { label: 'Admin', email: 'admin@bookmyshow.dev', password: 'Admin@123' },
]

export default function Login() {
  const { login, user } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()
  const location = useLocation()
  const from = location.state?.from || '/'

  const [form, setForm] = useState({ email: '', password: '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [github, setGithub] = useState(false)

  useEffect(() => {
    if (user) navigate(from, { replace: true })
  }, [user, from, navigate])

  useEffect(() => {
    api.get('/auth/providers').then(({ data }) => setGithub(data.github)).catch(() => {})
  }, [])

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    if (!form.email.trim() || !form.password) {
      setError('Enter your email and password')
      return
    }
    setBusy(true)
    try {
      const u = await login(form.email.trim(), form.password)
      toast.success(`Welcome back, ${u.name.split(' ')[0]}`)
      navigate(from, { replace: true })
    } catch (err) {
      setError(errMsg(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="auth">
      <aside className="auth-side">
        <div className="auth-ticket" aria-hidden="true">
          <span>Admit one</span>
          <strong>Seat A1</strong>
        </div>
        <h2>Your seats are saved here.</h2>
        <p>Log in to see your tickets, book new shows and chat with other people going.</p>
      </aside>

      <div className="auth-form-wrap">
        <form className="auth-form" onSubmit={submit} noValidate>
          <h1>Log in</h1>
          <p className="muted">
            New here? <Link to="/register">Create an account</Link>
          </p>

          {error && (
            <div className="alert alert-error" role="alert">
              {error}
            </div>
          )}

          <label className="field">
            <span>Email</span>
            <input type="email" autoComplete="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          </label>
          <label className="field">
            <span>Password</span>
            <input type="password" autoComplete="current-password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
          </label>

          <button type="submit" className="btn btn-primary btn-lg block" disabled={busy}>
            {busy ? 'Logging in' : 'Log in'}
          </button>

          {github && (
            <>
              <div className="divider">
                <span>or</span>
              </div>
              <a className="btn btn-dark btn-lg block" href={`${API_URL}/api/auth/github`}>
                <Icon name="github" /> Continue with GitHub
              </a>
            </>
          )}

          {import.meta.env.DEV && (
            <div className="demo">
              <p className="muted">Demo accounts (run npm run seed in the server first)</p>
              <div className="demo-row">
                {DEMO.map((d) => (
                  <button key={d.label} type="button" className="chip-btn" onClick={() => setForm({ email: d.email, password: d.password })}>
                    {d.label}
                  </button>
                ))}
              </div>
            </div>
          )}
        </form>
      </div>
    </div>
  )
}
