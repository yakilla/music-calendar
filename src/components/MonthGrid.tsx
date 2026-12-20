import type { Lesson } from '../db/types'
import { dayDots, monthGrid } from '../lib/calendar'
import { formatDayShort } from '../lib/dates'
import { INSTRUMENT_NAMES } from './InstrumentLabel'

const WEEKDAYS = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс']

interface MonthGridProps {
  month: string
  today: string
  selectedDay: string
  lessonsByDay: ReadonlyMap<string, Lesson[]>
  onSelect: (day: string) => void
}

export function MonthGrid(props: MonthGridProps) {
  const { month, today, selectedDay, lessonsByDay, onSelect } = props
  return (
    <div className="month">
      {WEEKDAYS.map((name) => (
        <span key={name} className="weekday" aria-hidden="true">
          {name}
        </span>
      ))}
      {monthGrid(month).map((day, index) => {
        if (!day) return <span key={index} />
        const dots = dayDots(lessonsByDay.get(day) ?? [])
        const label = [formatDayShort(day), ...dots.map((dot) => INSTRUMENT_NAMES[dot])]
        return (
          <button
            key={index}
            type="button"
            className="day"
            aria-label={label.join(', ')}
            aria-current={day === today ? 'date' : undefined}
            aria-pressed={day === selectedDay}
            onClick={() => onSelect(day)}
          >
            <span className="day-number">{Number(day.slice(8))}</span>
            <span className="day-dots">
              {dots.map((dot) => (
                <span key={dot} className={`dot instrument-${dot}`} />
              ))}
            </span>
          </button>
        )
      })}
    </div>
  )
}
