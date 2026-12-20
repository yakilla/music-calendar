import { useRef, useState, type ChangeEvent } from 'react'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { countRecords, readAllData, replaceAllData } from '../db/backup'
import { backupFileName, backupToJson, parseBackup, type Backup } from '../lib/backup'
import { formatMoment, localNow } from '../lib/dates'
import { readLastBackup, writeLastBackup } from '../lib/lastBackup'
import { shareOrDownload } from '../lib/shareFile'

/** Копия даже за много лет намного меньше. Видео или архив даже не читаем. */
const MAX_FILE_BYTES = 50_000_000

type Message = { kind: 'done' | 'error'; text: string }

interface RestoreRequest {
  backup: Backup
  current: { students: number; lessons: number }
}

export function SettingsScreen() {
  const [lastBackup, setLastBackup] = useState(readLastBackup)
  const [isBusy, setIsBusy] = useState(false)
  const [message, setMessage] = useState<Message | null>(null)
  const [request, setRequest] = useState<RestoreRequest | null>(null)
  const fileInput = useRef<HTMLInputElement>(null)

  function rememberBackup(createdAt: string) {
    writeLastBackup(createdAt)
    setLastBackup(createdAt)
  }

  /** Пока идёт одно действие, другое не начать */
  async function run(action: () => Promise<Message | null>, failure: string) {
    setIsBusy(true)
    setMessage(null)
    try {
      setMessage(await action())
    } catch {
      setMessage({ kind: 'error', text: failure })
    } finally {
      setIsBusy(false)
    }
  }

  const save = () =>
    run(async () => {
      const data = await readAllData()
      if (data.students.length === 0) return { kind: 'error', text: 'Записей пока нет.' }
      const now = new Date()
      const createdAt = now.toISOString()
      const file = new File(
        [backupToJson({ ...data, createdAt })],
        backupFileName(localNow(now)),
        { type: 'application/json' },
      )
      const result = await shareOrDownload(file)
      if (result === 'cancelled') return null
      rememberBackup(createdAt)
      return {
        kind: 'done',
        text: result === 'shared' ? 'Копия сохранена.' : 'Копия скачана, ищите её в «Загрузках».',
      }
    }, 'Не получилось сделать копию. Попробуйте ещё раз.')

  const checkFile = (file: File) =>
    run(async () => {
      if (file.size > MAX_FILE_BYTES) {
        return { kind: 'error', text: 'Это не копия музыкального календаря. Записи не изменились.' }
      }
      const parsed = parseBackup(await file.text())
      if (!parsed.ok) return { kind: 'error', text: `${parsed.error} Записи не изменились.` }
      setRequest({ backup: parsed.backup, current: await countRecords() })
      return null
    }, 'Не получилось прочитать файл. Записи не изменились.')

  const restore = (backup: Backup) =>
    run(async () => {
      await replaceAllData(backup)
      rememberBackup(backup.createdAt)
      return { kind: 'done', text: 'Записи восстановлены из копии.' }
    }, 'Не получилось восстановить. Прежние записи на месте.')

  function onFileChosen(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    // Иначе тот же файл второй раз не выбрать
    event.target.value = ''
    if (file) void checkFile(file)
  }

  return (
    <>
      <h1>Настройки</h1>
      <section className="settings-section">
        <h2>Копия данных</h2>
        <p>Последняя копия: {lastBackup ? formatMoment(lastBackup) : 'ещё не было'}</p>
        <button
          type="button"
          className="button button-primary"
          disabled={isBusy}
          onClick={() => void save()}
        >
          Сохранить копию
        </button>
        <button
          type="button"
          className="button"
          disabled={isBusy}
          onClick={() => fileInput.current?.click()}
        >
          Восстановить из копии
        </button>
        <input ref={fileInput} type="file" hidden onChange={onFileChosen} />
        <div role="status">
          {message && <p className={message.kind === 'error' ? 'error' : undefined}>{message.text}</p>}
        </div>
        <p className="settings-note">
          Храните копию не только на этом телефоне. В ней имена учеников и заметки, не отправляйте
          её посторонним.
        </p>
      </section>
      <p className="settings-note">
        Версия {__APP_VERSION__} от {formatMoment(__BUILD_TIME__)}
      </p>
      {request && (
        <ConfirmDialog
          title="Заменить все записи?"
          text={
            `В копии от ${formatMoment(request.backup.createdAt)}: ` +
            `учеников ${request.backup.students.length}, уроков ${request.backup.lessons.length}. ` +
            `Сейчас в приложении: учеников ${request.current.students}, ` +
            `уроков ${request.current.lessons}. Текущие записи будут удалены, вернуть их нельзя.`
          }
          confirmLabel="Заменить"
          cancelLabel="Отмена"
          onConfirm={() => {
            setRequest(null)
            void restore(request.backup)
          }}
          onCancel={() => setRequest(null)}
        />
      )}
    </>
  )
}
