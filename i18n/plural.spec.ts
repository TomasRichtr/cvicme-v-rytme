import { describe, expect, it } from 'vitest'
import { czechPluralRule } from './plural'

describe('czechPluralRule', () => {
  it('picks one, few, many and other the way Czech grammar does', () => {
    expect([1, 2, 4, 1.5, 0, 5, 12].map(count => czechPluralRule(count, 4))).toEqual([0, 1, 1, 2, 3, 3, 3])
  })

  it('never points past the number of message forms', () => {
    expect([0, 1, 2, 5].map(count => czechPluralRule(count, 2))).toEqual([1, 0, 1, 1])
    expect(czechPluralRule(3, 1)).toBe(0)
  })
})
