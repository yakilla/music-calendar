import type { Lesson, Student } from '../db/types'
import { addMinutes, daysBetween } from './dates'
import { DOUBLE_LESSON_MIN, SINGLE_LESSON_MIN } from './lessons'

const APP_ID = 'music-calendar'
/** Увеличить, если изменится состав полей. Старые копии должны читаться и дальше. */
const FORMAT_VERSION = 1

const REMINDER_DAYS = 14

export interface BackupData {
  students: Student[]
  lessons: Lesson[]
}

export interface Backup extends BackupData {
  /** Когда сделана копия, ISO */
  createdAt: string
}

export type ParsedBackup = { ok: true; backup: Backup } | { ok: false; error: string }

export function backupToJson({ createdAt, students, lessons }: Backup): string {
  return JSON.stringify(
    { app: APP_ID, formatVersion: FORMAT_VERSION, createdAt, students, lessons },
    null,
    2,
  )
}

/** Имя файла с местной датой. Такие имена закрыты в .gitignore. */
export function backupFileName(now: string): string {
  return `${APP_ID}-${now.slice(0, 10)}.json`
}

/** Читает файл копии. Одна неправильная запись, и файл не принимается целиком. */
export function parseBackup(text: string): ParsedBackup {
  const file = parseJson(text)
  if (!isRecord(file) || file.app !== APP_ID) {
    return { ok: false, error: 'Это не копия музыкального календаря.' }
  }
  if (typeof file.formatVersion === 'number' && file.formatVersion > FORMAT_VERSION) {
    return {
      ok: false,
      error: 'Копия сделана в более новой версии приложения. Сначала обновите приложение.',
    }
  }

  const damaged: ParsedBackup = { ok: false, error: 'Файл копии повреждён.' }
  const { formatVersion, createdAt } = file
  if (formatVersion !== FORMAT_VERSION || !isTimestamp(createdAt)) return damaged
  const students = readAll(file.students, readStudent)
  const lessons = readAll(file.lessons, readLesson)
  if (!students || !lessons) return damaged
  const studentIds = new Set(students.map(({ id }) => id))
  if (!lessons.every(({ studentId }) => studentIds.has(studentId))) return damaged
  if (students.length === 0) return { ok: false, error: 'В этой копии нет записей.' }

  return { ok: true, backup: { createdAt, students, lessons } }
}

/**
 * Пора ли напомнить о копии.
 * lastBackupAt: когда сделана последняя копия; null, если копий не было.
 * firstRecordAt: когда появилась первая запись; null, если записей нет.
 */
export function needsBackupReminder(
  lastBackupAt: string | null,
  firstRecordAt: string | null,
  now: string,
): boolean {
  if (firstRecordAt === null) return false
  return daysBetween(lastBackupAt ?? firstRecordAt, now) > REMINDER_DAYS
}

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text)
  } catch {
    return null
  }
}

/** null, если это не список, в нём есть неправильная запись или номера повторяются */
function readAll<T extends { id: number }>(
  value: unknown,
  read: (item: Record<string, unknown>) => T | null,
): T[] | null {
  if (!Array.isArray(value)) return null
  const items: T[] = []
  const ids = new Set<number>()
  for (const raw of value as unknown[]) {
    const item = isRecord(raw) ? read(raw) : null
    if (!item || ids.has(item.id)) return null
    ids.add(item.id)
    items.push(item)
  }
  return items
}

// Поля перечислены по одному, чтобы в базу не попало ничего лишнего

function readStudent(raw: Record<string, unknown>): Student | null {
  const { id, name, instrument, defaultPriceCents, note, archived, createdAt, updatedAt } = raw
  if (
    !isId(id) ||
    !isText(name) ||
    name.trim() === '' ||
    !isOneOf(instrument, ['violin', 'piano']) ||
    !isPrice(defaultPriceCents) ||
    !isText(note) ||
    typeof archived !== 'boolean' ||
    !isTimestamp(createdAt) ||
    !isTimestamp(updatedAt)
  ) {
    return null
  }
  return { id, name, instrument, defaultPriceCents, note, archived, createdAt, updatedAt }
}

function readLesson(raw: Record<string, unknown>): Lesson | null {
  const { id, studentId, instrument, startsAt, durationMin, priceCents, status } = raw
  const { paid, paymentMethod, homework, note, createdAt, updatedAt } = raw
  if (
    !isId(id) ||
    !isId(studentId) ||
    !isOneOf(instrument, ['violin', 'piano']) ||
    !isLocalDateTime(startsAt) ||
    !isOneOf(durationMin, [SINGLE_LESSON_MIN, DOUBLE_LESSON_MIN]) ||
    !isPrice(priceCents) ||
    !isOneOf(status, ['planned', 'done', 'missed', 'cancelled']) ||
    typeof paid !== 'boolean' ||
    !isOneOf(paymentMethod, ['card', 'cash', null]) ||
    (!paid && paymentMethod !== null) ||
    !isText(homework) ||
    !isText(note) ||
    !isTimestamp(createdAt) ||
    !isTimestamp(updatedAt)
  ) {
    return null
  }
  return {
    id,
    studentId,
    instrument,
    startsAt,
    durationMin,
    priceCents,
    status,
    paid,
    paymentMethod,
    homework,
    note,
    createdAt,
    updatedAt,
  }
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const isText = (value: unknown): value is string => typeof value === 'string'

const isId = (value: unknown): value is number => Number.isSafeInteger(value) && Number(value) > 0

/** Целые евро в центах, не меньше нуля */
const isPrice = (value: unknown): value is number =>
  Number.isSafeInteger(value) && Number(value) >= 0 && Number(value) % 100 === 0

const isOneOf = <const T>(value: unknown, options: readonly T[]): value is T =>
  (options as readonly unknown[]).includes(value)

const isTimestamp = (value: unknown): value is string =>
  isText(value) && !Number.isNaN(Date.parse(value)) && new Date(value).toISOString() === value

/** Существующие дата и время: 31 февраля после пересчёта стало бы мартом */
const isLocalDateTime = (value: unknown): value is string =>
  isText(value) && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value) && addMinutes(value, 0) === value
