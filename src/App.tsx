import { useCallback, useMemo } from 'react'
import { ConfirmDialog } from './components/ConfirmDialog'
import { ErrorBoundary } from './components/ErrorBoundary'
import { InstallHint } from './components/InstallHint'
import { TabBar } from './components/TabBar'
import { UpdatePrompt } from './components/UpdatePrompt'
import { CalendarScreen } from './screens/CalendarScreen'
import { LessonScreen } from './screens/LessonScreen'
import { SettingsScreen } from './screens/SettingsScreen'
import { StudentCardScreen } from './screens/StudentCardScreen'
import { StudentsScreen } from './screens/StudentsScreen'
import type { TabId } from './tabs'
import type { CardActions } from './useCardAction'
import { useNavigation, type Card } from './useNavigation'

type Navigation = ReturnType<typeof useNavigation>

export function App({ initialTab }: { initialTab?: TabId }) {
  const navigation = useNavigation(initialTab)
  const { activeTab, cards, openCard } = navigation

  return (
    <div className="app">
      <InstallHint />
      {cards.length === 0 && (
        <main className="screen" key={activeTab}>
          <ErrorBoundary>
            {activeTab === 'calendar' && (
              <CalendarScreen onOpenLesson={(id) => openCard({ kind: 'lesson', id })} />
            )}
            {activeTab === 'students' && (
              <StudentsScreen onOpen={(id) => openCard({ kind: 'student', id })} />
            )}
            {activeTab === 'settings' && <SettingsScreen />}
          </ErrorBoundary>
        </main>
      )}
      {/* Нижняя карточка скрыта, но не закрыта: введённое в ней сохраняется */}
      {cards.map((card, index) => (
        <main className="screen" key={index} hidden={index < cards.length - 1}>
          <ErrorBoundary>
            <OpenCard card={card} index={index} navigation={navigation} />
          </ErrorBoundary>
        </main>
      ))}
      <UpdatePrompt guard={navigation.guard} />
      <TabBar activeTab={activeTab} onSelect={navigation.selectTab} />
      {navigation.isAskingToDiscard && (
        <ConfirmDialog
          title="Изменения не сохранены"
          text="Если продолжить, они пропадут."
          confirmLabel="Не сохранять"
          cancelLabel="Остаться"
          onConfirm={navigation.discardChanges}
          onCancel={navigation.keepEditing}
        />
      )}
    </div>
  )
}

interface OpenCardProps {
  card: Card
  /** Место в стопке, снизу вверх */
  index: number
  navigation: Navigation
}

function OpenCard({ card, index, navigation }: OpenCardProps) {
  const { openCard, closeCards, guard, setUnsavedChanges } = navigation
  const onClose = useCallback(() => closeCards(index), [closeCards, index])
  const actions = useMemo<CardActions>(
    () => ({
      onClose,
      guard: (action) => guard(action, index),
      onUnsavedChange: (unsaved) => setUnsavedChanges(index, unsaved),
    }),
    [onClose, guard, setUnsavedChanges, index],
  )

  if (card.kind === 'student') {
    return <StudentCardScreen id={card.id} onCreated={card.onCreated} {...actions} />
  }
  return (
    <LessonScreen
      id={card.id}
      onNewStudent={(onCreated) => openCard({ kind: 'student', id: 'new', onCreated })}
      {...actions}
    />
  )
}
