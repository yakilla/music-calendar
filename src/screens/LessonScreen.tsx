import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useState, type FormEvent } from 'react'
import { flushSync } from 'react-dom'
import { Choices, InstrumentChoices } from '../components/Choices'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { FieldError } from '../components/FieldError'
import { createLesson, deleteLesson, findOverlaps, getLesson, updateLesson } from '../db/lessons'
import { listStudents } from '../db/students'
import type { Lesson, Student } from '../db/types'
import { formatDay, formatTimeRange } from '../lib/dates'
import {
  checkLessonForm,
  chooseDuration,
  chooseStudent,
  DOUBLE_LESSON_MIN,
  formStartsAt,
  lessonToForm,
  newLessonForm,
  SINGLE_LESSON_MIN,
  STATUS_NAMES,
  type LessonForm,
  type LessonFormErrors,
  type LessonStudent,
} from '../lib/lessons'
import { PAYMENT_METHOD_NAMES } from '../lib/payments'
import { sortByName } from '../lib/students'
import { useCardAction, type CardActions } from '../useCardAction'

const DURATIONS = [
  { value: SINGLE_LESSON_MIN, label: '1 урок' },
  { value: DOUBLE_LESSON_MIN, label: '2 урока' },
]
const STATUSES = (['planned', 'done', 'missed', 'cancelled'] as const).map((value) => ({
  value,
  label: STATUS_NAMES[value],
}))
const PAYMENTS = [
  { value: 'unpaid', label: 'Не оплачен' },
  { value: 'card', label: PAYMENT_METHOD_NAMES.card },
  { value: 'cash', label: PAYMENT_METHOD_NAMES.cash },
] as const

interface LessonActions extends CardActions {
  /** Дата нового урока: день, выбранный в календаре */
  defaultDate: string
  /** Сообщает календарю, на какой день записан урок */
  onSaved: (date: string) => void
  /** Открыть карточку нового ученика поверх урока */
  onNewStudent: (onCreated: (student: LessonStudent) => void) => void
}

interface LessonScreenProps extends LessonActions {
  id: number | 'new'
  /** Куда возвращает кнопка «Назад» */
  backLabel: string
}

export function LessonScreen({ id, backLabel, ...actions }: LessonScreenProps) {
  const lesson = useLiveQuery(() => (id === 'new' ? null : getLesson(id)), [id])
  const students = useLiveQuery(listStudents)
  const isReady = id === 'new' || lesson

  return (
    <>
      <button
        type="button"
        className="back-button"
        onClick={() => actions.guard(actions.onClose)}
      >
        ‹ {backLabel}
      </button>
      <h1>{id === 'new' ? 'Новый урок' : 'Урок'}</h1>
      {id !== 'new' && lesson === null && <p>Урок не найден</p>}
      {isReady && students && (
        <LessonEditor lesson={lesson ?? null} students={students} {...actions} />
      )}
    </>
  )
}

interface LessonEditorProps extends LessonActions {
  /** null для нового урока */
  lesson: Lesson | null
  students: Student[]
}

