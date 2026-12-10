import { useEffect, useState } from 'react'
import { clock, type Point } from './chart'
import { PriceChart } from './PriceChart'

type Issue = { time: string; kind: string; detail: string }
type Prices = {
  zone: string
  date: string
  unit: string
  points: Point[]
  issues: Issue[]
  stats: { count: number; min: number | null; max: number | null; mean: number | null }
}

const today = new Date().toISOString().slice(0, 10)
const tomorrow = new Date(Date.now() + 86_400_000).toISOString().slice(0, 10)
const ZONES: Record<string, string> = { 'DE-LU': 'Germany', FR: 'France', NL: 'Netherlands', BE: 'Belgium', AT: 'Austria' }

export default function App() {
  const [day, setDay] = useState(today)
  const [zone, setZone] = useState('DE-LU')
  const [data, setData] = useState<Prices | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    fetch(`/api/prices?zone=${zone}&day=${day}`, { signal: controller.signal })
      .then(async (res) => {
        if (!res.ok) throw new Error((await res.json()).detail ?? res.statusText)
        return res.json() as Promise<Prices>
      })
      .then(setData)
      .catch((e: Error) => e.name !== 'AbortError' && setError(e.message))
    return () => controller.abort()
  }, [day, zone])

  return (
    <main>
      <h1>Day-ahead electricity prices, {ZONES[zone]}</h1>
      <label>
        Zone{' '}
        <select
          value={zone}
          onChange={(e) => {
            setError(null)
            setZone(e.target.value)
          }}
        >
          {Object.entries(ZONES).map(([code, name]) => (
            <option key={code} value={code}>
              {name}
            </option>
          ))}
        </select>
      </label>{' '}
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
            <PriceChart points={data.points} unit={data.unit} label={`Price curve for ${ZONES[zone]} on ${data.date}`} />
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
                    <td>{clock(issue.time)}</td>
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
