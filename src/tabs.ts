export type TabId = 'calendar' | 'students' | 'settings'

export const TABS: readonly { id: TabId; title: string }[] = [
  { id: 'calendar', title: 'Календарь' },
  { id: 'students', title: 'Ученики' },
  { id: 'settings', title: 'Настройки' },
]

export const DEFAULT_TAB: TabId = 'calendar'
