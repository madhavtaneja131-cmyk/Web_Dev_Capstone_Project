import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import api, { clearAuth, getAuth, setAuth } from '../api'
import { resetSocket } from '../socket'

const AuthContext = createContext(null)

const pickUser = (d) => ({ _id: d._id, name: d.name, email: d.email, role: d.role, avatar: d.avatar || '' })

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => getAuth()?.user || null)
  const [ready, setReady] = useState(!getAuth()?.token)

  const saveSession = useCallback((data) => {
    const u = pickUser(data)
    setAuth({ user: u, token: data.token, refreshToken: data.refreshToken })
    setUser(u)
    resetSocket()
    return u
  }, [])

  const logout = useCallback(async () => {
    const stored = getAuth()
    try {
      if (stored?.token) await api.post('/auth/logout', { refreshToken: stored.refreshToken })
    } catch {
      // logout API fail ho to bhi local session hata do
    }
    clearAuth()
    setUser(null)
    resetSocket()
  }, [])

  // App khulte hi saved token verify karo
  useEffect(() => {
    if (!getAuth()?.token) return
    api
      .get('/auth/me')
      .then(({ data }) => {
        const stored = getAuth()
        const u = pickUser(data)
        setAuth({ ...stored, user: u })
        setUser(u)
      })
      .catch(() => {
        clearAuth()
        setUser(null)
      })
      .finally(() => setReady(true))
  }, [])

  // api.js refresh fail hone par yeh event bhejta hai
  useEffect(() => {
    const onLogout = () => {
      setUser(null)
      resetSocket()
    }
    window.addEventListener('auth:logout', onLogout)
    return () => window.removeEventListener('auth:logout', onLogout)
  }, [])

  const login = useCallback(
    async (email, password) => {
      const { data } = await api.post('/auth/login', { email, password })
      return saveSession(data)
    },
    [saveSession]
  )

  const register = useCallback(
    async (payload) => {
      const { data } = await api.post('/auth/register', payload)
      return saveSession(data)
    },
    [saveSession]
  )

  // GitHub OAuth ke baad tokens URL se aate hain
  const loginWithTokens = useCallback(
    async (token, refreshToken) => {
      setAuth({ user: null, token, refreshToken })
      const { data } = await api.get('/auth/me')
      return saveSession({ ...data, token, refreshToken })
    },
    [saveSession]
  )

  const value = useMemo(
    () => ({ user, ready, login, register, logout, loginWithTokens }),
    [user, ready, login, register, logout, loginWithTokens]
  )
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export const useAuth = () => useContext(AuthContext)
