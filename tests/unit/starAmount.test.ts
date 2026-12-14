import { describe, expect, it } from 'vitest'
import { parseStarAmount } from '../../src/shared/starAmount'

describe('typed star amounts', () => {
  it('accepts whole-number reward costs and starting balances', () => {
    expect(parseStarAmount('123', 0, 1_000_000)).toBe(123)
    expect(parseStarAmount('178', 0, 1_000_000)).toBe(178)
    expect(parseStarAmount('9999', 1, 9999)).toBe(9999)
    expect(parseStarAmount('0', 0, 99)).toBe(0)
  })

  it('rejects unfinished, fractional, negative, nonnumeric, and out-of-range values', () => {
    for (const value of ['', ' ', '1.5', '-1', '1e3', 'NaN', 'Infinity', '10000', '0']) {
      expect(parseStarAmount(value, 1, 9999)).toBeNull()
    }
  })
})
