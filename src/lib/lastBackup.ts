// Дата последней копии лежит отдельно от базы: это не запись преподавателя,
// в саму копию она не входит. Если потеряется, просто появится напоминание.
const KEY = 'music-calendar:last-backup'

/** Когда сделана последняя копия, ISO; null, если неизвестно */
export function readLastBackup(): string | null {
  if (typeof window === 'undefined') return null
  try {
    const saved = window.localStorage.getItem(KEY)
    return saved !== null && !Number.isNaN(Date.parse(saved)) ? saved : null
  } catch {
    return null
  }
}

export function writeLastBackup(createdAt: string): void {
  try {
    window.localStorage.setItem(KEY, createdAt)
  } catch {
    // Копия уже сделана, не записалась только её дата
  }
}
