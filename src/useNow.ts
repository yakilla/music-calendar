import { useEffect, useState } from 'react'
import { localNow } from './lib/dates'

/** Местное время с точностью до минуты. Обновляется, пока приложение открыто. */
export function useNow(): string {
  const [now, setNow] = useState(() => localNow())

  useEffect(() => {
    const refresh = () => setNow(localNow())
    const timer = window.setInterval(refresh, 60_000)
    // Пока приложение свёрнуто, телефон может остановить таймер
    document.addEventListener('visibilitychange', refresh)
    return () => {
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [])

  return now
}
