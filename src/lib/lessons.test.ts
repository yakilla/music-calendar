import { describe, expect, it } from 'vitest'
import {
  checkLessonForm,
  chooseDuration,
  chooseStudent,
  lessonsOverlap,
  newLessonForm,
  type LessonStudent,
} from './lessons'

const ANNA: LessonStudent = { id: 1, instrument: 'violin', defaultPriceCents: 2500 }
const BORIS: LessonStudent = { id: 2, instrument: 'piano', defaultPriceCents: 3000 }
const EMPTY = newLessonForm('2026-01-15')
const WITH_ANNA = chooseStudent(EMPTY, ANNA, undefined)

describe('пересечение уроков', () => {
  const at = (time: string, durationMin = 45, status: 'planned' | 'cancelled' = 'planned') => ({
    startsAt: `2026-01-15T${time}`,
    durationMin,
    status,
  })

  it.each([
    ['встык', at('10:00'), at('10:45'), false],
    ['на минуту', at('10:00'), at('10:44'), true],
    ['одно и то же время', at('10:00'), at('10:00'), true],
    ['второй час двойного урока', at('10:00', 90), at('10:45'), true],
    ['встык после двойного', at('10:00', 90), at('11:30'), false],
    ['короткий внутри двойного', at('10:00', 90), at('10:20'), true],
    ['отменённый', at('10:00', 45, 'cancelled'), at('10:00'), false],
  ])('%s', (_name, a, b, expected) => {
    expect(lessonsOverlap(a, b)).toBe(expected)
    expect(lessonsOverlap(b, a)).toBe(expected)
  })

  it('видно и через полночь', () => {
    const late = { startsAt: '2026-01-15T23:30', durationMin: 45, status: 'planned' } as const
    const early = { startsAt: '2026-01-16T00:00', durationMin: 45, status: 'planned' } as const
    expect(lessonsOverlap(late, early)).toBe(true)
  })
})

describe('подстановка из карточки ученика', () => {
  it('новый урок: 45 минут, запланирован, время пустое', () => {
    expect(EMPTY).toMatchObject({ durationMin: 45, status: 'planned', time: '' })
  })

  it('берёт инструмент и цену', () => {
    expect(WITH_ANNA).toMatchObject({ studentId: 1, instrument: 'violin', price: '25' })
  })

  it('при смене ученика берёт данные нового, двойной урок стоит вдвое', () => {
    const double = chooseDuration(WITH_ANNA, 90, ANNA)
    expect(chooseStudent(double, BORIS, ANNA)).toMatchObject({
      studentId: 2,
      instrument: 'piano',
      price: '60',
    })
  })

  it('исправленное вручную при смене ученика остаётся', () => {
    const edited = { ...WITH_ANNA, instrument: 'piano' as const, price: '20' }
    const third: LessonStudent = { id: 3, instrument: 'violin', defaultPriceCents: 4000 }
    expect(chooseStudent(edited, third, ANNA)).toMatchObject({ instrument: 'piano', price: '20' })
  })

  it('цена удваивается и возвращается обратно', () => {
    const double = chooseDuration(WITH_ANNA, 90, ANNA)
    expect(double).toMatchObject({ durationMin: 90, price: '50' })
    expect(chooseDuration(double, 45, ANNA)).toMatchObject({ durationMin: 45, price: '25' })
  })

  it('исправленная вручную цена при смене длительности не меняется', () => {
    expect(chooseDuration({ ...WITH_ANNA, price: '20' }, 90, ANNA).price).toBe('20')
  })
})

describe('проверка урока', () => {
  it('принимает заполненный', () => {
    expect(checkLessonForm({ ...WITH_ANNA, time: '17:30', note: ' ноты ' })).toEqual({
      ok: true,
      fields: {
        studentId: 1,
        instrument: 'violin',
        startsAt: '2026-01-15T17:30',
        durationMin: 45,
        priceCents: 2500,
        status: 'planned',
        note: 'ноты',
      },
    })
  })

  it('называет все незаполненные поля', () => {
    const result = checkLessonForm({ ...EMPTY, date: '' })
    expect(result.ok ? [] : Object.keys(result.errors)).toEqual([
      'student', 'instrument', 'date', 'time', 'price',
    ])
  })
})
