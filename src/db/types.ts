export type Instrument = 'violin' | 'piano'

/** То, что преподаватель заполняет в карточке */
export interface StudentFields {
  name: string
  instrument: Instrument
  defaultPriceCents: number
  note: string
}

export interface Student extends StudentFields {
  id: number
  archived: boolean
  createdAt: string
  updatedAt: string
}

export type LessonStatus = 'planned' | 'done' | 'missed' | 'cancelled'

export type PaymentMethod = 'card' | 'cash'

/** То, что преподаватель заполняет на экране урока */
export interface LessonFields {
  studentId: number
  instrument: Instrument
  /** Местное время, YYYY-MM-DDTHH:mm */
  startsAt: string
  durationMin: number
  priceCents: number
  /** missed: ученик не пришёл, но урок нужно оплатить */
  status: LessonStatus
  paid: boolean
  paymentMethod: PaymentMethod | null
  homework: string
  note: string
}

export interface Lesson extends LessonFields {
  id: number
  createdAt: string
  updatedAt: string
}
