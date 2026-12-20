import type { Lesson, PaymentMethod } from '../db/types'

export const PAYMENT_METHOD_NAMES: Record<PaymentMethod, string> = {
  card: 'Карта',
  cash: 'Наличные',
}

type LessonPayment = Pick<Lesson, 'status' | 'paid' | 'priceCents'>

/** Урок, за который должны: он был или ученик не пришёл, а денег ещё нет */
export function isOwed({ status, paid, priceCents }: LessonPayment): boolean {
  return (status === 'done' || status === 'missed') && !paid && priceCents > 0
}

/** Долг в центах: сумма неоплаченных уроков */
export function totalDebt(lessons: readonly LessonPayment[]): number {
  return lessons.filter(isOwed).reduce((sum, { priceCents }) => sum + priceCents, 0)
}

/** Долги по номеру ученика. Тех, кто ничего не должен, здесь нет. */
export function debtsByStudent(
  lessons: readonly (LessonPayment & Pick<Lesson, 'studentId'>)[],
): Map<number, number> {
  const debts = new Map<number, number>()
  for (const lesson of lessons.filter(isOwed)) {
    debts.set(lesson.studentId, (debts.get(lesson.studentId) ?? 0) + lesson.priceCents)
  }
  return debts
}
