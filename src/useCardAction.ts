import { useCallback, useRef, useState } from 'react'

export interface CardActions {
  /** Закрыть карточку без вопросов */
  onClose: () => void
  /** Выполнить действие, но сначала спросить о несохранённых изменениях */
  guard: (action: () => void) => void
  onUnsavedChange: (unsaved: boolean) => void
}

/** Действие с базой, после которого карточка закрывается. При ошибке она остаётся открытой. */
export function useCardAction(onClose: () => void) {
  const [failure, setFailure] = useState('')
  // Защита от двойного нажатия: иначе новая запись появится дважды
  const isBusy = useRef(false)

  const runAndClose = useCallback(
    async (action: () => Promise<unknown>, failureText: string) => {
      if (isBusy.current) return
      isBusy.current = true
      setFailure('')
      try {
        await action()
        onClose()
      } catch {
        setFailure(failureText)
      } finally {
        isBusy.current = false
      }
    },
    [onClose],
  )

  return { failure, runAndClose }
}
