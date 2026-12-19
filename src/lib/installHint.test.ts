import { describe, expect, it } from 'vitest'
import { getInstallPlatform } from './installHint'

const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) Version/18.5 Safari/604.1'
const ANDROID = 'Mozilla/5.0 (Linux; Android 16; K) Chrome/140.0.0.0 Mobile Safari/537.36'
const MAC = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Version/18.5 Safari/605.1.15'

describe('подсказка по установке', () => {
  it.each([
    ['iPhone', IPHONE, 5, 'ios'],
    ['Android', ANDROID, 5, 'android'],
    ['iPad, который называет себя Mac', MAC, 5, 'ios'],
    ['Mac', MAC, 0, null],
  ])('в браузере: %s', (_name, userAgent, maxTouchPoints, expected) => {
    expect(getInstallPlatform({ userAgent, maxTouchPoints, isStandalone: false })).toBe(expected)
  })

  it.each([IPHONE, ANDROID])('не видна, если открыто с иконки: %s', (userAgent) => {
    expect(getInstallPlatform({ userAgent, maxTouchPoints: 5, isStandalone: true })).toBeNull()
  })
})
