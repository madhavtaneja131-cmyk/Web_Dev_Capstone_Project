export default function Pagination({ page, pages, onChange }) {
  if (pages <= 1) return null

  const items = []
  const start = Math.max(1, Math.min(page - 2, pages - 4))
  const end = Math.min(pages, start + 4)
  for (let p = start; p <= end; p += 1) items.push(p)

  return (
    <nav className="pagination" aria-label="Pages">
      <button type="button" className="btn btn-ghost btn-sm" disabled={page === 1} onClick={() => onChange(page - 1)}>
        Previous
      </button>
      {items.map((p) => (
        <button
          key={p}
          type="button"
          className={`page-num ${p === page ? 'is-active' : ''}`}
          aria-current={p === page ? 'page' : undefined}
          onClick={() => onChange(p)}
        >
          {p}
        </button>
      ))}
      <button type="button" className="btn btn-ghost btn-sm" disabled={page === pages} onClick={() => onChange(page + 1)}>
        Next
      </button>
    </nav>
  )
}
