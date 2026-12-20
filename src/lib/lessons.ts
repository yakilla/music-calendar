import type {
  Instrument,
  Lesson,
  LessonFields,
  LessonStatus,
  PaymentMethod,
  Student,
} from '../db/types'
import { addMinutes } from './dates'
import { centsToEuros, parseEuros } from './money'

export const SINGLE_LESSON_MIN = 45
export const DOUBLE_LESSON_MIN = 90

export const STATUS_NAMES: Record<LessonStatus, string> = {
  planned: 'Запланирован',
  done: 'Проведён',
  missed: 'Не пришёл',
  cancelled: 'Отменён',
}

type LessonTime = Pick<Lesson, 'startsAt' | 'durationMin' | 'status'>

/** Пересекаются ли уроки. Встык можно, отменённый никому не мешает. */
export function lessonsOverlap(a: LessonTime, b: LessonTime): boolean {
  if (a.status === 'cancelled' || b.status === 'cancelled') return false
  return (
    a.startsAt < addMinutes(b.startsAt, b.durationMin) &&
    b.startsAt < addMinutes(a.startsAt, a.durationMin)
  )
}

/** Урок закончился, а что с ним стало, не отметили */
export function isUnmarked(lesson: LessonTime, now: string): boolean {
  return lesson.status === 'planned' && addMinutes(lesson.startsAt, lesson.durationMin) <= now
}

/** Урок в том виде, как его вводят */
export interface LessonForm {
  studentId: number | null
  instrument: Instrument | null
  date: string
  time: string
  durationMin: number
  price: string
  status: LessonStatus
  /** null: оплачен, но способ не записан */
  payment: PaymentMethod | 'unpaid' | null
  homework: string
  note: string
}

/** Что урок берёт из карточки ученика */
export type LessonStudent = Pick<Student, 'id' | 'instrument' | 'defaultPriceCents'>

export function newLessonForm(date: string): LessonForm {
  return {
    studentId: null,
    instrument: null,
    date,
    time: '',
    durationMin: SINGLE_LESSON_MIN,
    price: '',
    status: 'planned',
    payment: 'unpaid',
    homework: '',
    note: '',
  }
}

export function lessonToForm(lesson: Lesson): LessonForm {
  return {
    studentId: lesson.studentId,
    instrument: lesson.instrument,
    date: lesson.startsAt.slice(0, 10),
    time: lesson.startsAt.slice(11),
    durationMin: lesson.durationMin,
    price: centsToEuros(lesson.priceCents),
    status: lesson.status,
    payment: lesson.paid ? lesson.paymentMethod : 'unpaid',
    homework: lesson.homework,
    note: lesson.note,
  }
}

function usualPrice(student: LessonStudent, durationMin: number): string {
  return centsToEuros((student.defaultPriceCents * durationMin) / SINGLE_LESSON_MIN)
}

/** Цену, которая отличается от цены из карточки, исправили вручную: её не трогаем */
function isPriceCustom(form: LessonForm, student: LessonStudent | undefined): boolean {
  const price = form.price.trim()
  return price !== '' && !(student && price === usualPrice(student, form.durationMin))
}

/** Меняет ученика и подставляет его инструмент и цену, если их не исправили вручную */
export function chooseStudent(
  form: LessonForm,
  next: LessonStudent,
  previous: LessonStudent | undefined,
): LessonForm {
  const isInstrumentCustom = form.instrument !== null && form.instrument !== previous?.instrument
  return {
    ...form,
    studentId: next.id,
    instrument: isInstrumentCustom ? form.instrument : next.instrument,
    price: isPriceCustom(form, previous) ? form.price : usualPrice(next, form.durationMin),
  }
}

/** Меняет длительность и пересчитывает цену, если её не исправили вручную */
export function chooseDuration(
  form: LessonForm,
  durationMin: number,
  student: LessonStudent | undefined,
): LessonForm {
  const price =
    student && !isPriceCustom(form, student) ? usualPrice(student, durationMin) : form.price
  return { ...form, durationMin, price }
}

/** Начало урока; null, пока дата или время не введены */
export function formStartsAt({ date, time }: Pick<LessonForm, 'date' | 'time'>): string | null {
  return isDate(date) && isTime(time) ? `${date}T${time}` : null
}

const isDate = (text: string) => /^\d{4}-\d{2}-\d{2}$/.test(text)
const isTime = (text: string) => /^\d{2}:\d{2}$/.test(text)

export type LessonFormErrors = Partial<
  Record<'student' | 'instrument' | 'date' | 'time' | 'price', string>
>

export function checkLessonForm(
  form: LessonForm,
): { ok: true; fields: LessonFields } | { ok: false; errors: LessonFormErrors } {
  const { studentId, instrument, durationMin, status, payment } = form
  const startsAt = formStartsAt(form)
  const priceCents = parseEuros(form.price)

  if (studentId !== null && instrument && startsAt && priceCents !== null) {
    return {
      ok: true,
      fields: {
        studentId,
        instrument,
        startsAt,
        durationMin,
        priceCents,
        status,
        paid: payment !== 'unpaid',
        paymentMethod: payment === 'unpaid' ? null : payment,
        homework: form.homework.trim(),
        note: form.note.trim(),
      },
    }
  }

  const errors: LessonFormErrors = {}
  if (studentId === null) errors.student = 'Выберите ученика'
  if (!instrument) errors.instrument = 'Выберите инструмент'
  if (!isDate(form.date)) errors.date = 'Введите дату'
  if (!isTime(form.time)) errors.time = 'Введите время'
  if (priceCents === null) errors.price = 'Введите целое число евро, например 25'
  return { ok: false, errors }
}
