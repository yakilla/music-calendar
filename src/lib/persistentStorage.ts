/** Просит телефон не удалять записи при нехватке места. Отказ работе не мешает. */
export async function requestPersistentStorage(
  // В старых браузерах и на странице без https этой возможности нет
  storage: Pick<StorageManager, 'persist' | 'persisted'> | undefined = navigator.storage,
): Promise<boolean> {
  if (!storage) return false
  try {
    return (await storage.persisted()) || (await storage.persist())
  } catch {
    return false
  }
}
