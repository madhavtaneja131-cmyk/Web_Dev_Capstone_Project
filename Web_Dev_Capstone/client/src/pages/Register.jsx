import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import api, { API_URL, errMsg } from '../api'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import Icon from '../components/Icon'

const validate = (f) => {
  const errors = {}
  if (f.name.trim().length < 2) errors.name = 'Enter your full name'
  if (!/^\S+@\S+\.\S+$/.test(f.email.trim())) errors.email = 'Enter a valid email address'
  if (f.password.length < 6) errors.password = 'Use at least 6 characters'
  if (f.confirm !== f.password) errors.confirm = 'Passwords do not match'
  return errors
}

export default function Register() {
  const { register, user } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()

  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '', role: 'user' })
  const [errors, setErrors] = useState({})
  const [serverError, setServerError] = useState('')
  const [busy, setBusy] = useState(false)
  const [github, setGithub] = useState(false)

  useEffect(() => {
    if (user) navigate('/', { replace: true })
  }, [user, navigate])

  useEffect(() => {
    api.get('/auth/providers').then(({ data }) => setGithub(data.github)).catch(() => {})
  }, [])

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value })

  const submit = async (e) => {
    e.preventDefault()
    setServerError('')
    const found = validate(form)
    setErrors(found)
    if (Object.keys(found).length) return

    setBusy(true)
    try {
      const u = await register({ name: form.name.trim(), email: form.email.trim(), password: form.password, role: form.role })
      toast.success(`Account created. Welcome, ${u.name.split(' ')[0]}`)
      navigate(u.role === 'organizer' ? '/organizer' : '/', { replace: true })
    } catch (err) {
      setServerError(errMsg(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="auth">
      <aside className="auth-side">
        <div className="auth-ticket" aria-hidden="true">
          <span>Admit one</span>
          <strong>Row B</strong>
        </div>
        <h2>Book in under a minute.</h2>
        <p>Attendees pick seats and get tickets by email. Organizers publish shows and watch sales come in.</p>
      </aside>

      <div className="auth-form-wrap">
        <form className="auth-form" onSubmit={submit} noValidate>
          <h1>Create your account</h1>
          <p className="muted">
            Already registered? <Link to="/login">Log in</Link>
          </p>

          {serverError && (
            <div className="alert alert-error" role="alert">
              {serverError}
            </div>
          )}

          <fieldset className="segmented">
            <legend className="sr-only">I want to</legend>
            <label className={form.role === 'user' ? 'is-active' : ''}>
              <input type="radio" name="role" value="user" checked={form.role === 'user'} onChange={set('role')} />
              Book tickets
            </label>
            <label className={form.role === 'organizer' ? 'is-active' : ''}>
              <input type="radio" name="role" value="organizer" checked={form.role === 'organizer'} onChange={set('role')} />
              Host events
            </label>
          </fieldset>

          <label className="field">
            <span>Full name</span>
            <input autoComplete="name" value={form.name} onChange={set('name')} aria-invalid={Boolean(errors.name)} />
            {errors.name && <em className="field-error">{errors.name}</em>}
          </label>
          <label className="field">
            <span>Email</span>
            <input type="email" autoComplete="email" value={form.email} onChange={set('email')} aria-invalid={Boolean(errors.email)} />
            {errors.email && <em className="field-error">{errors.email}</em>}
          </label>
          <div className="field-pair">
            <label className="field">
              <span>Password</span>
              <input type="password" autoComplete="new-password" value={form.password} onChange={set('password')} aria-invalid={Boolean(errors.password)} />
              {errors.password && <em className="field-error">{errors.password}</em>}
            </label>
            <label className="field">
              <span>Confirm password</span>
              <input type="password" autoComplete="new-password" value={form.confirm} onChange={set('confirm')} aria-invalid={Boolean(errors.confirm)} />
              {errors.confirm && <em className="field-error">{errors.confirm}</em>}
            </label>
          </div>

          <button type="submit" className="btn btn-primary btn-lg block" disabled={busy}>
            {busy ? 'Creating account' : 'Create account'}
          </button>

          {github && (
            <>
              <div className="divider">
                <span>or</span>
              </div>
              <a className="btn btn-dark btn-lg block" href={`${API_URL}/api/auth/github`}>
                <Icon name="github" /> Sign up with GitHub
              </a>
            </>
          )}
        </form>
      </div>
    </div>
  )
}
