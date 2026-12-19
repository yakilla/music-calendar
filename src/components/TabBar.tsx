import type { ReactNode } from 'react'
import { TABS, type TabId } from '../tabs'

const ICONS: Record<TabId, ReactNode> = {
  calendar: (
    <>
      <rect x="3.5" y="5" width="17" height="15.5" rx="3" />
      <path d="M3.5 10h17M8 2.8v4M16 2.8v4" />
    </>
  ),
  students: (
    <>
      <circle cx="12" cy="8" r="4" />
      <path d="M4.5 20.5c0-4 3.4-6 7.5-6s7.5 2 7.5 6" />
    </>
  ),
  settings: (
    <>
      <path d="M3.5 7.5h8M17.5 7.5h3M3.5 16.5h3M12.5 16.5h8" />
      <circle cx="14.5" cy="7.5" r="3" />
      <circle cx="9.5" cy="16.5" r="3" />
    </>
  ),
}

interface TabBarProps {
  activeTab: TabId
  onSelect: (tab: TabId) => void
}

export function TabBar({ activeTab, onSelect }: TabBarProps) {
  return (
    <nav className="tab-bar" aria-label="Разделы">
      {TABS.map(({ id, title }) => (
        <button
          key={id}
          type="button"
          className="tab"
          aria-current={id === activeTab ? 'page' : undefined}
          onClick={() => onSelect(id)}
        >
          <svg className="tab-icon" viewBox="0 0 24 24" aria-hidden="true">
            {ICONS[id]}
          </svg>
          {title}
        </button>
      ))}
    </nav>
  )
}
