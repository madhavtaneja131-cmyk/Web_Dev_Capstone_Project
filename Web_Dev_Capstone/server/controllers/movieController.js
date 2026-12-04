const MovieWatchlist = require('../models/MovieWatchlist');
const MovieReview = require('../models/MovieReview');

const TMDB_BASE = 'https://api.themoviedb.org/3';
const image = (path, size = 'w500') => path ? `https://image.tmdb.org/t/p/${size}${path}` : '';

async function tmdb(path, params = {}) {
  const key = process.env.TMDB_API_KEY;
  if (!key) {
    const error = new Error('TMDB_API_KEY is missing. Add it to server/.env to enable live movie data.');
    error.status = 503;
    throw error;
  }
  const url = new URL(`${TMDB_BASE}${path}`);
  url.searchParams.set('api_key', key);
  url.searchParams.set('language', 'en-US');
  Object.entries(params).forEach(([k, v]) => url.searchParams.set(k, v));
  const response = await fetch(url, { signal: AbortSignal.timeout(12000) });
  const data = await response.json();
  if (!response.ok) {
    const error = new Error(data.status_message || 'TMDB request failed');
    error.status = response.status;
    throw error;
  }
  return data;
}

exports.getMovies = async (req, res, next) => {
  try {
    const type = ['popular', 'now_playing', 'upcoming', 'top_rated'].includes(req.query.type) ? req.query.type : 'now_playing';
    const data = await tmdb(`/movie/${type}`, { page: req.query.page || 1 });
    res.json({ ...data, results: (data.results || []).map((m) => ({ ...m, poster_url: image(m.poster_path), backdrop_url: image(m.backdrop_path, 'w1280') })) });
  } catch (error) { next(error); }
};

exports.searchMovies = async (req, res, next) => {
  try {
    const query = String(req.query.q || '').trim();
    if (!query) return res.json({ results: [] });
    const data = await tmdb('/search/movie', { query, page: req.query.page || 1, include_adult: false });
    res.json({ ...data, results: (data.results || []).map((m) => ({ ...m, poster_url: image(m.poster_path), backdrop_url: image(m.backdrop_path, 'w1280') })) });
  } catch (error) { next(error); }
};

exports.getMovieDetails = async (req, res, next) => {
  try {
    const movie = await tmdb(`/movie/${req.params.id}`, { append_to_response: 'videos,credits,similar' });
    const trailer = (movie.videos?.results || []).find((v) => v.site === 'YouTube' && v.type === 'Trailer' && v.official) || (movie.videos?.results || []).find((v) => v.site === 'YouTube' && v.type === 'Trailer');
    res.json({ ...movie, poster_url: image(movie.poster_path), backdrop_url: image(movie.backdrop_path, 'w1280'), trailer, cast: (movie.credits?.cast || []).slice(0, 12), similar: (movie.similar?.results || []).slice(0, 12).map((m) => ({ ...m, poster_url: image(m.poster_path) })) });
  } catch (error) { next(error); }
};

exports.getWatchlist = async (req, res, next) => {
  try { res.json(await MovieWatchlist.find({ user: req.user._id }).sort({ createdAt: -1 })); }
  catch (error) { next(error); }
};
exports.addWatchlist = async (req, res, next) => {
  try {
    const { movieId, title, posterPath = '', releaseDate = '' } = req.body;
    if (!Number.isInteger(Number(movieId)) || !title) return res.status(400).json({ message: 'movieId and title are required' });
    const item = await MovieWatchlist.findOneAndUpdate(
      { user: req.user._id, movieId: Number(movieId) },
      { $set: { title, posterPath, releaseDate } }, { new: true, upsert: true, runValidators: true }
    );
    res.status(201).json(item);
  } catch (error) { next(error); }
};
exports.removeWatchlist = async (req, res, next) => {
  try { await MovieWatchlist.findOneAndDelete({ user: req.user._id, movieId: Number(req.params.movieId) }); res.json({ message: 'Removed from watchlist' }); }
  catch (error) { next(error); }
};
exports.getReviews = async (req, res, next) => {
  try {
    const reviews = await MovieReview.find({ movieId: Number(req.params.movieId) }).sort({ createdAt: -1 }).limit(100);
    const average = reviews.length ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length : null;
    res.json({ reviews, average, count: reviews.length });
  } catch (error) { next(error); }
};
exports.createReview = async (req, res, next) => {
  try {
    const rating = Number(req.body.rating);
    const comment = String(req.body.comment || '').trim();
    if (!Number.isInteger(rating) || rating < 1 || rating > 10 || comment.length < 3 || comment.length > 1000) return res.status(400).json({ message: 'Rating must be 1–10 and review must be 3–1000 characters' });
    const review = await MovieReview.findOneAndUpdate(
      { user: req.user._id, movieId: Number(req.params.movieId) },
      { $set: { rating, comment, userName: req.user.name } }, { new: true, upsert: true, runValidators: true }
    );
    res.status(201).json(review);
  } catch (error) { next(error); }
};
