import { describe, expect, it } from 'vitest'
import type { Lesson, Student } from '../db/types'
import { backupFileName, backupToJson, needsBackupReminder, parseBackup, type Backup } from './backup'

const CREATED = '2026-12-01T09:00:00.000Z'

const student: Student = {
  id: 3,
  name: 'Анна Примерова',
  instrument: 'violin',
  defaultPriceCents: 2500,
  note: '',
  archived: true,
  createdAt: CREATED,
  updatedAt: CREATED,
}

const lesson: Lesson = {
  id: 7,
  studentId: 3,
  instrument: 'piano',
  startsAt: '2026-12-10T10:00',
  durationMin: 90,
  priceCents: 5000,
  status: 'done',
  paid: true,
  paymentMethod: 'cash',
  homework: 'Гаммы',
  note: '',
  createdAt: CREATED,
  updatedAt: CREATED,
}

const backup: Backup = {
  createdAt: '2026-12-20T12:00:00.000Z',
  students: [student],
  lessons: [lesson],
}

/** Текст копии, в которой что-то подменили */
const fileWith = (changes: object) =>
  JSON.stringify({ ...JSON.parse(backupToJson(backup)), ...changes })

describe('файл копии', () => {
  it('читается без потерь', () => {
    expect(parseBackup(backupToJson(backup))).toEqual({ ok: true, backup })
  })

  it('называется по местной дате', () => {
    expect(backupFileName('2026-12-20T23:30')).toBe('music-calendar-2026-12-20.json')
  })

  it('лишние поля не попадают в записи', () => {
    const text = fileWith({ students: [{ ...student, extra: 1 }] })
    expect(parseBackup(text)).toEqual({ ok: true, backup })
  })

  it.each(['', 'привет', 'null', '[]', '{}', '{"students":[],"lessons":[]}'])(
    'посторонний файл не принимается: %s',
    (text) => {
      expect(parseBackup(text)).toEqual({
        ok: false,
        error: 'Это не копия музыкального календаря.',
      })
    },
  )

  it('обрезанный файл не принимается', () => {
    expect(parseBackup(backupToJson(backup).slice(0, -20)).ok).toBe(false)
  })

  it('копия из новой версии просит обновить приложение', () => {
    expect(parseBackup(fileWith({ formatVersion: 2 }))).toMatchObject({
      error: expect.stringContaining('обновите'),
    })
  })

  it('пустая копия не принимается', () => {
    expect(parseBackup(fileWith({ students: [], lessons: [] })).ok).toBe(false)
  })

  it.each([
    ['нет даты копии', { createdAt: undefined }],
    ['нет уроков', { lessons: undefined }],
    ['ученик без имени', { students: [{ ...student, name: ' ' }] }],
    ['повтор номера', { students: [student, student] }],
    ['неизвестный инструмент', { students: [{ ...student, instrument: 'drums' }] }],
    ['урок без ученика', { lessons: [{ ...lesson, studentId: 99 }] }],
    ['отрицательная цена', { lessons: [{ ...lesson, priceCents: -100 }] }],
    ['цена с центами', { lessons: [{ ...lesson, priceCents: 2550 }] }],
    ['цена текстом', { lessons: [{ ...lesson, priceCents: '2500' }] }],
    ['несуществующая дата', { lessons: [{ ...lesson, startsAt: '2026-02-31T10:00' }] }],
    ['несуществующее время', { lessons: [{ ...lesson, startsAt: '2026-02-01T25:00' }] }],
    ['чужая длительность', { lessons: [{ ...lesson, durationMin: 60 }] }],
    ['неизвестный статус', { lessons: [{ ...lesson, status: 'lost' }] }],
    ['способ оплаты у неоплаченного', { lessons: [{ ...lesson, paid: false }] }],
  ])('повреждённый файл не принимается: %s', (_reason, changes) => {
    expect(parseBackup(fileWith(changes))).toEqual({ ok: false, error: 'Файл копии повреждён.' })
  })
})

describe('напоминание о копии', () => {
  const NOW = '2026-12-20T12:00:00.000Z'
  const daysAgo = (days: number) =>
    new Date(Date.parse(NOW) - days * 24 * 60 * 60_000).toISOString()

  it('не нужно, пока записей нет', () => {
    expect(needsBackupReminder(null, null, NOW)).toBe(false)
    expect(needsBackupReminder(daysAgo(30), null, NOW)).toBe(false)
  })

  it('без копий срок считается от первой записи', () => {
    expect(needsBackupReminder(null, daysAgo(14), NOW)).toBe(false)
    expect(needsBackupReminder(null, daysAgo(15), NOW)).toBe(true)
  })

  it('после копии срок считается от неё, а не от первой записи', () => {
    expect(needsBackupReminder(daysAgo(14), daysAgo(100), NOW)).toBe(false)
    expect(needsBackupReminder(daysAgo(15), daysAgo(100), NOW)).toBe(true)
  })
})
