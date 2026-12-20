/** Отдаёт файл через меню «Поделиться», а если оно не подходит, скачивает */
export async function shareOrDownload(file: File): Promise<'shared' | 'downloaded' | 'cancelled'> {
  const content = { files: [file] }
  if (navigator.canShare?.(content)) {
    try {
      await navigator.share(content)
      return 'shared'
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return 'cancelled'
      // Телефон не делится такими файлами: скачиваем
    }
  }
  download(file)
  return 'downloaded'
}

function download(file: File) {
  const url = URL.createObjectURL(file)
  const link = document.createElement('a')
  link.href = url
  link.download = file.name
  document.body.append(link)
  link.click()
  link.remove()
  // Сразу убирать нельзя: браузер ещё читает файл
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000)
}
