import { useEffect, useState } from 'react'
import { useLocation, useParams, Link } from 'react-router-dom'
import api, { errMsg } from '../api'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
const img = (m) => m?.poster_url || (m?.poster_path ? `https://image.tmdb.org/t/p/w500${m.poster_path}` : m?.poster || '')
export default function MovieDetails() {
  const { id } = useParams(), location = useLocation(), { user } = useAuth(), toast = useToast()
  const [movie,setMovie]=useState(location.state?.movie || null), [reviews,setReviews]=useState([]), [rating,setRating]=useState(8), [comment,setComment]=useState(''), [error,setError]=useState(''), [loading,setLoading]=useState(true)
  useEffect(()=>{let active=true; setLoading(true); api.get(`/movies/${id}`).then(({data})=>active&&setMovie(data)).catch(e=>{if(active)setError(errMsg(e))}).finally(()=>active&&setLoading(false)); return()=>{active=false}},[id])
  const loadReviews=()=>api.get(`/movies/${id}/reviews`).then(({data})=>setReviews(data.reviews||[])).catch(()=>{})
  useEffect(()=>{loadReviews()},[id])
  const addWatchlist=async()=>{try{await api.post('/movies/watchlist',{movieId:movie.id,title:movie.title,posterPath:movie.poster_path||'',releaseDate:movie.release_date||''});toast.success('Added to watchlist')}catch(e){toast.error(e.response?.status===401?'Please log in first':errMsg(e))}}
  const submitReview=async(e)=>{e.preventDefault();try{await api.post(`/movies/${id}/reviews`,{rating:Number(rating),comment});toast.success('Review saved');setComment('');loadReviews()}catch(e){toast.error(e.response?.status===401?'Please log in to review':errMsg(e))}}
  if(loading && !movie)return <div className="container movie-details"><p>Loading movie details...</p></div>
  if(!movie)return <div className="container movie-details"><h2>Movie details unavailable</h2><p>{error}</p><Link to="/movies">Back to Movies</Link></div>
  const trailer=movie.trailer?.key || movie.trailer?.id || movie.trailer || ''
  return <div className="container movie-details"><Link to="/movies" className="btn">← Back to Movies</Link><div className="movie-details-info">{img(movie)&&<img src={img(movie)} alt={movie.title} className="details-poster"/>}<div><h1>{movie.title}</h1><p>{(movie.release_date||'').slice(0,4)} · {(movie.genres||[]).map(g=>g.name).join(', ')}</p><p>Rating: ⭐ {Number(movie.vote_average??movie.rating??0).toFixed(1)}</p><p>{movie.overview || 'No synopsis available.'}</p>{user&&<button className="btn btn-primary" onClick={addWatchlist}>＋ Add to Watchlist</button>}</div></div>
  <h2>Watch Trailer</h2>{trailer?<div className="trailer-container"><iframe src={`https://www.youtube-nocookie.com/embed/${trailer}`} title={`${movie.title} trailer`} allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowFullScreen/></div>:<p>No YouTube trailer found for this movie.</p>}
  {movie.cast?.length>0&&<><h2>Cast</h2><div className="movie-cast-grid">{movie.cast.slice(0,8).map(person=><div key={person.cast_id||person.id}><strong>{person.name}</strong><small>{person.character}</small></div>)}</div></>}
  {movie.similar?.length>0&&<><h2>Similar Movies</h2><div className="movie-similar-grid">{movie.similar.slice(0,6).map(m=><Link key={m.id} to={`/movies/${m.id}`}><img src={img(m)} alt=""/><span>{m.title}</span></Link>)}</div></>}
  <section className="movie-reviews"><h2>Reviews & Ratings</h2>{user?<form onSubmit={submitReview} className="movie-review-form"><label>Rating (1–10)<select value={rating} onChange={e=>setRating(e.target.value)}>{Array.from({length:10},(_,i)=><option key={i+1} value={i+1}>{i+1}</option>)}</select></label><textarea value={comment} onChange={e=>setComment(e.target.value)} minLength="3" maxLength="1000" required placeholder="Write your review..."/><button className="btn btn-primary">Submit review</button></form>:<p><Link to="/login">Log in</Link> to write a review.</p>}{reviews.map(r=><article className="movie-review" key={r._id}><strong>{r.userName} · ⭐ {r.rating}/10</strong><p>{r.comment}</p></article>)}</section></div>
}
