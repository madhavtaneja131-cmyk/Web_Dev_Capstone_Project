import axios from 'axios'

export const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:5000').replace(/\/$/, '')

const STORAGE_KEY = 'bms_auth'

// Login ki info (user + tokens) localStorage mein rakhte hain
export const getAuth = () => {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || null
  } catch {
    return null
  }
}
export const setAuth = (data) => localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
export const clearAuth = () => localStorage.removeItem(STORAGE_KEY)

export const errMsg = (error) =>
  error?.response?.data?.message || error?.message || 'Something went wrong'

const api = axios.create({ baseURL: `${API_URL}/api` })

api.interceptors.request.use((config) => {
  const auth = getAuth()
  if (auth?.token) config.headers.Authorization = `Bearer ${auth.token}`
  return config
})

// Access token expire ho jaye (401) to refresh token se naya lo aur request dobara bhejo.
// Ek saath kai requests fail hon to refresh sirf ek baar chalta hai.
let refreshing = null

const refreshSession = () => {
  if (!refreshing) {
    const auth = getAuth()
    refreshing = axios
      .post(`${API_URL}/api/auth/refresh`, { refreshToken: auth?.refreshToken })
      .then(({ data }) => {
        setAuth({
          user: { _id: data._id, name: data.name, email: data.email, role: data.role, avatar: data.avatar },
          token: data.token,
          refreshToken: data.refreshToken,
        })
        return data.token
      })
      .finally(() => {
        refreshing = null
      })
  }
  return refreshing
}

api.interceptors.response.use(
  (res) => res,
  async (error) => {
    const original = error.config
    const status = error.response?.status
    const isAuthCall = original?.url?.startsWith('/auth/login') || original?.url?.startsWith('/auth/register') || original?.url?.startsWith('/auth/refresh')

    if (status === 401 && original && !original._retry && !isAuthCall && getAuth()?.refreshToken) {
      original._retry = true
      try {
        const token = await refreshSession()
        original.headers.Authorization = `Bearer ${token}`
        return api(original)
      } catch (refreshError) {
        clearAuth()
        window.dispatchEvent(new Event('auth:logout'))
      }
    }
    return Promise.reject(error)
  }
)

export default api
