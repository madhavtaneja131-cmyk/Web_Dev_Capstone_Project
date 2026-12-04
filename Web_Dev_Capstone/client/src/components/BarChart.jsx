import { formatMoneyPlain, formatShort } from '../utils/format'

// Daily revenue ka simple SVG bar chart (koi chart library nahi)
export default function BarChart({ data }) {
  const W = 640
  const H = 220
  const pad = { top: 16, right: 8, bottom: 28, left: 8 }
  const max = Math.max(...data.map((d) => d.revenue), 1)
  const innerW = W - pad.left - pad.right
  const innerH = H - pad.top - pad.bottom
  const slot = innerW / data.length
  const barW = Math.min(slot * 0.62, 30)
  const total = data.reduce((s, d) => s + d.revenue, 0)

  return (
    <figure className="chart">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label={`Revenue for the last ${data.length} days, total ${formatMoneyPlain(total)}`}
      >
        <line x1={pad.left} x2={W - pad.right} y1={H - pad.bottom} y2={H - pad.bottom} className="chart-axis" />
        {data.map((d, i) => {
          const h = (d.revenue / max) * innerH
          const x = pad.left + i * slot + (slot - barW) / 2
          const y = H - pad.bottom - h
          return (
            <g key={d.date}>
              <rect x={x} y={d.revenue ? y : H - pad.bottom - 2} width={barW} height={d.revenue ? h : 2} rx="3" className={d.revenue ? 'chart-bar' : 'chart-bar-empty'}>
                <title>{`${formatShort(d.date)}: ${formatMoneyPlain(d.revenue)} (${d.tickets} tickets)`}</title>
              </rect>
              {i % 2 === 0 && (
                <text x={x + barW / 2} y={H - 8} textAnchor="middle" className="chart-label">
                  {formatShort(d.date)}
                </text>
              )}
            </g>
          )
        })}
      </svg>
    </figure>
  )
}
