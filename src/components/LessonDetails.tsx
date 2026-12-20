import type { Lesson } from '../db/types'
import { DOUBLE_LESSON_MIN, STATUS_NAMES } from '../lib/lessons'
import { isOwed, PAYMENT_METHOD_NAMES } from '../lib/payments'

/** Вторая строка урока в списках: статус, двойной ли он и оплачен ли */
export function LessonDetails({ lesson }: { lesson: Lesson }) {
  const { status, durationMin, paid, paymentMethod } = lesson
  return (
    <span className="lesson-details">
      <span>
        {STATUS_NAMES[status]}
        {durationMin === DOUBLE_LESSON_MIN && ', 2 урока'}
      </span>
      {paid && (
        <span className="lesson-paid">
          ✓ Оплачен{paymentMethod && `, ${PAYMENT_METHOD_NAMES[paymentMethod].toLowerCase()}`}
        </span>
      )}
      {isOwed(lesson) && <span className="lesson-owed">Не оплачен</span>}
    </span>
  )
}
