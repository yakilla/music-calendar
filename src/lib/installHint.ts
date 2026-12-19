export type InstallPlatform = 'ios' | 'android'

export interface BrowserInfo {
  userAgent: string
  maxTouchPoints: number
  /** Приложение открыто с иконки, а не в браузере */
  isStandalone: boolean
}

/** Для какого телефона показать подсказку по установке; null, если она не нужна */
export function getInstallPlatform(info: BrowserInfo): InstallPlatform | null {
  if (info.isStandalone) return null
  if (/android/i.test(info.userAgent)) return 'android'
  if (/iphone|ipad|ipod/i.test(info.userAgent)) return 'ios'
  // iPad называет себя Mac, но у настоящего Mac нет сенсорного экрана
  if (/macintosh/i.test(info.userAgent) && info.maxTouchPoints > 1) return 'ios'
  return null
}
