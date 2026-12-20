import { useState } from 'react'
import { setLessonStatus } from '../db/lessons'
import type { LessonStatus } from '../db/types'
import { STATUS_NAMES } from '../lib/lessons'

const ANSWERS = ['done', 'missed', 'cancelled'] as const

/** Подсказка под прошедшим уроком. Нажатие сразу сохраняет статус. */
export function UnmarkedPrompt({ lessonId, name }: { lessonId: number; name: string }) {
  const [hasFailed, setHasFailed] = useState(false)

  async function mark(status: LessonStatus) {
    setHasFailed(false)
    try {
      await setLessonStatus(lessonId, status)
    } catch {
      setHasFailed(true)
    }
  }

  return (
    <div className="unmarked" role="group" aria-label={`Урок прошёл? ${name}`}>
      <span>Урок прошёл?</span>
      <div className="unmarked-answers">
        {ANSWERS.map((status) => (
          <button key={status} type="button" className="button" onClick={() => void mark(status)}>
            {STATUS_NAMES[status]}
          </button>
        ))}
      </div>
      {hasFailed && (
        <p className="error" role="alert">
          Не получилось сохранить. Попробуйте ещё раз.
        </p>
      )}
    </div>
  )
}
