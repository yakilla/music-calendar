import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it } from 'vitest'
import { db } from './database'
import {
  createLesson,
  deleteLesson,
  findOverlaps,
  getLesson,
  listDebts,
  listMonthLessons,
  listUnmarkedLessons,
  setLessonStatus,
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
    paid: false,
    paymentMethod: null,
    homework: 'гамма',
    note: 'принести ноты',
  }
})

describe('уроки в базе', () => {
  it('новый урок можно сразу отметить оплаченным', async () => {
    const paid = { ...fields, paid: true, paymentMethod: 'cash' } as const
    const id = await createLesson(paid)
    expect(await getLesson(id)).toMatchObject({ ...paid, id })
  })

  it('перенос не создаёт вторую запись', async () => {
    const id = await createLesson(fields)
    const moved = { ...fields, startsAt: '2026-01-20T12:30' }
    await updateLesson(id, moved)
    expect(await listMonthLessons('2026-01')).toMatchObject([{ ...moved, id }])
  })

  it('быстрая отметка меняет только статус', async () => {
    const paid = { ...fields, paid: true, paymentMethod: 'card' } as const
    const id = await createLesson(paid)
    await setLessonStatus(id, 'missed')
    expect(await getLesson(id)).toMatchObject({ ...paid, status: 'missed' })
    await expect(setLessonStatus(999, 'done')).rejects.toThrow('не найден')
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

describe('неотмеченные уроки', () => {
  it('только прошедшие и запланированные, ранние первыми', async () => {
    const now = '2026-01-15T10:45'
    const ended = await createLesson(fields)
    const old = await createLesson({ ...fields, startsAt: '2025-11-03T10:00' })
    await createLesson({ ...fields, startsAt: '2026-01-15T10:30' })
    await createLesson({ ...fields, startsAt: '2026-01-16T10:00' })
    await createLesson({ ...fields, startsAt: '2026-01-14T10:00', status: 'done' })
    expect((await listUnmarkedLessons(now)).map(({ id }) => id)).toEqual([old, ended])
  })
})

describe('долги в базе', () => {
  it('проведённый урок увеличивает долг, отмена и оплата убирают', async () => {
    const id = await createLesson(fields)
    expect(await listDebts()).toEqual(new Map())
    await setLessonStatus(id, 'done')
    expect(await listDebts()).toEqual(new Map([[fields.studentId, 2000]]))
    await setLessonStatus(id, 'cancelled')
    expect(await listDebts()).toEqual(new Map())
    await updateLesson(id, { ...fields, status: 'done', paid: true, paymentMethod: 'cash' })
    expect(await listDebts()).toEqual(new Map())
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
