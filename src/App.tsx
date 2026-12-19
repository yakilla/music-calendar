import { ConfirmDialog } from './components/ConfirmDialog'
import { ErrorBoundary } from './components/ErrorBoundary'
import { InstallHint } from './components/InstallHint'
import { TabBar } from './components/TabBar'
import { UpdatePrompt } from './components/UpdatePrompt'
import { CalendarScreen } from './screens/CalendarScreen'
import { SettingsScreen } from './screens/SettingsScreen'
import { StudentCardScreen } from './screens/StudentCardScreen'
import { StudentsScreen } from './screens/StudentsScreen'
import type { TabId } from './tabs'
import { useNavigation } from './useNavigation'

export function App({ initialTab }: { initialTab?: TabId }) {
  const navigation = useNavigation(initialTab)
  const { activeTab, openStudent } = navigation

  return (
    <div className="app">
      <InstallHint />
      <main className="screen" key={`${activeTab}-${openStudent}`}>
        <ErrorBoundary>
          {activeTab === 'calendar' && <CalendarScreen />}
          {activeTab === 'students' && openStudent === null && (
            <StudentsScreen onOpen={navigation.showCard} />
          )}
          {activeTab === 'students' && openStudent !== null && (
            <StudentCardScreen
              id={openStudent}
              onClose={navigation.closeCard}
              guard={navigation.guard}
              onUnsavedChange={navigation.setUnsavedChanges}
            />
          )}
          {activeTab === 'settings' && <SettingsScreen />}
        </ErrorBoundary>
      </main>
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
