import type { Instrument, Lesson } from '../db/types'

// День: YYYY-MM-DD, месяц: YYYY-MM

const DAY_MS = 24 * 60 * 60_000

export function monthOf(date: string): string {
  return date.slice(0, 7)
}

export function addMonths(month: string, count: number): string {
  const total = Number(month.slice(0, 4)) * 12 + Number(month.slice(5)) - 1 + count
  const year = String(Math.floor(total / 12)).padStart(4, '0')
  return `${year}-${String((total % 12) + 1).padStart(2, '0')}`
}

/** Дни месяца по порядку; в начале null вместо дней недели до 1-го числа */
export function monthGrid(month: string): (string | null)[] {
  // UTC здесь только для счёта дней, часовой пояс ни на что не влияет
  const first = Date.parse(`${month}-01T00:00Z`)
  const next = Date.parse(`${addMonths(month, 1)}-01T00:00Z`)
  // У getUTCDay неделя начинается с воскресенья, а нам нужен понедельник
  const emptyCells = (new Date(first).getUTCDay() + 6) % 7
  const days = Array.from(
    { length: (next - first) / DAY_MS },
    (_, index) => `${month}-${String(index + 1).padStart(2, '0')}`,
  )
  return [...Array<null>(emptyCells).fill(null), ...days]
}

/** Какой день выбрать, когда открыли месяц: сегодня, а в чужом месяце 1-е число */
export function dayToSelect(month: string, today: string): string {
  return month === monthOf(today) ? today : `${month}-01`
}

/** Уроки по дням, порядок внутри дня сохраняется */
export function groupByDay<T extends Pick<Lesson, 'startsAt'>>(
  lessons: readonly T[],
): Map<string, T[]> {
  const days = new Map<string, T[]>()
  for (const lesson of lessons) {
    const day = lesson.startsAt.slice(0, 10)
    const sameDay = days.get(day)
    if (sameDay) sameDay.push(lesson)
    else days.set(day, [lesson])
  }
  return days
}

/** Точки дня: каждый инструмент не больше одного раза, отменённые уроки не считаются */
export function dayDots(lessons: readonly Pick<Lesson, 'instrument' | 'status'>[]): Instrument[] {
  const active = lessons.filter((lesson) => lesson.status !== 'cancelled')
  return (['violin', 'piano'] as const).filter((instrument) =>
    active.some((lesson) => lesson.instrument === instrument),
  )
}
