import { describe, expect, it, vi } from 'vitest'
import { requestPersistentStorage } from './persistentStorage'

describe('постоянное хранение', () => {
  it('не просит второй раз, если уже разрешено', async () => {
    const storage = { persisted: async () => true, persist: vi.fn(async () => true) }
    expect(await requestPersistentStorage(storage)).toBe(true)
    expect(storage.persist).not.toHaveBeenCalled()
  })

  it.each([true, false])('просит и возвращает ответ телефона: %s', async (answer) => {
    const storage = { persisted: async () => false, persist: async () => answer }
    expect(await requestPersistentStorage(storage)).toBe(answer)
  })

  it('ошибка не мешает запуску', async () => {
    const storage = {
      persisted: async () => false,
      persist: () => Promise.reject(new Error('нельзя')),
    }
    expect(await requestPersistentStorage(storage)).toBe(false)
  })
})
