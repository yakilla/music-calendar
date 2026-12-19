import { describe, expect, it } from 'vitest'
import { checkStudentForm, matchesName, sortByName } from './students'

describe('список учеников', () => {
  it('идёт по русскому алфавиту, регистр не важен', () => {
    const names = ['Яна', 'жанна', 'Ёлка', 'Егор', 'Жора', 'Анна'].map((name) => ({ name }))
    expect(sortByName(names).map(({ name }) => name)).toEqual([
      'Анна', 'Егор', 'Ёлка', 'жанна', 'Жора', 'Яна',
    ])
  })

  it.each([
    ['анна', true],
    ['  ПЕТ ', true],
    ['', true],
    ['Борис', false],
  ])('поиск «%s» в «Анна Петрова»: %s', (query, expected) => {
    expect(matchesName('Анна Петрова', query)).toBe(expected)
  })
})

describe('карточка ученика', () => {
  it('принимает заполненную и убирает лишние пробелы', () => {
    expect(
      checkStudentForm({ name: ' Анна ', instrument: 'violin', price: '25', note: ' ноты ' }),
    ).toEqual({
      ok: true,
      fields: { name: 'Анна', instrument: 'violin', defaultPriceCents: 2500, note: 'ноты' },
    })
  })

  it('разрешает цену 0', () => {
    expect(checkStudentForm({ name: 'Анна', instrument: 'piano', price: '0', note: '' }).ok).toBe(
      true,
    )
  })

  it('называет все незаполненные поля', () => {
    const result = checkStudentForm({ name: '  ', instrument: null, price: '', note: '' })
    expect(result.ok ? [] : Object.keys(result.errors)).toEqual(['name', 'instrument', 'price'])
  })
})
