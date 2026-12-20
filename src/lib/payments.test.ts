import { describe, expect, it } from 'vitest'
import type { LessonStatus } from '../db/types'
import { debtsByStudent, totalDebt } from './payments'

const lesson = (status: LessonStatus, priceCents = 2500, paid = false, studentId = 1) => ({
  studentId,
  status,
  priceCents,
  paid,
})

describe('долг', () => {
  it.each([
    ['done', 2500],
    ['missed', 2500],
    ['planned', 0],
    ['cancelled', 0],
  ] as const)('неоплаченный урок со статусом %s', (status, debt) => {
    expect(totalDebt([lesson(status)])).toBe(debt)
  })

  it('оплаченные уроки не входят', () => {
    expect(totalDebt([lesson('done', 2500, true), lesson('missed', 2500, true)])).toBe(0)
  })

  it('складывает цены уроков, без уроков равен нулю', () => {
    expect(totalDebt([lesson('done', 2500), lesson('missed', 6000)])).toBe(8500)
    expect(totalDebt([])).toBe(0)
  })

  it('считается отдельно для каждого ученика, без долга ученика в списке нет', () => {
    const lessons = [
      lesson('done', 2500),
      lesson('done', 3000, false, 2),
      lesson('missed', 2500),
      lesson('planned', 2500, false, 3),
      lesson('done', 0, false, 4),
    ]
    expect([...debtsByStudent(lessons)]).toEqual([
      [1, 5000],
      [2, 3000],
    ])
  })
})
