import { useState } from 'react'
import { InstallHint } from './components/InstallHint'
import { TabBar } from './components/TabBar'
import { UpdatePrompt } from './components/UpdatePrompt'
import { CalendarScreen } from './screens/CalendarScreen'
import { SettingsScreen } from './screens/SettingsScreen'
import { StudentsScreen } from './screens/StudentsScreen'
import { DEFAULT_TAB, type TabId } from './tabs'

export function App({ initialTab = DEFAULT_TAB }: { initialTab?: TabId }) {
  const [activeTab, setActiveTab] = useState<TabId>(initialTab)

  return (
    <div className="app">
      <InstallHint />
      <main className="screen" key={activeTab}>
        {activeTab === 'calendar' && <CalendarScreen />}
        {activeTab === 'students' && <StudentsScreen />}
        {activeTab === 'settings' && <SettingsScreen />}
      </main>
      <UpdatePrompt />
      <TabBar activeTab={activeTab} onSelect={setActiveTab} />
    </div>
  )
}
