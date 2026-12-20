import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useState, type FormEvent } from 'react'
import { InstrumentChoices } from '../components/Choices'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { FieldError } from '../components/FieldError'
import { InstrumentLabel } from '../components/InstrumentLabel'
import { LessonDetails } from '../components/LessonDetails'
import {
  createStudent,
  deleteStudent,
  getStudentCard,
  setStudentArchived,
  updateStudent,
} from '../db/students'
import type { Lesson, Student } from '../db/types'
import { formatDay, formatTimeRange } from '../lib/dates'
import type { LessonStudent } from '../lib/lessons'
import { centsToEuros, formatEuros } from '../lib/money'
import { totalDebt } from '../lib/payments'
import { checkStudentForm, type StudentForm, type StudentFormErrors } from '../lib/students'
import { useCardAction, type CardActions } from '../useCardAction'

const EMPTY_FORM: StudentForm = { name: '', instrument: null, price: '', note: '' }

interface StudentCardScreenProps extends CardActions {
  id: number | 'new'
  /** Есть, когда ученика создают прямо из урока */
  onCreated?: (student: LessonStudent) => void
  onOpenLesson: (id: number) => void
}

export function StudentCardScreen(props: StudentCardScreenProps) {
  const { id, onCreated, onOpenLesson, ...actions } = props
  const card = useLiveQuery(() => (id === 'new' ? null : getStudentCard(id)), [id])
  const isReady = id === 'new' || card
  const debt = totalDebt(card?.lessons ?? [])

  return (
    <>
      <button
        type="button"
        className="back-button"
        onClick={() => actions.guard(actions.onClose)}
      >
        ‹ {onCreated ? 'Урок' : 'Ученики'}
      </button>
      <h1>{id === 'new' ? 'Новый ученик' : 'Карточка ученика'}</h1>
      {id !== 'new' && card === null && <p>Ученик не найден</p>}
      {card && (
        <p className={debt > 0 ? 'card-debt debt' : 'card-debt'}>
          {debt > 0 ? `Долг ${formatEuros(debt)}` : 'Долга нет'}
        </p>
      )}
      {isReady && (
        <StudentEditor
          student={card?.student ?? null}
          canDelete={card?.lessons.length === 0}
          onCreated={onCreated}
          {...actions}
        />
      )}
      {card && <LessonHistory lessons={card.lessons} onOpen={onOpenLesson} />}
    </>
  )
}

interface LessonHistoryProps {
  /** Новые сверху */
  lessons: Lesson[]
  onOpen: (id: number) => void
}

function LessonHistory({ lessons, onOpen }: LessonHistoryProps) {
  return (
    <section className="history">
      <h2>История уроков</h2>
      {lessons.length === 0 && <p>Уроков пока нет</p>}
      {lessons.length > 0 && (
        <ul className="list">
          {lessons.map((lesson) => (
            <li
              key={lesson.id}
              className={lesson.status === 'cancelled' ? 'lesson-cancelled' : undefined}
            >
              <button type="button" className="list-item" onClick={() => onOpen(lesson.id)}>
                <span className="lesson-info">
                  <span className="lesson-name">{formatDay(lesson.startsAt)}</span>
                  <span>
                    {formatTimeRange(lesson.startsAt, lesson.durationMin)},{' '}
                    {formatEuros(lesson.priceCents)}
                  </span>
                  <LessonDetails lesson={lesson} />
                </span>
                <InstrumentLabel instrument={lesson.instrument} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

function toForm(student: Student): StudentForm {
  return {
    name: student.name,
    instrument: student.instrument,
    price: centsToEuros(student.defaultPriceCents),
    note: student.note,
  }
}

interface StudentEditorProps extends CardActions {
  /** null для нового ученика */
  student: Student | null
  canDelete: boolean
  onCreated: ((student: LessonStudent) => void) | undefined
}

function StudentEditor(props: StudentEditorProps) {
  const { student, canDelete, onCreated, onClose, guard, onUnsavedChange } = props
  const [initialForm] = useState(() => (student ? toForm(student) : EMPTY_FORM))
  const [form, setForm] = useState(initialForm)
  const [errors, setErrors] = useState<StudentFormErrors>({})
  const { failure, runAndClose } = useCardAction(onClose)
  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false)

  const isChanged =
    form.name !== initialForm.name ||
    form.instrument !== initialForm.instrument ||
    form.price !== initialForm.price ||
    form.note !== initialForm.note

  useEffect(() => {
    onUnsavedChange(isChanged)
  }, [isChanged, onUnsavedChange])

  function change(changes: Partial<StudentForm>) {
    setForm((current) => ({ ...current, ...changes }))
  }

  function save(event: FormEvent) {
    event.preventDefault()
    const result = checkStudentForm(form)
    setErrors(result.ok ? {} : result.errors)
    if (!result.ok) return
    const { fields } = result
    void runAndClose(
      async () => {
        if (student) {
          await updateStudent(student.id, fields)
          return
        }
        const id = await createStudent(fields)
        onCreated?.({ ...fields, id })
      },
      'Не получилось сохранить. Попробуйте ещё раз.',
    )
  }

  function toggleArchived({ id, archived }: Student) {
    guard(() =>
      void runAndClose(
        () => setStudentArchived(id, !archived),
        'Не получилось изменить архив. Попробуйте ещё раз.',
      ),
    )
  }

  return (
    <form className="form" noValidate onSubmit={save}>
      <label className="field">
        Имя
        <input
          className="input"
          autoComplete="off"
          autoCapitalize="words"
          aria-invalid={Boolean(errors.name)}
          value={form.name}
          onChange={(event) => change({ name: event.target.value })}
        />
        <FieldError text={errors.name} />
      </label>

      <InstrumentChoices
        value={form.instrument}
        onChange={(instrument) => change({ instrument })}
        error={errors.instrument}
      />

      <label className="field">
        Цена за урок (45 минут), €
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

      <label className="field">
        Заметка
        <textarea
          className="input"
          rows={4}
          value={form.note}
          onChange={(event) => change({ note: event.target.value })}
        />
      </label>

      {failure && (
        <p className="error" role="alert">
          {failure}
        </p>
      )}
      <button type="submit" className="button button-primary">
        Сохранить
      </button>
      {student && (
        <button type="button" className="button" onClick={() => toggleArchived(student)}>
          {student.archived ? 'Вернуть из архива' : 'В архив'}
        </button>
      )}
      {student && canDelete && (
        <button
          type="button"
          className="button button-danger"
          onClick={() => setIsConfirmingDelete(true)}
        >
          Удалить
        </button>
      )}
      {student && isConfirmingDelete && (
        <ConfirmDialog
          title="Удалить ученика?"
          text={`${student.name}: карточка удалится навсегда.`}
          confirmLabel="Удалить"
          cancelLabel="Не удалять"
          onCancel={() => setIsConfirmingDelete(false)}
          onConfirm={() => {
            setIsConfirmingDelete(false)
            void runAndClose(
              () => deleteStudent(student.id),
              'Не получилось удалить. Попробуйте ещё раз.',
            )
          }}
        />
      )}
    </form>
  )
}
