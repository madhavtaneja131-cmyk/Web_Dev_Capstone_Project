import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import api, { errMsg } from '../api'
import { movies as demoMovies } from '../data/movies'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'

const image = (m) => m.poster_url || m.poster || (m.poster_path ? `https://image.tmdb.org/t/p/w500${m.poster_path}` : '')
const title = (m) => m.title || m.name
export default function Movies() {
  const [items, setItems] = useState([]), [search, setSearch] = useState(''), [type, setType] = useState('now_playing')
  const [loading, setLoading] = useState(true), [notice, setNotice] = useState('')
  const { user } = useAuth(); const toast = useToast()
  useEffect(() => { let active = true; setLoading(true); setNotice('')
    api.get('/movies', { params: { type } }).then(({ data }) => { if (active) setItems(data.results || []) })
      .catch((e) => { if (active) { setItems(demoMovies); setNotice(`${errMsg(e)} Showing sample movies until TMDB is configured.`) } })
      .finally(() => active && setLoading(false))
    return () => { active = false }
  }, [type])
  const filtered = useMemo(() => items.filter(m => title(m)?.toLowerCase().includes(search.toLowerCase())), [items, search])
  const add = async (m) => { try { await api.post('/movies/watchlist', { movieId: m.id, title: title(m), posterPath: m.poster_path || '', releaseDate: m.release_date || '' }); toast.success('Added to your watchlist') } catch (e) { toast.error(e.response?.status === 401 ? 'Please log in to save movies' : errMsg(e)) } }
  return <div className="movies-page"><section className="movies-hero"><div className="container"><span className="movies-eyebrow">YOUR CINEMA EXPERIENCE</span><h1>Discover Your Next Favourite Movie.</h1><p>Explore popular films, discover stories and find your next watch.</p><input className="movie-search" type="search" placeholder="Search movies..." value={search} onChange={e=>setSearch(e.target.value)} /></div></section>
    <section className="container movies-content"><div className="movie-heading"><div><span className="movies-eyebrow">EXPLORE CINEMA</span><h2>Movies Collection</h2></div><select value={type} onChange={e=>setType(e.target.value)}><option value="now_playing">Now Playing</option><option value="popular">Popular</option><option value="top_rated">Top Rated</option><option value="upcoming">Coming Soon</option></select></div>
    {notice && <p className="movie-notice">{notice}</p>}{loading ? <p>Loading movies...</p> : <div className="movie-grid">{filtered.map(m=><article className="movie-card" key={m.id}><div className="movie-poster">{image(m) ? <img src={image(m)} alt={title(m)} loading="lazy"/> : <div className="poster-fallback">No poster</div>}<span className="movie-rating">★ {Number(m.vote_average ?? m.rating ?? 0).toFixed(1)}</span></div><div className="movie-info"><h3>{title(m)}</h3><p>{(m.release_date || '').slice(0,4) || m.year || 'Release date TBA'}</p><div className="movie-actions"><Link className="btn btn-primary block" to={`/movies/${m.id}`} state={{ movie: m }}>View Details</Link>{user && <button className="btn btn-ghost btn-sm" onClick={()=>add(m)} aria-label={`Add ${title(m)} to watchlist`}>＋ Watchlist</button>}</div></div></article>)}</div>}{!loading && filtered.length===0 && <div className="empty-state"><h3>No movies found</h3><p>Try a different search.</p></div>}</section></div>
}
