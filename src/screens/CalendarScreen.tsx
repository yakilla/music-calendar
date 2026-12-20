import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { InstrumentLabel } from '../components/InstrumentLabel'
import { LessonDetails } from '../components/LessonDetails'
import { MonthGrid } from '../components/MonthGrid'
import { UnmarkedPrompt } from '../components/UnmarkedPrompt'
import { getFirstRecordDate } from '../db/backup'
import { listMonthLessons, listUnmarkedLessons } from '../db/lessons'
import { listStudents } from '../db/students'
import type { Lesson } from '../db/types'
import { needsBackupReminder } from '../lib/backup'
import { addMonths, dayToSelect, groupByDay, monthOf } from '../lib/calendar'
import { formatDayShort, formatMonth, formatTimeRange } from '../lib/dates'
import { readLastBackup } from '../lib/lastBackup'
import { isUnmarked } from '../lib/lessons'

interface CalendarScreenProps {
  /** Местное время, YYYY-MM-DDTHH:mm */
  now: string
  today: string
  selectedDay: string
  onSelectDay: (day: string) => void
  onOpenLesson: (id: number | 'new') => void
  onOpenSettings: () => void
}

export function CalendarScreen(props: CalendarScreenProps) {
  const { now, today, selectedDay, onSelectDay, onOpenLesson, onOpenSettings } = props
  const month = monthOf(selectedDay)
  const loaded = useLiveQuery(
    async () => ({ month, lessons: await listMonthLessons(month) }),
    [month],
  )
  const students = useLiveQuery(listStudents)
  const unmarked = useLiveQuery(() => listUnmarkedLessons(now), [now])
  const firstUnmarked = unmarked?.[0]
  const [lastBackup] = useState(readLastBackup)
  const firstRecord = useLiveQuery(getFirstRecordDate) ?? null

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
      {firstUnmarked && (
        <button
          type="button"
          className="banner"
          onClick={() => onSelectDay(firstUnmarked.startsAt.slice(0, 10))}
        >
          <span>Не отмечено уроков: {unmarked.length}</span>
          <span aria-hidden="true">›</span>
        </button>
      )}
      {needsBackupReminder(lastBackup, firstRecord, now) && (
        <button type="button" className="banner" onClick={onOpenSettings}>
          <span>Пора сохранить копию записей</span>
          <span aria-hidden="true">›</span>
        </button>
      )}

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
        <DayLessons lessons={dayLessons} names={names} now={now} onOpen={onOpenLesson} />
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
  now: string
  onOpen: (id: number) => void
}

function DayLessons({ lessons, names, now, onOpen }: DayLessonsProps) {
  return (
    <ul className="list day-list">
      {lessons.map((lesson) => {
        const name = names.get(lesson.studentId) ?? ''
        return (
          <li
            key={lesson.id}
            className={lesson.status === 'cancelled' ? 'lesson-cancelled' : undefined}
          >
            <button type="button" className="list-item" onClick={() => onOpen(lesson.id)}>
              <span className="lesson-info">
                <span>{formatTimeRange(lesson.startsAt, lesson.durationMin)}</span>
                <span className="list-item-name lesson-name">{name}</span>
                <LessonDetails lesson={lesson} />
              </span>
              <InstrumentLabel instrument={lesson.instrument} />
            </button>
            {isUnmarked(lesson, now) && <UnmarkedPrompt lessonId={lesson.id} name={name} />}
          </li>
        )
      })}
    </ul>
  )
}
