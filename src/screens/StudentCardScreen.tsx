import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { InstrumentLabel } from '../components/InstrumentLabel'
import {
  createStudent,
  deleteStudent,
  getStudentCard,
  setStudentArchived,
  updateStudent,
} from '../db/students'
import type { Instrument, Student } from '../db/types'
import { centsToEuros } from '../lib/money'
import { checkStudentForm, type StudentForm, type StudentFormErrors } from '../lib/students'

const INSTRUMENTS: readonly Instrument[] = ['violin', 'piano']
const EMPTY_FORM: StudentForm = { name: '', instrument: null, price: '', note: '' }

interface CardActions {
  /** Закрыть карточку без вопросов */
  onClose: () => void
  /** Выполнить действие, но сначала спросить о несохранённых изменениях */
  guard: (action: () => void) => void
  onUnsavedChange: (unsaved: boolean) => void
}

export function StudentCardScreen({ id, ...actions }: { id: number | 'new' } & CardActions) {
  const card = useLiveQuery(() => (id === 'new' ? null : getStudentCard(id)), [id])
  const isReady = id === 'new' || card

  return (
    <>
      <button
        type="button"
        className="back-button"
        onClick={() => actions.guard(actions.onClose)}
      >
        ‹ Ученики
      </button>
      <h1>{id === 'new' ? 'Новый ученик' : 'Карточка ученика'}</h1>
      {id !== 'new' && card === null && <p>Ученик не найден</p>}
      {isReady && (
        <StudentEditor
          student={card?.student ?? null}
          canDelete={card?.canDelete ?? false}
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
}

function StudentEditor(props: StudentEditorProps) {
  const { student, canDelete, onClose, guard, onUnsavedChange } = props
  const [initialForm] = useState(() => (student ? toForm(student) : EMPTY_FORM))
  const [form, setForm] = useState(initialForm)
  const [errors, setErrors] = useState<StudentFormErrors>({})
  const [failure, setFailure] = useState('')
  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false)
  // Защита от двойного нажатия: иначе новый ученик запишется дважды
  const isBusy = useRef(false)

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

  async function runAndClose(action: () => Promise<unknown>, failureText: string) {
    if (isBusy.current) return
    isBusy.current = true
    setFailure('')
    try {
      await action()
      onClose()
    } catch {
      setFailure(failureText)
    } finally {
      isBusy.current = false
    }
  }

  function save(event: FormEvent) {
    event.preventDefault()
    const result = checkStudentForm(form)
    setErrors(result.ok ? {} : result.errors)
    if (!result.ok) return
    void runAndClose(
      () => (student ? updateStudent(student.id, result.fields) : createStudent(result.fields)),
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

      <fieldset className="field">
        <legend>Инструмент</legend>
        <div className="choices">
          {INSTRUMENTS.map((instrument) => (
            <label key={instrument} className="choice">
              <input
                type="radio"
                name="instrument"
                checked={form.instrument === instrument}
                onChange={() => change({ instrument })}
              />
              <InstrumentLabel instrument={instrument} />
            </label>
          ))}
        </div>
        <FieldError text={errors.instrument} />
      </fieldset>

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

function FieldError({ text }: { text: string | undefined }) {
  return text ? (
    <span className="error" role="alert">
      {text}
    </span>
  ) : null
}
