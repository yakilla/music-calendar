import { useState } from 'react'
import { TabBar } from './components/TabBar'
import { CalendarScreen } from './screens/CalendarScreen'
import { SettingsScreen } from './screens/SettingsScreen'
import { StudentsScreen } from './screens/StudentsScreen'
import { DEFAULT_TAB, type TabId } from './tabs'

export function App({ initialTab = DEFAULT_TAB }: { initialTab?: TabId }) {
  const [activeTab, setActiveTab] = useState<TabId>(initialTab)

  return (
    <div className="app">
      <main className="screen" key={activeTab}>
        {activeTab === 'calendar' && <CalendarScreen />}
        {activeTab === 'students' && <StudentsScreen />}
        {activeTab === 'settings' && <SettingsScreen />}
      </main>
      <TabBar activeTab={activeTab} onSelect={setActiveTab} />
    </div>
  )
}
