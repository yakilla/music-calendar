import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it } from 'vitest'
import { db } from './database'
import {
  createStudent,
  deleteStudent,
  getStudentCard,
  listStudents,
  setStudentArchived,
  updateStudent,
} from './students'
import type { StudentFields } from './types'

const ANNA: StudentFields = {
  name: 'Анна Примерова',
  instrument: 'violin',
  defaultPriceCents: 2500,
  note: '',
}

function addLesson(studentId: number, startsAt = '2026-01-15T10:00') {
  return db.lessons.add({
    studentId,
    instrument: 'violin',
    startsAt,
    durationMin: 45,
    priceCents: 2500,
    status: 'cancelled',
    paid: false,
    paymentMethod: null,
    homework: '',
    note: '',
    createdAt: '',
    updatedAt: '',
  })
}

beforeEach(async () => {
  await db.students.clear()
  await db.lessons.clear()
})

describe('ученики в базе', () => {
  it('остаются после закрытия и открытия базы', async () => {
    const id = await createStudent(ANNA)
    db.close()
    await db.open()
    expect(await listStudents()).toMatchObject([{ id, ...ANNA, archived: false }])
  })

  it('новая цена не меняет цену созданного урока', async () => {
    const id = await createStudent(ANNA)
    const lessonId = await addLesson(id)
    await updateStudent(id, { ...ANNA, defaultPriceCents: 3000 })
    expect((await getStudentCard(id))?.student.defaultPriceCents).toBe(3000)
    expect((await db.lessons.get(lessonId))?.priceCents).toBe(2500)
  })

  it('уходят в архив и возвращаются, остальное сохраняется', async () => {
    const id = await createStudent(ANNA)
    await setStudentArchived(id, true)
    expect((await getStudentCard(id))?.student).toMatchObject({ ...ANNA, archived: true })
    await setStudentArchived(id, false)
    expect((await getStudentCard(id))?.student.archived).toBe(false)
  })

  it('без уроков удаляются', async () => {
    const id = await createStudent(ANNA)
    expect((await getStudentCard(id))?.lessons).toEqual([])
    await deleteStudent(id)
    expect(await getStudentCard(id)).toBeNull()
  })

  it('с уроком не удаляются, даже если он отменён', async () => {
    const id = await createStudent(ANNA)
    await addLesson(id)
    expect((await getStudentCard(id))?.lessons).toHaveLength(1)
    await expect(deleteStudent(id)).rejects.toThrow('есть уроки')
    expect(await listStudents()).toHaveLength(1)
  })

  it('история: только свои уроки, новые сверху', async () => {
    const id = await createStudent(ANNA)
    const other = await createStudent({ ...ANNA, name: 'Борис Образцов' })
    await addLesson(id)
    await addLesson(id, '2026-03-01T10:00')
    await addLesson(id, '2025-12-01T10:00')
    await addLesson(other)
    expect((await getStudentCard(id))?.lessons.map(({ startsAt }) => startsAt)).toEqual([
      '2026-03-01T10:00',
      '2026-01-15T10:00',
      '2025-12-01T10:00',
    ])
  })

  it('изменение несуществующего ученика сообщает об ошибке', async () => {
    await expect(updateStudent(999, ANNA)).rejects.toThrow('не найден')
  })
})
