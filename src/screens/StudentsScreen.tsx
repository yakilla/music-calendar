import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { InstrumentLabel } from '../components/InstrumentLabel'
import { listStudents } from '../db/students'
import type { Student } from '../db/types'
import { matchesName, sortByName } from '../lib/students'

interface StudentsScreenProps {
  onOpen: (id: number | 'new') => void
}

export function StudentsScreen({ onOpen }: StudentsScreenProps) {
  const students = useLiveQuery(listStudents)
  const [query, setQuery] = useState('')

  const found = sortByName((students ?? []).filter(({ name }) => matchesName(name, query)))
  const active = found.filter(({ archived }) => !archived)
  const archived = found.filter((student) => student.archived)
  const hasActive = students?.some((student) => !student.archived)

  return (
    <>
      <header className="screen-header">
        <h1>Ученики</h1>
        <button
          type="button"
          className="button button-primary button-add"
          aria-label="Добавить ученика"
          onClick={() => onOpen('new')}
        >
          +
        </button>
      </header>
      {students && students.length > 0 && (
        <input
          type="search"
          className="input"
          aria-label="Поиск по имени"
          placeholder="Поиск по имени"
          autoComplete="off"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
      )}
      {students && !hasActive && (
        <div className="empty">
          <p>Учеников пока нет</p>
          <button type="button" className="button button-primary" onClick={() => onOpen('new')}>
            Добавить ученика
          </button>
        </div>
      )}
      {hasActive && found.length === 0 && <p className="empty">Никого не нашли</p>}
      <StudentList students={active} onOpen={onOpen} />
      {archived.length > 0 && (
        <details className="archive">
          <summary>Архив ({archived.length})</summary>
          <StudentList students={archived} onOpen={onOpen} />
        </details>
      )}
    </>
  )
}

function StudentList({ students, onOpen }: { students: Student[] } & StudentsScreenProps) {
  if (students.length === 0) return null
  return (
    <ul className="list">
      {students.map(({ id, name, instrument }) => (
        <li key={id}>
          <button type="button" className="list-item" onClick={() => onOpen(id)}>
            <span className="list-item-name">{name}</span>
            <InstrumentLabel instrument={instrument} />
          </button>
        </li>
      ))}
    </ul>
  )
}
