import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useState, type FormEvent } from 'react'
import { InstrumentChoices } from '../components/Choices'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { FieldError } from '../components/FieldError'
import {
  createStudent,
  deleteStudent,
  getStudentCard,
  setStudentArchived,
  updateStudent,
} from '../db/students'
import type { Student } from '../db/types'
import type { LessonStudent } from '../lib/lessons'
import { centsToEuros } from '../lib/money'
import { checkStudentForm, type StudentForm, type StudentFormErrors } from '../lib/students'
import { useCardAction, type CardActions } from '../useCardAction'

const EMPTY_FORM: StudentForm = { name: '', instrument: null, price: '', note: '' }

interface StudentCardScreenProps extends CardActions {
  id: number | 'new'
  /** Есть, когда ученика создают прямо из урока */
  onCreated?: (student: LessonStudent) => void
}

export function StudentCardScreen({ id, onCreated, ...actions }: StudentCardScreenProps) {
  const card = useLiveQuery(() => (id === 'new' ? null : getStudentCard(id)), [id])
  const isReady = id === 'new' || card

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
      {isReady && (
        <StudentEditor
          student={card?.student ?? null}
          canDelete={card?.canDelete ?? false}
          onCreated={onCreated}
          {...actions}
        />
      )}
    </>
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
