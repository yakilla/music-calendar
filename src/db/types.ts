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

export interface Lesson {
  id: number
  studentId: number
  instrument: Instrument
  /** Местное время, YYYY-MM-DDTHH:mm */
  startsAt: string
  durationMin: number
  priceCents: number
  status: 'planned' | 'done' | 'cancelled'
  paid: boolean
  paymentMethod: 'card' | 'cash' | null
  homework: string
  note: string
  createdAt: string
  updatedAt: string
}
