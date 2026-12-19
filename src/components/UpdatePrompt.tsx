import { useEffect, useState } from 'react'
import { useRegisterSW } from 'virtual:pwa-register/react'

async function applyUpdate(activateNewVersion: () => Promise<void>) {
  const registration = await navigator.serviceWorker.getRegistration()
  if (!registration?.waiting) {
    // Новую версию уже включила другая вкладка, осталось её открыть
    window.location.reload()
    return
  }
  navigator.serviceWorker.addEventListener('controllerchange', () => window.location.reload(), {
    once: true,
  })
  await activateNewVersion()
}

interface UpdatePromptProps {
  /** Спрашивает о несохранённых изменениях: обновление их сотрёт */
  guard: (action: () => void) => void
}

export function UpdatePrompt({ guard }: UpdatePromptProps) {
  const [registration, setRegistration] = useState<ServiceWorkerRegistration>()
  const {
    needRefresh: [updateReady],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW: (_url, newRegistration) => setRegistration(newRegistration),
    // Перезагружаем только по кнопке и только эту вкладку
    onNeedReload: () => {},
  })

  // Приложение с иконки подолгу не закрывают, поэтому ищем обновление и при возвращении в него
  useEffect(() => {
    if (!registration) return
    const checkForUpdate = () => {
      if (document.visibilityState !== 'visible') return
      registration.update().catch(() => {
        // Нет интернета: проверим в следующий раз
      })
    }
    document.addEventListener('visibilitychange', checkForUpdate)
    return () => document.removeEventListener('visibilitychange', checkForUpdate)
  }, [registration])

  return (
    <div role="status">
      {updateReady && (
        <div className="update-prompt">
          <span>Доступно обновление</span>
          <button
            type="button"
            className="button button-primary"
            onClick={() => guard(() => void applyUpdate(updateServiceWorker))}
          >
            Обновить
          </button>
        </div>
      )}
    </div>
  )
}
