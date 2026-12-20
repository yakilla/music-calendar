// Время урока: местное, строка YYYY-MM-DDTHH:mm. Такие строки сравниваются как обычный текст.

const pad = (value: number, length = 2) => String(value).padStart(length, '0')

/** Сейчас по часам телефона, YYYY-MM-DDTHH:mm */
export function localNow(now = new Date()): string {
  const date = [pad(now.getFullYear(), 4), pad(now.getMonth() + 1), pad(now.getDate())].join('-')
  return `${date}T${pad(now.getHours())}:${pad(now.getMinutes())}`
}

/** Сдвигает время по циферблату: переход на летнее время на результат не влияет */
export function addMinutes(dateTime: string, minutes: number): string {
  // UTC здесь только для счёта: в нём все сутки по 24 часа. Часовой пояс не меняется.
  const shifted = new Date(Date.parse(`${dateTime}Z`) + minutes * 60_000)
  const date = [
    pad(shifted.getUTCFullYear(), 4),
    pad(shifted.getUTCMonth() + 1),
    pad(shifted.getUTCDate()),
  ].join('-')
  return `${date}T${pad(shifted.getUTCHours())}:${pad(shifted.getUTCMinutes())}`
}

const dayFormat = new Intl.DateTimeFormat('ru', {
  weekday: 'short',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
})

/** Дата для чтения: «чт, 15 января 2026 г.» */
export function formatDay(dateTime: string): string {
  return dayFormat.format(new Date(`${dateTime.slice(0, 10)}T00:00`))
}

const dayShortFormat = new Intl.DateTimeFormat('ru', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
})

/** День без года: «Воскресенье, 20 декабря» */
export function formatDayShort(date: string): string {
  return capitalize(dayShortFormat.format(new Date(`${date}T00:00`)))
}

const monthFormat = new Intl.DateTimeFormat('ru', { month: 'long' })

/** Месяц YYYY-MM для чтения: «Декабрь 2026» */
export function formatMonth(month: string): string {
  return `${capitalize(monthFormat.format(new Date(`${month}-01T00:00`)))} ${month.slice(0, 4)}`
}

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)

/** Начало и конец: «10:00–10:45» */
export function formatTimeRange(startsAt: string, durationMin: number): string {
  return `${startsAt.slice(11)}–${addMinutes(startsAt, durationMin).slice(11)}`
}

/** Сколько суток прошло между двумя моментами, с дробной частью */
export function daysBetween(from: string, to: string): number {
  return (Date.parse(to) - Date.parse(from)) / (24 * 60 * 60_000)
}

/** Момент ISO по часам телефона: «20.12.2026, 14:30» */
export function formatMoment(timestamp: string): string {
  const [date = '', time = ''] = localNow(new Date(timestamp)).split('T')
  return `${date.split('-').reverse().join('.')}, ${time}`
}
