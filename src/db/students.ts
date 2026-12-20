import { db } from './database'
import type { Lesson, Student, StudentFields } from './types'

export function listStudents(): Promise<Student[]> {
  return db.students.toArray()
}

/** Ученик и все его уроки, новые сверху; null, если такого ученика нет */
export async function getStudentCard(
  id: number,
): Promise<{ student: Student; lessons: Lesson[] } | null> {
  const student = await db.students.get(id)
  if (!student) return null
  const lessons = await db.lessons.where('studentId').equals(id).reverse().sortBy('startsAt')
  return { student, lessons }
}

export function createStudent(fields: StudentFields): Promise<number> {
  const now = new Date().toISOString()
  return db.students.add({ ...fields, archived: false, createdAt: now, updatedAt: now })
}

export function updateStudent(id: number, fields: StudentFields): Promise<void> {
  return changeStudent(id, fields)
}

export function setStudentArchived(id: number, archived: boolean): Promise<void> {
  return changeStudent(id, { archived })
}

/** Удаляет только ученика без уроков, иначе пропала бы его история */
export function deleteStudent(id: number): Promise<void> {
  return db.transaction('rw', db.students, db.lessons, async () => {
    if (await hasLessons(id)) throw new Error('У ученика есть уроки, удалить его нельзя')
    await db.students.delete(id)
  })
}

async function hasLessons(studentId: number): Promise<boolean> {
  return (await db.lessons.where('studentId').equals(studentId).count()) > 0
}

async function changeStudent(id: number, changes: Partial<StudentFields & { archived: boolean }>) {
  const found = await db.students.update(id, { ...changes, updatedAt: new Date().toISOString() })
  if (!found) throw new Error('Ученик не найден')
}
