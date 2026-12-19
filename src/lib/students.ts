import type { Instrument, Student, StudentFields } from '../db/types'
import { parseEuros } from './money'

const byName = new Intl.Collator('ru', { sensitivity: 'base', numeric: true })

export function sortByName<T extends Pick<Student, 'name'>>(students: readonly T[]): T[] {
  return [...students].sort((a, b) => byName.compare(a.name, b.name))
}

/** Подходит ли имя под строку поиска */
export function matchesName(name: string, query: string): boolean {
  return name.toLowerCase().includes(query.trim().toLowerCase())
}

/** Карточка в том виде, как её вводят */
export interface StudentForm {
  name: string
  instrument: Instrument | null
  price: string
  note: string
}

export type StudentFormErrors = Partial<Record<'name' | 'instrument' | 'price', string>>

export function checkStudentForm(
  form: StudentForm,
): { ok: true; fields: StudentFields } | { ok: false; errors: StudentFormErrors } {
  const name = form.name.trim()
  const { instrument } = form
  const defaultPriceCents = parseEuros(form.price)

  if (name && instrument && defaultPriceCents !== null) {
    return { ok: true, fields: { name, instrument, defaultPriceCents, note: form.note.trim() } }
  }

  const errors: StudentFormErrors = {}
  if (!name) errors.name = 'Введите имя'
  if (!instrument) errors.instrument = 'Выберите инструмент'
  if (defaultPriceCents === null) errors.price = 'Введите целое число евро, например 25'
  return { ok: false, errors }
}
