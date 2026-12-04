import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import api, { errMsg } from '../api'
import EventCard from '../components/EventCard'
import Pagination from '../components/Pagination'
import Icon from '../components/Icon'
import Poster from '../components/Poster'
import { CardSkeleton } from '../components/Skeleton'
import { CATEGORIES, formatDay, formatMoney, toInputDate } from '../utils/format'

const WHEN = [
  { value: '', label: 'Any date' },
  { value: 'today', label: 'Today' },
  { value: 'week', label: 'Next 7 days' },
  { value: 'month', label: 'Next 30 days' },
]

const SORTS = [
  { value: 'soonest', label: 'Soonest first' },
  { value: 'price_low', label: 'Price: low to high' },
  { value: 'price_high', label: 'Price: high to low' },
  { value: 'newest', label: 'Recently added' },
]

const dateRange = (when) => {
  if (!when) return {}
  const from = new Date()
  const to = new Date()
  if (when === 'week') to.setDate(to.getDate() + 7)
  if (when === 'month') to.setDate(to.getDate() + 30)
  return { from: toInputDate(from), to: toInputDate(to) }
}

export default function Home() {
  // Filters URL ke query params mein rehte hain (refresh ya back karne par bhi bane rahte hain)
  const [params, setParams] = useSearchParams()
  const search = params.get('search') || ''
  const city = params.get('city') || ''
  const category = params.get('category') || ''
  const when = params.get('when') || ''
  const sort = params.get('sort') || 'soonest'
  const page = Number(params.get('page')) || 1

  const [searchText, setSearchText] = useState(search)
  const [cities, setCities] = useState([])
  const [data, setData] = useState({ events: [], total: 0, pages: 1 })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [spotlight, setSpotlight] = useState([])

  const update = (changes) => {
    const next = new URLSearchParams(params)
    Object.entries({ page: '', ...changes }).forEach(([k, v]) => {
      if (v) next.set(k, v)
      else next.delete(k)
    })
    setParams(next, { replace: true })
  }

  useEffect(() => {
    setSearchText(search)
  }, [search])

  useEffect(() => {
    api.get('/events/meta/filters').then(({ data: d }) => setCities(d.cities)).catch(() => {})
    api
      .get('/events', { params: { limit: 3 } })
      .then(({ data: d }) => setSpotlight(d.events))
      .catch(() => {})
  }, [])

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError('')
    api
      .get('/events', { params: { search, city, category, sort, page, limit: 9, ...dateRange(when) } })
      .then(({ data: d }) => {
        if (!cancelled) setData(d)
      })
      .catch((e) => {
        if (!cancelled) setError(errMsg(e))
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [search, city, category, when, sort, page])

  const hasFilters = Boolean(search || city || category || when)
  const heading = useMemo(() => {
    const where = city ? ` in ${city}` : ''
    if (loading) return 'Finding shows'
    return `${data.total} ${data.total === 1 ? 'show' : 'shows'}${where}`
  }, [data.total, city, loading])

  const submitSearch = (e) => {
    e.preventDefault()
    update({ search: searchText.trim() })
    document.getElementById('results')?.scrollIntoView({ behavior: 'smooth' })
  }

  return (
    <>
      <section className="hero">
        <div className="container hero-grid">
          <div className="hero-copy">
            <h1>Find a show, pick your seat, walk in.</h1>
            <p>Movies, concerts, comedy nights and match days. Choose the exact seats and watch them lock for you in real time.</p>

            <form className="hero-search" onSubmit={submitSearch}>
              <label className="hero-field">
                <Icon name="search" />
                <input
                  value={searchText}
                  onChange={(e) => setSearchText(e.target.value)}
                  placeholder="Search by show, artist or venue"
                  aria-label="Search events"
                />
              </label>
              <label className="hero-field hero-city">
                <Icon name="pin" />
                <select value={city} onChange={(e) => update({ city: e.target.value })} aria-label="City">
                  <option value="">All cities</option>
                  {cities.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </label>
              <button type="submit" className="btn btn-primary">
                Search
              </button>
            </form>
          </div>

          <div className="hero-stack" aria-label="Coming up soon">
            {spotlight.length === 0 && <div className="stack-ticket stack-empty" aria-hidden="true" />}
            {spotlight.map((e, i) => (
              <Link key={e._id} to={`/events/${e._id}`} className={`stack-ticket stack-${i}`}>
                <Poster event={e} />
                <div className="stack-info">
                  <strong>{e.title}</strong>
                  <span>
                    {formatDay(e.date)}, {e.city}
                  </span>
                  <span>{formatMoney(e.ticketPrice)}</span>
                </div>
              </Link>
            ))}
          </div>
        </div>
        <div className="marquee" aria-hidden="true" />
      </section>

      <section className="container browse" id="results">
        <div className="chips" role="group" aria-label="Category">
          <button type="button" className={`chip-btn ${category === '' ? 'is-active' : ''}`} onClick={() => update({ category: '' })}>
            All
          </button>
          {CATEGORIES.map((c) => (
            <button key={c} type="button" className={`chip-btn ${category === c ? 'is-active' : ''}`} onClick={() => update({ category: c })}>
              {c}
            </button>
          ))}
        </div>

        <div className="filter-row">
          <h2>{heading}</h2>
          <div className="filter-controls">
            <label>
              <span className="sr-only">When</span>
              <select value={when} onChange={(e) => update({ when: e.target.value })}>
                {WHEN.map((w) => (
                  <option key={w.value} value={w.value}>
                    {w.label}
                  </option>
                ))}
              </select>
            </label>
            <label>
              <span className="sr-only">Sort by</span>
              <select value={sort} onChange={(e) => update({ sort: e.target.value === 'soonest' ? '' : e.target.value })}>
                {SORTS.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </select>
            </label>
            {hasFilters && (
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setParams({}, { replace: true })}>
                Clear filters
              </button>
            )}
          </div>
        </div>

        {error && (
          <div className="alert alert-error" role="alert">
            {error}. Check that the server is running.
          </div>
        )}

        {loading && (
          <div className="grid">
            {Array.from({ length: 6 }).map((_, i) => (
              <CardSkeleton key={i} />
            ))}
          </div>
        )}

        {!loading && !error && data.events.length === 0 && (
          <div className="empty">
            <h3>Nothing matches these filters</h3>
            <p>Try another city or date, or clear the filters to see everything that is coming up.</p>
            {hasFilters && (
              <button type="button" className="btn btn-primary" onClick={() => setParams({}, { replace: true })}>
                Clear filters
              </button>
            )}
          </div>
        )}

        {!loading && data.events.length > 0 && (
          <div className="grid">
            {data.events.map((e) => (
              <EventCard key={e._id} event={e} />
            ))}
          </div>
        )}

        <Pagination
          page={data.page || page}
          pages={data.pages}
          onChange={(p) => {
            update({ page: p > 1 ? String(p) : '' })
            document.getElementById('results')?.scrollIntoView({ behavior: 'smooth' })
          }}
        />
      </section>
    </>
  )
}
