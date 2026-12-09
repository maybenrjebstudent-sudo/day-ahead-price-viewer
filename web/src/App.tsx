import { useEffect, useState } from 'react'
import { linePoints, type Point } from './chart'

type Issue = { time: string; kind: string; detail: string }
type Prices = {
  zone: string
  date: string
  unit: string
  points: Point[]
  issues: Issue[]
  stats: { count: number; min: number | null; max: number | null; mean: number | null }
}

const WIDTH = 720
const HEIGHT = 260
const today = new Date().toISOString().slice(0, 10)
const tomorrow = new Date(Date.now() + 86_400_000).toISOString().slice(0, 10)
const hour = (iso: string) => new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })

export default function App() {
  const [day, setDay] = useState(today)
  const [data, setData] = useState<Prices | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    fetch(`/api/prices?zone=DE-LU&day=${day}`, { signal: controller.signal })
      .then(async (res) => {
        if (!res.ok) throw new Error((await res.json()).detail ?? res.statusText)
        return res.json() as Promise<Prices>
      })
      .then(setData)
      .catch((e: Error) => e.name !== 'AbortError' && setError(e.message))
    return () => controller.abort()
  }, [day])

  return (
    <main>
      <h1>Day-ahead electricity prices, Germany</h1>
      <label>
        Day{' '}
        <input
          type="date"
          value={day}
          max={tomorrow}
          onChange={(e) => {
            setError(null)
            setDay(e.target.value)
          }}
        />
      </label>

      {error && <p role="alert">Could not load prices: {error}</p>}

      {data && !error && (
        <>
          <p>
            {data.stats.count} prices · min {data.stats.min} · mean {data.stats.mean} · max {data.stats.max} {data.unit}
          </p>
          {data.points.length > 0 ? (
            <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} role="img" aria-label={`Price curve for ${data.date}`}>
              <polyline points={linePoints(data.points, WIDTH, HEIGHT)} />
            </svg>
          ) : (
            <p>No prices published for this day yet.</p>
          )}

          <h2>Data quality: {data.issues.length} issue(s)</h2>
          {data.issues.length > 0 && (
            <table>
              <thead>
                <tr>
                  <th>Time</th>
                  <th>Kind</th>
                  <th>Detail</th>
                </tr>
              </thead>
              <tbody>
                {data.issues.map((issue) => (
                  <tr key={issue.time + issue.kind}>
                    <td>{hour(issue.time)}</td>
                    <td>{issue.kind}</td>
                    <td>{issue.detail}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </>
      )}
      <footer>
        Data: <a href="https://www.energy-charts.info">Energy-Charts</a> (Bundesnetzagentur | SMARD.de, CC BY 4.0)
      </footer>
    </main>
  )
}