function LessonEditor(props: LessonEditorProps) {
  const { lesson, students, defaultDate, onSaved, onNewStudent, onClose, onUnsavedChange } = props
  const [initialForm] = useState(() =>
    lesson ? lessonToForm(lesson) : newLessonForm(defaultDate),
  )
  const [form, setForm] = useState(initialForm)
  // После первой неудачной попытки ошибки исчезают сразу, как поле заполнено
  const [showErrors, setShowErrors] = useState(false)
  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false)
  const { failure, runAndClose } = useCardAction(onClose)

  const checked = checkLessonForm(form)
  const errors: LessonFormErrors = showErrors && !checked.ok ? checked.errors : {}

  const findStudent = (id: number | null) => students.find((student) => student.id === id)
  const student = findStudent(form.studentId)
  // Ученик из архива виден, только если урок уже его
  const choosable = sortByName(
    students.filter(({ id, archived }) => !archived || id === form.studentId),
  )

  const isChanged = (Object.keys(form) as (keyof LessonForm)[]).some(
    (key) => form[key] !== initialForm[key],
  )

  useEffect(() => {
    onUnsavedChange(isChanged)
  }, [isChanged, onUnsavedChange])

  function change(changes: Partial<LessonForm>) {
    setForm((current) => ({ ...current, ...changes }))
  }

  function pickStudent(next: LessonStudent) {
    setForm((current) => chooseStudent(current, next, findStudent(current.studentId)))
  }

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    // Кнопка видна всегда, а поле с ошибкой может быть за краем экрана: показываем его
    flushSync(() => setShowErrors(!checked.ok))
    if (!checked.ok) {
      event.currentTarget.querySelector('.error')?.scrollIntoView({ block: 'center' })
      return
    }
    const { fields } = checked
    void runAndClose(
      async () => {
        await (lesson ? updateLesson(lesson.id, fields) : createLesson(fields))
        onSaved(fields.startsAt.slice(0, 10))
      },
      'Не получилось сохранить. Попробуйте ещё раз.',
    )
  }

  return (
    <form className="form" noValidate onSubmit={save}>
      <div className="field">
        <label className="field">
          Ученик
          <select
            className="input"
            aria-invalid={Boolean(errors.student)}
            value={form.studentId ?? ''}
            onChange={(event) => {
              const next = findStudent(Number(event.target.value))
              if (next) pickStudent(next)
            }}
          >
            <option value="" disabled>
              Выберите ученика
            </option>
            {choosable.map(({ id, name }) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </select>
          <FieldError text={errors.student} />
        </label>
        <button type="button" className="button" onClick={() => onNewStudent(pickStudent)}>
          Новый ученик
        </button>
      </div>

      <InstrumentChoices
        value={form.instrument}
        onChange={(instrument) => change({ instrument })}
        error={errors.instrument}
      />

      <div className="field-row">
        <label className="field">
          Дата
          <input
            type="date"
            className="input"
            aria-invalid={Boolean(errors.date)}
            value={form.date}
            onChange={(event) => change({ date: event.target.value })}
          />
          <FieldError text={errors.date} />
        </label>
        <label className="field">
          Начало
          <input
            type="time"
            className="input"
            aria-invalid={Boolean(errors.time)}
            value={form.time}
            onChange={(event) => change({ time: event.target.value })}
          />
          <FieldError text={errors.time} />
        </label>
      </div>

      <Choices
        legend="Длительность"
        options={DURATIONS}
        value={form.durationMin}
        onChange={(durationMin) =>
          setForm((current) => chooseDuration(current, durationMin, student))
        }
      />
      <OverlapWarning form={form} lessonId={lesson?.id} students={students} />

      <label className="field">
        Цена, €
        <input
          className="input"
          inputMode="numeric"
          autoComplete="off"
          aria-invalid={Boolean(errors.price)}
          value={form.price}
          onChange={(event) => change({ price: event.target.value })}
        />
        <FieldError text={errors.price} />
      </label>

      <Choices
        legend="Статус"
        options={STATUSES}
        value={form.status}
        onChange={(status) => change({ status })}
      />

      <Choices
        legend="Оплата"
        options={PAYMENTS}
        value={form.payment}
        onChange={(payment) => change({ payment })}
      />

      <label className="field">
        Домашнее задание
        <textarea
          className="input"
          rows={3}
          value={form.homework}
          onChange={(event) => change({ homework: event.target.value })}
        />
      </label>

      <label className="field">
        Заметка
        <textarea
          className="input"
          rows={4}
          value={form.note}
          onChange={(event) => change({ note: event.target.value })}
        />
      </label>

      <div className="save-bar">
        {failure && (
          <p className="error" role="alert">
            {failure}
          </p>
        )}
        <button type="submit" className="button button-primary">
          Сохранить
        </button>
      </div>
      {lesson && (
        <button
          type="button"
          className="button button-danger"
          onClick={() => setIsConfirmingDelete(true)}
        >
          Удалить
        </button>
      )}
      {lesson && isConfirmingDelete && (
        <ConfirmDialog
          title="Удалить урок?"
          text={`${findStudent(lesson.studentId)?.name ?? 'Урок'}, ${formatDay(lesson.startsAt)}, ${formatTimeRange(lesson.startsAt, lesson.durationMin)}. Запись удалится навсегда. Если урок не состоялся, лучше выбрать статус «Отменён».`}
          confirmLabel="Удалить"
          cancelLabel="Не удалять"
          onCancel={() => setIsConfirmingDelete(false)}
          onConfirm={() => {
            setIsConfirmingDelete(false)
            void runAndClose(
              () => deleteLesson(lesson.id),
              'Не получилось удалить. Попробуйте ещё раз.',
            )
          }}
        />
      )}
    </form>
  )
}

interface OverlapWarningProps {
  form: LessonForm
  lessonId: number | undefined
  students: Student[]
}

/** Предупреждает о пересечении, но сохранить не мешает */
function OverlapWarning({ form, lessonId, students }: OverlapWarningProps) {
  const { durationMin, status } = form
  const startsAt = formStartsAt(form)
  const overlaps = useLiveQuery(
    () => (startsAt ? findOverlaps({ startsAt, durationMin, status }, lessonId) : []),
    [startsAt, durationMin, status, lessonId],
  )

  return (
    <div role="status" className="overlap">
      {overlaps && overlaps.length > 0 && (
        <p className="warning">
          В это время уже есть урок:{' '}
          {overlaps
            .map((other) => {
              const name = students.find(({ id }) => id === other.studentId)?.name ?? ''
              return `${name} ${formatTimeRange(other.startsAt, other.durationMin)}`
            })
            .join(', ')}
        </p>
      )}
    </div>
  )
}
