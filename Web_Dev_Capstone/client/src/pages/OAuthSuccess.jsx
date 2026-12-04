import { useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import Spinner from '../components/Spinner'

// GitHub login ke baad server yahan bhejta hai: /oauth/success#token=...&refreshToken=...
export default function OAuthSuccess() {
  const { loginWithTokens } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()
  const ran = useRef(false)

  useEffect(() => {
    if (ran.current) return
    ran.current = true

    const hash = new URLSearchParams(window.location.hash.replace(/^#/, ''))
    // Tokens ko address bar / history se turant hata do
    window.history.replaceState(null, '', window.location.pathname)

    const error = hash.get('error')
    const token = hash.get('token')
    const refreshToken = hash.get('refreshToken')

    if (error || !token || !refreshToken) {
      toast.error(error || 'GitHub login failed')
      navigate('/login', { replace: true })
      return
    }

    loginWithTokens(token, refreshToken)
      .then((u) => {
        toast.success(`Signed in with GitHub as ${u.name}`)
        navigate('/', { replace: true })
      })
      .catch(() => {
        toast.error('Could not finish GitHub login')
        navigate('/login', { replace: true })
      })
  }, [loginWithTokens, navigate, toast])

  return <Spinner label="Finishing sign in" />
}
