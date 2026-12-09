export type Point = { time: string; price: number }

/** SVG polyline points for prices scaled into a width x height box (y grows downward). */
export function linePoints(points: Point[], width: number, height: number): string {
  if (points.length === 0) return ''
  const prices = points.map((p) => p.price)
  const min = Math.min(...prices)
  const span = Math.max(...prices) - min || 1
  const step = points.length > 1 ? width / (points.length - 1) : 0
  return points
    .map((p, i) => `${(i * step).toFixed(1)},${(height - ((p.price - min) / span) * height).toFixed(1)}`)
    .join(' ')
}
