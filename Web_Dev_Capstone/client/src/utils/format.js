export const BRAND = 'BookMyShow'

export const CATEGORIES = ['Movie', 'Concert', 'Sports', 'Comedy', 'Theater', 'Other']

export const formatMoney = (n) =>
  Number(n) === 0 ? 'Free' : `₹${Number(n || 0).toLocaleString('en-IN')}`

export const formatMoneyPlain = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`

const toDate = (d) => (d instanceof Date ? d : new Date(d))

export const formatDay = (d) =>
  toDate(d).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })

export const formatDayLong = (d) =>
  toDate(d).toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })

export const formatShort = (d) =>
  toDate(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })

export const formatDateTime = (d) =>
  toDate(d).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })

export const formatClock = (hhmm) => {
  if (!hhmm) return ''
  const [h, m] = hhmm.split(':').map(Number)
  const suffix = h >= 12 ? 'pm' : 'am'
  const hour = h % 12 === 0 ? 12 : h % 12
  return `${hour}:${String(m).padStart(2, '0')} ${suffix}`
}

export const formatDuration = (mins) => {
  if (!mins) return ''
  const h = Math.floor(mins / 60)
  const m = mins % 60
  return h ? `${h}h${m ? ` ${m}m` : ''}` : `${m}m`
}

export const startOfToday = () => {
  const d = new Date()
  d.setHours(0, 0, 0, 0)
  return d
}

export const isPast = (d) => toDate(d) < startOfToday()

// Input type="date" ke liye YYYY-MM-DD (local time)
export const toInputDate = (d) => {
  const x = toDate(d)
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`
}

export const daysFromToday = (d) => {
  const diff = Math.round((toDate(d).setHours(0, 0, 0, 0) - startOfToday().getTime()) / 86400000)
  if (diff === 0) return 'Today'
  if (diff === 1) return 'Tomorrow'
  return null
}

// Title se ek fixed rang (hue) nikalte hain, taaki har event ka poster alag dikhe
export const hueFor = (text = '') => {
  let h = 0
  for (let i = 0; i < text.length; i += 1) h = (h * 31 + text.charCodeAt(i)) % 360
  return h
}

export const initials = (name = '') =>
  name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join('')

export const seatsLeftLabel = (event) => {
  const left = event.availableSeats ?? event.totalSeats
  if (left <= 0) return 'Sold out'
  if (left <= Math.max(5, Math.ceil(event.totalSeats * 0.15))) return `Only ${left} left`
  return `${left} seats left`
}

export const downloadCsv = (filename, rows) => {
  const escape = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`
  const csv = rows.map((r) => r.map(escape).join(',')).join('\n')
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}
