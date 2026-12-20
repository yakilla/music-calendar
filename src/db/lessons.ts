import { addMinutes } from '../lib/dates'
import { DOUBLE_LESSON_MIN, isUnmarked, lessonsOverlap } from '../lib/lessons'
import { debtsByStudent, isOwed } from '../lib/payments'
import { db } from './database'
import type { Lesson, LessonFields, LessonStatus } from './types'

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
      createdAt: now,
      updatedAt: now,
    })
  })
}

export function updateLesson(id: number, fields: LessonFields): Promise<void> {
  return db.transaction('rw', db.students, db.lessons, async () => {
    await requireStudent(fields.studentId)
    const found = await db.lessons.update(id, { ...fields, updatedAt: new Date().toISOString() })
    if (!found) throw new Error('Урок не найден')
  })
}

/** Меняет только статус: оплата, домашнее задание и остальное сохраняются */
export async function setLessonStatus(id: number, status: LessonStatus): Promise<void> {
  const found = await db.lessons.update(id, { status, updatedAt: new Date().toISOString() })
  if (!found) throw new Error('Урок не найден')
}

/** Прошедшие уроки, которые остались запланированными, по времени начала */
export function listUnmarkedLessons(now: string): Promise<Lesson[]> {
  return db.lessons
    .where('startsAt')
    .below(now)
    .filter((lesson) => isUnmarked(lesson, now))
    .sortBy('startsAt')
}

/** Долги в центах по номеру ученика */
export async function listDebts(): Promise<Map<number, number>> {
  return debtsByStudent(await db.lessons.filter(isOwed).toArray())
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
