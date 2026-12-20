import { useEffect, useState } from 'react'
import { todayDate } from './lib/dates'

/** Сегодняшний день. Обновляется, если приложение оставили открытым до завтра. */
export function useToday(): string {
  const [today, setToday] = useState(() => todayDate())

  useEffect(() => {
    const refresh = () => setToday(todayDate())
    const timer = window.setInterval(refresh, 60_000)
    // Пока приложение свёрнуто, телефон может остановить таймер
    document.addEventListener('visibilitychange', refresh)
    return () => {
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [])

  return today
}
