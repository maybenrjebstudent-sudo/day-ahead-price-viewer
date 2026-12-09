import { describe, expect, it } from 'vitest'
import { linePoints } from './chart'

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
