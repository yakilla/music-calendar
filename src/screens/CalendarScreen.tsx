import { useLiveQuery } from 'dexie-react-hooks'
import { InstrumentLabel } from '../components/InstrumentLabel'
import { listLessons } from '../db/lessons'
import { listStudents } from '../db/students'
import { formatDay, formatTimeRange } from '../lib/dates'
import { DOUBLE_LESSON_MIN, STATUS_NAMES } from '../lib/lessons'

interface CalendarScreenProps {
  onOpenLesson: (id: number | 'new') => void
}

/** Пока простой список всех уроков. Месяц и список дня появятся на этапе 5. */
export function CalendarScreen({ onOpenLesson }: CalendarScreenProps) {
  const lessons = useLiveQuery(listLessons)
  const students = useLiveQuery(listStudents)
  const names = new Map(students?.map(({ id, name }) => [id, name]))

  return (
    <>
      <header className="screen-header">
        <h1>Календарь</h1>
        <button
          type="button"
          className="button button-primary button-add"
          aria-label="Добавить урок"
          onClick={() => onOpenLesson('new')}
        >
          +
        </button>
      </header>
      {lessons?.length === 0 && (
        <div className="empty">
          <p>Уроков нет</p>
          <button
            type="button"
            className="button button-primary"
            onClick={() => onOpenLesson('new')}
          >
            Добавить урок
          </button>
        </div>
      )}
      {lessons && students && lessons.length > 0 && (
        <ul className="list">
          {lessons.map(({ id, studentId, instrument, startsAt, durationMin, status }) => (
            <li key={id} className={status === 'cancelled' ? 'lesson-cancelled' : undefined}>
              <button type="button" className="list-item" onClick={() => onOpenLesson(id)}>
                <span className="lesson-info">
                  <span>{formatDay(startsAt)}</span>
                  <span className="list-item-name">
                    {formatTimeRange(startsAt, durationMin)} {names.get(studentId)}
                  </span>
                  <span className="lesson-details">
                    {STATUS_NAMES[status]}
                    {durationMin === DOUBLE_LESSON_MIN && ', 2 урока'}
                  </span>
                </span>
                <InstrumentLabel instrument={instrument} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
