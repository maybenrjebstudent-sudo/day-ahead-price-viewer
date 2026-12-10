import { useState } from 'react'
import { clock, linePoints, scale, type Point } from './chart'

const WIDTH = 720
const HEIGHT = 260
const PAD = { left: 56, right: 12, top: 28, bottom: 28 }
const PLOT_W = WIDTH - PAD.left - PAD.right
const PLOT_H = HEIGHT - PAD.top - PAD.bottom

export function PriceChart({ points, unit, label }: { points: Point[]; unit: string; label: string }) {
  const [hover, setHover] = useState<number | null>(null)
  const s = scale(points, PLOT_W, PLOT_H)
  const yTicks = [s.min, (s.min + s.max) / 2, s.max]
  const xTicks = points.flatMap((p, i) => (/^(00|03|06|09|12|15|18|21):00$/.test(clock(p.time)) ? [i] : []))
  const hovered = hover === null ? null : points[hover]

  const onMove = (e: React.MouseEvent<SVGSVGElement>) => {
    const box = e.currentTarget.getBoundingClientRect()
    setHover(s.nearest(((e.clientX - box.left) / box.width) * WIDTH - PAD.left))
  }

  return (
    <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} role="img" aria-label={label} onMouseMove={onMove} onMouseLeave={() => setHover(null)}>
      <g transform={`translate(${PAD.left},${PAD.top})`}>
        {yTicks.map((v) => (
          <g key={v} className="tick">
            <line x1={0} x2={PLOT_W} y1={s.y(v)} y2={s.y(v)} />
            <text x={-8} y={s.y(v)} dy="0.32em" textAnchor="end">
              {v.toFixed(0)}
            </text>
          </g>
        ))}
        {xTicks.map((i) => (
          <text key={i} className="tick" x={s.x(i)} y={PLOT_H + 18} textAnchor="middle">
            {clock(points[i].time)}
          </text>
        ))}
        <text className="tick" x={-8} y={-14} textAnchor="end">
          {unit}
        </text>
        <polyline points={linePoints(points, PLOT_W, PLOT_H)} />
        {hovered && hover !== null && (
          <g className="hover">
            <line x1={s.x(hover)} x2={s.x(hover)} y1={0} y2={PLOT_H} />
            <circle cx={s.x(hover)} cy={s.y(hovered.price)} r={4} />
            <text x={s.x(hover)} y={-14} textAnchor={hover > points.length / 2 ? 'end' : 'start'}>
              {clock(hovered.time)} · {hovered.price} {unit}
            </text>
          </g>
        )}
      </g>
    </svg>
  )
}
