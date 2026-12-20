import type { BackupData } from '../lib/backup'
import { db } from './database'

/** Все записи, включая архивных учеников */
export function readAllData(): Promise<BackupData> {
  return db.transaction('r', db.students, db.lessons, async () => ({
    students: await db.students.toArray(),
    lessons: await db.lessons.toArray(),
  }))
}

/**
 * Заменяет все записи данными из проверенной копии. Вызывать только после
 * согласия пользователя. Если что-то сорвётся, останутся прежние записи.
 */
export function replaceAllData({ students, lessons }: BackupData): Promise<void> {
  return db.transaction('rw', db.students, db.lessons, async () => {
    await db.lessons.clear()
    await db.students.clear()
    await db.students.bulkAdd(students)
    await db.lessons.bulkAdd(lessons)
  })
}

export async function countRecords(): Promise<{ students: number; lessons: number }> {
  return { students: await db.students.count(), lessons: await db.lessons.count() }
}

/** Когда появилась первая запись, ISO; null, если записей нет */
export async function getFirstRecordDate(): Promise<string | null> {
  // Урока без ученика не бывает, поэтому хватает учеников
  const dates = (await db.students.toArray()).map(({ createdAt }) => createdAt)
  return dates.sort()[0] ?? null
}
