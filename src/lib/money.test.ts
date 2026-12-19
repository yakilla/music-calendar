import { describe, expect, it } from 'vitest'
import { centsToEuros, parseEuros } from './money'

describe('цена', () => {
  it.each([
    ['25', 2500],
    [' 30 ', 3000],
    ['0', 0],
  ])('«%s» превращается в центы', (text, cents) => {
    expect(parseEuros(text)).toBe(cents)
  })

  it.each(['', ' ', '-5', '25,50', '25.5', '1e3', 'abc', '99999999999999999999'])(
    '«%s» не принимается',
    (text) => {
      expect(parseEuros(text)).toBeNull()
    },
  )

  it('показывается в целых евро', () => {
    expect(centsToEuros(2500)).toBe('25')
    expect(centsToEuros(0)).toBe('0')
  })
})
