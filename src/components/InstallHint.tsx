import { useState } from 'react'
import { getInstallPlatform, type InstallPlatform } from '../lib/installHint'

const STEPS: Record<InstallPlatform, readonly string[]> = {
  ios: [
    'Откройте эту страницу в Safari.',
    'Нажмите «Поделиться». Если такой кнопки не видно, сначала нажмите «•••».',
    'Выберите «На экран „Домой“».',
  ],
  android: [
    'Откройте эту страницу в Chrome.',
    'Нажмите «⋮» справа вверху.',
    'Выберите «Добавить на главный экран» или «Установить приложение».',
  ],
}

function detectPlatform(): InstallPlatform | null {
  if (typeof window === 'undefined') return null
  return getInstallPlatform({
    userAgent: navigator.userAgent,
    maxTouchPoints: navigator.maxTouchPoints,
    isStandalone:
      window.matchMedia('(display-mode: standalone)').matches ||
      // Так об открытии с иконки сообщают старые iPhone
      ('standalone' in navigator && navigator.standalone === true),
  })
}

export function InstallHint() {
  const [platform] = useState(detectPlatform)
  if (!platform) return null

  return (
    <details className="install-hint" open>
      <summary>Добавьте на экран «Домой»</summary>
      <ol>
        {STEPS[platform].map((step) => (
          <li key={step}>{step}</li>
        ))}
      </ol>
      <p>
        <strong>Ведите записи только в приложении с иконки.</strong> Записи, сделанные здесь,
        в браузере, могут в нём не появиться.
      </p>
    </details>
  )
}
