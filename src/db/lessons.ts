import { addMinutes } from '../lib/dates'
import { DOUBLE_LESSON_MIN, lessonsOverlap } from '../lib/lessons'
import { db } from './database'
import type { Lesson, LessonFields } from './types'

/** Уроки месяца YYYY-MM по времени начала */
export function listMonthLessons(month: string): Promise<Lesson[]> {
  return db.lessons.where('startsAt').startsWith(`${month}-`).sortBy('startsAt')
}

/** Урок; null, если его нет */
export async function getLesson(id: number): Promise<Lesson | null> {
  return (await db.lessons.get(id)) ?? null
}

export function createLesson(fields: LessonFields): Promise<number> {
  return db.transaction('rw', db.students, db.lessons, async () => {
    await requireStudent(fields.studentId)
    const now = new Date().toISOString()
    return db.lessons.add({
      ...fields,
      paid: false,
      paymentMethod: null,
      homework: '',
      createdAt: now,
      updatedAt: now,
    })
  })
}

/** Меняет только переданные поля: оплата и домашнее задание сохраняются */
export function updateLesson(id: number, fields: LessonFields): Promise<void> {
  return db.transaction('rw', db.students, db.lessons, async () => {
    await requireStudent(fields.studentId)
    const found = await db.lessons.update(id, { ...fields, updatedAt: new Date().toISOString() })
    if (!found) throw new Error('Урок не найден')
  })
}

export function deleteLesson(id: number): Promise<void> {
  return db.lessons.delete(id)
}

/** Уроки, которые мешают этому. exceptId: сам этот урок, если он уже сохранён. */
export function findOverlaps(
  lesson: Pick<LessonFields, 'startsAt' | 'durationMin' | 'status'>,
  exceptId?: number,
): Promise<Lesson[]> {
  const { startsAt, durationMin } = lesson
  // Урок длится не дольше двойного, поэтому более ранние можно не читать
  return db.lessons
    .where('startsAt')
    .between(addMinutes(startsAt, -DOUBLE_LESSON_MIN), addMinutes(startsAt, durationMin))
    .filter((other) => other.id !== exceptId && lessonsOverlap(lesson, other))
    .toArray()
}

/** Ученика могли удалить в другом окне: урок без ученика не записываем */
async function requireStudent(id: number): Promise<void> {
  if (!(await db.students.get(id))) throw new Error('Ученик не найден')
}
