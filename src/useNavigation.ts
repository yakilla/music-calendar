import { useCallback, useEffect, useRef, useState } from 'react'
import { DEFAULT_TAB, type TabId } from './tabs'

/** Какая карточка ученика открыта; null, если виден список */
export type OpenStudent = number | 'new' | null

/**
 * Вкладки и открытая карточка. Карточка добавляет шаг в историю браузера,
 * чтобы системная «Назад» возвращала к списку, а не закрывала приложение.
 */
export function useNavigation(initialTab: TabId = DEFAULT_TAB) {
  const [activeTab, setActiveTab] = useState(initialTab)
  const [openStudent, setOpenStudent] = useState<OpenStudent>(null)
  // Действие, которое ждёт ответа на вопрос о несохранённых изменениях
  const [pendingAction, setPendingAction] = useState<(() => void) | null>(null)
  const hasUnsavedChanges = useRef(false)
  const isCardOpen = useRef(false)

  const showCard = useCallback((id: number | 'new') => {
    window.history.pushState({ card: true }, '')
    isCardOpen.current = true
    setOpenStudent(id)
  }, [])

  const hideCard = useCallback(() => {
    isCardOpen.current = false
    hasUnsavedChanges.current = false
    setOpenStudent(null)
  }, [])

  /** Закрывает карточку без вопросов и убирает её шаг из истории */
  const closeCard = useCallback(() => {
    if (!isCardOpen.current) return
    hideCard()
    window.history.back()
  }, [hideCard])

  /** Выполняет действие сразу или после согласия потерять несохранённое */
  const guard = useCallback((action: () => void) => {
    if (hasUnsavedChanges.current) setPendingAction(() => action)
    else action()
  }, [])

  useEffect(() => {
    const onSystemBack = () => {
      if (!isCardOpen.current) return
      if (!hasUnsavedChanges.current) {
        hideCard()
        return
      }
      // Браузер уже сделал шаг назад: возвращаем его, пока ждём ответа
      window.history.pushState({ card: true }, '')
      setPendingAction(() => closeCard)
    }
    window.addEventListener('popstate', onSystemBack)
    return () => window.removeEventListener('popstate', onSystemBack)
  }, [hideCard, closeCard])

  const setUnsavedChanges = useCallback((unsaved: boolean) => {
    hasUnsavedChanges.current = unsaved
  }, [])

  return {
    activeTab,
    openStudent,
    showCard,
    closeCard,
    guard,
    setUnsavedChanges,
    selectTab: (tab: TabId) =>
      guard(() => {
        closeCard()
        setActiveTab(tab)
      }),
    isAskingToDiscard: pendingAction !== null,
    discardChanges: () => {
      hasUnsavedChanges.current = false
      setPendingAction(null)
      pendingAction?.()
    },
    keepEditing: () => setPendingAction(null),
  }
}
