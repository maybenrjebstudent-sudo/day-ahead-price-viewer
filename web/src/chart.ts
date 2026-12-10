export type Point = { time: string; price: number }

/** Maps point index and price into a width x height box (y grows downward). */
export function scale(points: Point[], width: number, height: number) {
  const prices = points.map((p) => p.price)
  const min = Math.min(...prices)
  const max = Math.max(...prices)
  const span = max - min || 1
  const step = points.length > 1 ? width / (points.length - 1) : 0
  return {
    min,
    max,
    x: (i: number) => i * step,
    y: (price: number) => height - ((price - min) / span) * height,
    /** Index of the point closest to horizontal position px. */
    nearest: (px: number) => (step ? Math.min(points.length - 1, Math.max(0, Math.round(px / step))) : 0),
  }
}

/** SVG polyline points for the price curve. */
export function linePoints(points: Point[], width: number, height: number): string {
  if (points.length === 0) return ''
  const { x, y } = scale(points, width, height)
  return points.map((p, i) => `${x(i).toFixed(1)},${y(p.price).toFixed(1)}`).join(' ')
}

/** Clock time in the zones' local time (all supported zones use Central European Time). */
export const clock = (iso: string) =>
  new Date(iso).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Berlin' })
