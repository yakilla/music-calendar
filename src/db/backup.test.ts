import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it } from 'vitest'
import { countRecords, getFirstRecordDate, readAllData, replaceAllData } from './backup'
import { db } from './database'
import { createLesson } from './lessons'
import { createStudent, setStudentArchived } from './students'

async function addStudentWithLesson(name: string) {
  const studentId = await createStudent({
    name,
    instrument: 'violin',
    defaultPriceCents: 2500,
    note: '',
  })
  await createLesson({
    studentId,
    instrument: 'violin',
    startsAt: '2026-12-10T10:00',
    durationMin: 45,
    priceCents: 2500,
    status: 'planned',
    paid: false,
    paymentMethod: null,
    homework: '',
    note: '',
  })
  return studentId
}

beforeEach(async () => {
  await db.students.clear()
  await db.lessons.clear()
})

describe('копия данных', () => {
  it('восстанавливает всё, включая архив, и убирает записи после копии', async () => {
    await setStudentArchived(await addStudentWithLesson('Анна Примерова'), true)
    const copy = await readAllData()

    await addStudentWithLesson('Борис Образцов')
    await replaceAllData(copy)

    expect(await readAllData()).toEqual(copy)
    expect(await countRecords()).toEqual({ students: 1, lessons: 1 })
  })

  it('если замена сорвалась, прежние записи на месте', async () => {
    await addStudentWithLesson('Анна Примерова')
    const before = await readAllData()
    const lesson = before.lessons[0]!

    // Одинаковые номера база не примет, когда старые записи уже убраны
    await expect(
      replaceAllData({ students: before.students, lessons: [lesson, lesson] }),
    ).rejects.toThrow()

    expect(await readAllData()).toEqual(before)
  })

  it('после восстановления новые записи получают свободные номера', async () => {
    await addStudentWithLesson('Анна Примерова')
    const { students, lessons } = await readAllData()
    await replaceAllData({
      students: [{ ...students[0]!, id: 5000 }],
      lessons: [{ ...lessons[0]!, studentId: 5000 }],
    })
    expect(await addStudentWithLesson('Борис Образцов')).toBeGreaterThan(5000)
  })

  it('находит дату первой записи', async () => {
    expect(await getFirstRecordDate()).toBeNull()
    await addStudentWithLesson('Анна Примерова')
    const [student] = (await readAllData()).students
    await db.students.add({ ...student!, id: 6000, createdAt: '2020-01-01T00:00:00.000Z' })
    expect(await getFirstRecordDate()).toBe('2020-01-01T00:00:00.000Z')
  })
})
