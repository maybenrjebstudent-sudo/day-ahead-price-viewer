import { describe, expect, it } from 'vitest'
import { clock, linePoints, scale } from './chart'

const at = (price: number) => ({ time: '', price })

describe('linePoints', () => {
  it('maps the lowest price to the bottom and the highest to the top', () => {
    expect(linePoints([at(10), at(30), at(20)], 100, 50)).toBe('0.0,50.0 50.0,0.0 100.0,25.0')
  })

  it('handles negative prices', () => {
    expect(linePoints([at(-20), at(0)], 10, 10)).toBe('0.0,10.0 10.0,0.0')
  })

  it('draws a flat line when all prices are equal', () => {
    expect(linePoints([at(5), at(5)], 10, 10)).toBe('0.0,10.0 10.0,10.0')
  })

  it('returns nothing for no data', () => {
    expect(linePoints([], 10, 10)).toBe('')
  })
})

describe('scale', () => {
  const points = [at(10), at(30), at(20)]

  it('finds the nearest point to a position and clamps to the ends', () => {
    const s = scale(points, 100, 50)
    expect([s.nearest(-10), s.nearest(24), s.nearest(26), s.nearest(500)]).toEqual([0, 0, 1, 2])
  })

  it('exposes the price range', () => {
    expect(scale(points, 100, 50)).toMatchObject({ min: 10, max: 30 })
  })
})

describe('clock', () => {
  it('shows Central European time', () => {
    expect(clock('2026-12-09T23:00:00+00:00')).toBe('00:00')
  })
})
