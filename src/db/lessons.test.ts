import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it } from 'vitest'
import { db } from './database'
import {
  createLesson,
  deleteLesson,
  findOverlaps,
  getLesson,
  listMonthLessons,
  updateLesson,
} from './lessons'
import { createStudent } from './students'
import type { LessonFields } from './types'

let fields: LessonFields

beforeEach(async () => {
  await db.students.clear()
  await db.lessons.clear()
  const studentId = await createStudent({
    name: 'Анна Примерова',
    instrument: 'violin',
    defaultPriceCents: 2500,
    note: '',
  })
  fields = {
    studentId,
    instrument: 'violin',
    startsAt: '2026-01-15T10:00',
    durationMin: 45,
    priceCents: 2000,
    status: 'planned',
    note: 'принести ноты',
  }
})

describe('уроки в базе', () => {
  it('новый урок не оплачен', async () => {
    const id = await createLesson(fields)
    expect(await getLesson(id)).toMatchObject({ ...fields, id, paid: false, paymentMethod: null })
  })

  it('перенос сохраняет цену, заметку, оплату и домашнее задание', async () => {
    const id = await createLesson(fields)
    const filledLater = { paid: true, paymentMethod: 'card', homework: 'гамма' } as const
    await db.lessons.update(id, filledLater)
    await updateLesson(id, { ...fields, startsAt: '2026-01-20T12:30' })
    expect(await listMonthLessons('2026-01')).toMatchObject([
      { ...fields, ...filledLater, id, startsAt: '2026-01-20T12:30' },
    ])
  })

  it('двойной урок остаётся одной записью', async () => {
    await createLesson({ ...fields, durationMin: 90, priceCents: 5000 })
    expect(await listMonthLessons('2026-01')).toMatchObject([{ durationMin: 90, priceCents: 5000 }])
  })

  it('отменённый остаётся в истории, удалённый исчезает', async () => {
    const id = await createLesson(fields)
    await updateLesson(id, { ...fields, status: 'cancelled' })
    expect((await getLesson(id))?.status).toBe('cancelled')
    await deleteLesson(id)
    expect(await getLesson(id)).toBeNull()
  })

  it('без ученика не записывается, несуществующий не меняется', async () => {
    await expect(createLesson({ ...fields, studentId: 999 })).rejects.toThrow('не найден')
    await expect(updateLesson(999, fields)).rejects.toThrow('не найден')
    expect(await listMonthLessons('2026-01')).toEqual([])
  })
})

describe('уроки месяца', () => {
  it('идут по времени, соседние месяцы не попадают', async () => {
    for (const startsAt of [
      '2026-01-31T23:30',
      '2026-01-01T00:00',
      '2025-12-31T23:59',
      '2026-02-01T00:00',
      '2026-01-15T09:00',
    ]) {
      await createLesson({ ...fields, startsAt })
    }
    const found = await listMonthLessons('2026-01')
    expect(found.map((lesson) => lesson.startsAt)).toEqual([
      '2026-01-01T00:00',
      '2026-01-15T09:00',
      '2026-01-31T23:30',
    ])
  })
})

describe('поиск пересечений', () => {
  it('находит двойной урок, который ещё идёт', async () => {
    const id = await createLesson({ ...fields, durationMin: 90 })
    const found = await findOverlaps({ ...fields, startsAt: '2026-01-15T11:29' })
    expect(found.map((lesson) => lesson.id)).toEqual([id])
  })

  it('не находит уроки встык, отменённые и сам этот урок', async () => {
    const id = await createLesson(fields)
    await createLesson({ ...fields, startsAt: '2026-01-15T09:15' })
    await createLesson({ ...fields, startsAt: '2026-01-15T10:45' })
    await createLesson({ ...fields, status: 'cancelled' })
    expect(await findOverlaps(fields, id)).toEqual([])
  })
})
