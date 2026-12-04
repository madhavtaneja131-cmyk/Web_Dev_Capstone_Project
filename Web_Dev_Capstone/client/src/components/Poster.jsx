import { useState } from 'react'
import { hueFor } from '../utils/format'

// posterUrl ho to image dikhao, warna title se banaya hua typographic poster
export default function Poster({ event, className = '' }) {
  const [broken, setBroken] = useState(false)

  if (event.posterUrl && !broken) {
    return (
      <div className={`poster ${className}`}>
        <img src={event.posterUrl} alt="" loading="lazy" onError={() => setBroken(true)} />
      </div>
    )
  }

  const len = event.title.length
  const size = len > 38 ? 'sm' : len > 22 ? 'md' : 'lg'
  return (
    <div className={`poster poster-gen ${className}`} style={{ '--h': hueFor(event.title) }}>
      <span className="poster-cat">{event.category}</span>
      <span className={`poster-title poster-title-${size}`}>{event.title}</span>
    </div>
  )
}
