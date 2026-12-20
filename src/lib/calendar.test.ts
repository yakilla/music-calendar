import { describe, expect, it } from 'vitest'
import { addMonths, dayDots, dayToSelect, groupByDay, monthGrid } from './calendar'

describe('месяц', () => {
  it.each([
    ['2026-12', 1, '2027-01'],
    ['2026-01', -1, '2025-12'],
    ['2026-05', 1, '2026-06'],
  ])('%s и %i: %s', (month, count, expected) => {
    expect(addMonths(month, count)).toBe(expected)
  })

  it.each([
    // месяц, пустых клеток до 1-го числа, дней
    ['2026-06', 0, 30], // начинается с понедельника
    ['2026-03', 6, 31], // начинается с воскресенья, внутри переход на летнее время
    ['2026-02', 6, 28],
    ['2028-02', 1, 29], // високосный год
  ])('сетка %s', (month, emptyCells, days) => {
    const grid = monthGrid(month)
    expect(grid.filter((day) => day === null)).toHaveLength(emptyCells)
    expect(grid[emptyCells]).toBe(`${month}-01`)
    expect(grid.at(-1)).toBe(`${month}-${days}`)
    expect(grid).toHaveLength(emptyCells + days)
  })

  it('в текущем месяце выбирается сегодня, в другом 1-е число', () => {
    expect(dayToSelect('2026-12', '2026-12-20')).toBe('2026-12-20')
    expect(dayToSelect('2027-01', '2026-12-20')).toBe('2027-01-01')
  })
})

describe('уроки дня', () => {
  it('раскладываются по дням, порядок сохраняется', () => {
    const early = { startsAt: '2026-12-20T09:00' }
    const late = { startsAt: '2026-12-20T17:00' }
    const other = { startsAt: '2026-12-21T10:00' }
    const days = groupByDay([early, late, other])
    expect(days.get('2026-12-20')).toEqual([early, late])
    expect(days.get('2026-12-21')).toEqual([other])
  })
})

describe('точки дня', () => {
  const violin = { instrument: 'violin', status: 'planned' } as const
  const piano = { instrument: 'piano', status: 'done' } as const

  it('в пустом дне точек нет', () => {
    expect(dayDots([])).toEqual([])
  })

  it('два урока скрипки дают одну точку', () => {
    expect(dayDots([violin, violin])).toEqual(['violin'])
  })

  it('оба инструмента дают две точки, скрипка всегда первая', () => {
    expect(dayDots([piano, violin])).toEqual(['violin', 'piano'])
  })

  it('отменённый урок точку не даёт', () => {
    expect(dayDots([{ ...violin, status: 'cancelled' }, piano])).toEqual(['piano'])
  })
})
