// Время урока: местное, строка YYYY-MM-DDTHH:mm. Такие строки сравниваются как обычный текст.

const pad = (value: number, length = 2) => String(value).padStart(length, '0')

/** Сегодняшняя дата по часам телефона, YYYY-MM-DD */
export function todayDate(now = new Date()): string {
  return `${pad(now.getFullYear(), 4)}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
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

/** Начало и конец: «10:00–10:45» */
export function formatTimeRange(startsAt: string, durationMin: number): string {
  return `${startsAt.slice(11)}–${addMinutes(startsAt, durationMin).slice(11)}`
}
