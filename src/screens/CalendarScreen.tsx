import { useLiveQuery } from 'dexie-react-hooks'
import { InstrumentLabel } from '../components/InstrumentLabel'
import { MonthGrid } from '../components/MonthGrid'
import { listMonthLessons } from '../db/lessons'
import { listStudents } from '../db/students'
import type { Lesson } from '../db/types'
import { addMonths, dayToSelect, groupByDay, monthOf } from '../lib/calendar'
import { formatDayShort, formatMonth, formatTimeRange } from '../lib/dates'
import { DOUBLE_LESSON_MIN, STATUS_NAMES } from '../lib/lessons'

interface CalendarScreenProps {
  today: string
  selectedDay: string
  onSelectDay: (day: string) => void
  onOpenLesson: (id: number | 'new') => void
}

export function CalendarScreen(props: CalendarScreenProps) {
  const { today, selectedDay, onSelectDay, onOpenLesson } = props
  const month = monthOf(selectedDay)
  const loaded = useLiveQuery(
    async () => ({ month, lessons: await listMonthLessons(month) }),
    [month],
  )
  const students = useLiveQuery(listStudents)

  // Сразу после перехода здесь ещё уроки прошлого месяца: «Уроков нет» писать рано
  const isReady = loaded?.month === month && students !== undefined
  const lessonsByDay = groupByDay(isReady ? loaded.lessons : [])
  const dayLessons = lessonsByDay.get(selectedDay) ?? []
  const names = new Map(students?.map(({ id, name }) => [id, name]))
  const showMonth = (count: number) => onSelectDay(dayToSelect(addMonths(month, count), today))

  return (
    <div className="calendar">
      <header className="screen-header">
        <h1>Календарь</h1>
        <button type="button" className="button" onClick={() => onSelectDay(today)}>
          Сегодня
        </button>
      </header>

      <div className="month-header">
        <button
          type="button"
          className="month-arrow"
          aria-label="Предыдущий месяц"
          onClick={() => showMonth(-1)}
        >
          ‹
        </button>
        <h2 aria-live="polite">{formatMonth(month)}</h2>
        <button
          type="button"
          className="month-arrow"
          aria-label="Следующий месяц"
          onClick={() => showMonth(1)}
        >
          ›
        </button>
      </div>
      <MonthGrid
        month={month}
        today={today}
        selectedDay={selectedDay}
        lessonsByDay={lessonsByDay}
        onSelect={onSelectDay}
      />

      <h2 className="day-title">{formatDayShort(selectedDay)}</h2>
      {isReady && dayLessons.length === 0 && (
        <div className="empty day-empty">
          <p>Уроков нет</p>
          <button type="button" className="button" onClick={() => onOpenLesson('new')}>
            Добавить урок
          </button>
        </div>
      )}
      {dayLessons.length > 0 && (
        <DayLessons lessons={dayLessons} names={names} onOpen={onOpenLesson} />
      )}

      <button
        type="button"
        className="button button-primary button-add button-add-floating"
        aria-label="Новый урок"
        onClick={() => onOpenLesson('new')}
      >
        +
      </button>
    </div>
  )
}

interface DayLessonsProps {
  lessons: Lesson[]
  names: ReadonlyMap<number, string>
  onOpen: (id: number) => void
}

function DayLessons({ lessons, names, onOpen }: DayLessonsProps) {
  return (
    <ul className="list day-list">
      {lessons.map(({ id, studentId, instrument, startsAt, durationMin, status }) => (
        <li key={id} className={status === 'cancelled' ? 'lesson-cancelled' : undefined}>
          <button type="button" className="list-item" onClick={() => onOpen(id)}>
            <span className="lesson-info">
              <span>{formatTimeRange(startsAt, durationMin)}</span>
              <span className="list-item-name lesson-name">{names.get(studentId)}</span>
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
  )
}
