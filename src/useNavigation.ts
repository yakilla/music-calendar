import { useCallback, useEffect, useRef, useState } from 'react'
import type { LessonStudent } from './lib/lessons'
import { DEFAULT_TAB, type TabId } from './tabs'

/** Открытая карточка ученика или урока */
export type Card =
  | { kind: 'lesson'; id: number | 'new' }
  | {
      kind: 'student'
      id: number | 'new'
      /** Сообщает о созданном ученике уроку, из которого открыли карточку */
      onCreated?: (student: LessonStudent) => void
    }

/** Номер шага в истории браузера: сколько карточек на нём открыто */
function depthOf(state: unknown): number {
  const depth = (state as { depth?: unknown } | null)?.depth
  return typeof depth === 'number' ? depth : 0
}

/**
 * Вкладки и открытые карточки. Карточки лежат стопкой: новый ученик открывается
 * поверх урока. Каждая добавляет шаг в историю браузера, чтобы системная «Назад»
 * закрывала верхнюю карточку, а не приложение.
 */
export function useNavigation(initialTab: TabId = DEFAULT_TAB) {
  const [activeTab, setActiveTab] = useState(initialTab)
  const [cards, setCards] = useState<readonly Card[]>([])
  // Действие, которое ждёт ответа на вопрос о несохранённых изменениях
  const [pendingAction, setPendingAction] = useState<(() => void) | null>(null)
  // По одной отметке на каждую открытую карточку, снизу вверх
  const unsaved = useRef<boolean[]>([])

  const openCard = useCallback((card: Card) => {
    unsaved.current.push(false)
    window.history.pushState({ depth: unsaved.current.length }, '')
    setCards((current) => [...current, card])
  }, [])

  const hideCards = useCallback((depth: number) => {
    unsaved.current.length = depth
    setCards((current) => current.slice(0, depth))
  }, [])

  /** Оставляет открытыми depth нижних карточек, без вопросов, и убирает лишние шаги истории */
  const closeCards = useCallback(
    (depth: number) => {
      const steps = unsaved.current.length - depth
      if (steps <= 0) return
      hideCards(depth)
      window.history.go(-steps)
    },
    [hideCards],
  )

  /** Выполняет действие сразу или после согласия потерять несохранённое в карточках от depth */
  const guard = useCallback((action: () => void, depth = 0) => {
    if (unsaved.current.slice(depth).some(Boolean)) setPendingAction(() => action)
    else action()
  }, [])

  useEffect(() => {
    // После перезагрузки страницы карточек нет, а шаг истории мог остаться от прошлой
    window.history.replaceState({ depth: unsaved.current.length }, '')

    const onHistoryStep = (event: PopStateEvent) => {
      const open = unsaved.current.length
      const target = depthOf(event.state)
      if (target > open) {
        // Шаг «Вперёд» к уже закрытой карточке
        window.history.replaceState({ depth: open }, '')
        return
      }
      if (target === open) return
      if (!unsaved.current.slice(target).some(Boolean)) {
        hideCards(target)
        return
      }
      // Браузер уже сделал шаг назад: возвращаем его, пока ждём ответа
      for (let depth = target + 1; depth <= open; depth += 1) {
        window.history.pushState({ depth }, '')
      }
      setPendingAction(() => () => closeCards(target))
    }
    window.addEventListener('popstate', onHistoryStep)
    return () => window.removeEventListener('popstate', onHistoryStep)
  }, [hideCards, closeCards])

  const setUnsavedChanges = useCallback((index: number, isUnsaved: boolean) => {
    if (index < unsaved.current.length) unsaved.current[index] = isUnsaved
  }, [])

  return {
    activeTab,
    cards,
    openCard,
    closeCards,
    guard,
    setUnsavedChanges,
    selectTab: (tab: TabId) =>
      guard(() => {
        closeCards(0)
        setActiveTab(tab)
      }),
    isAskingToDiscard: pendingAction !== null,
    discardChanges: () => {
      setPendingAction(null)
      pendingAction?.()
    },
    keepEditing: () => setPendingAction(null),
  }
}
