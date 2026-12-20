import { describe, expect, it } from 'vitest'
import {
  addMinutes,
  formatDay,
  formatDayShort,
  formatMonth,
  formatTimeRange,
  localNow,
} from './dates'

describe('даты', () => {
  it('время берётся по местным часам, даже сразу после полуночи', () => {
    expect(localNow(new Date(2026, 0, 5, 0, 1))).toBe('2026-01-05T00:01')
    expect(localNow(new Date(2026, 11, 31, 23, 59))).toBe('2026-12-31T23:59')
  })

  it.each([
    ['2026-01-15T10:00', 45, '2026-01-15T10:45'],
    ['2026-12-31T23:30', 45, '2027-01-01T00:15'],
    ['2026-03-01T00:30', -90, '2026-02-28T23:00'],
    // Ночь перехода на летнее время
    ['2026-03-29T01:30', 90, '2026-03-29T03:00'],
  ])('%s и %i минут: %s', (start, minutes, expected) => {
    expect(addMinutes(start, minutes)).toBe(expected)
  })

  it('показываются по-русски, время 24-часовое', () => {
    expect(formatDay('2026-01-15T10:00')).toContain('15 января 2026')
    expect(formatDayShort('2026-12-20')).toBe('Воскресенье, 20 декабря')
    expect(formatMonth('2026-12')).toBe('Декабрь 2026')
    expect(formatTimeRange('2026-01-15T17:30', 90)).toBe('17:30–19:00')
  })
})
