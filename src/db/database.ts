import { Dexie, type EntityTable } from 'dexie'
import type { Lesson, Student } from './types'

// Имя не менять: записи на телефоне станут недоступны
export const db = new Dexie('music-calendar') as Dexie & {
  students: EntityTable<Student, 'id'>
  lessons: EntityTable<Lesson, 'id'>
}

// Выпущенную версию не менять. Новая структура: db.version(2) с переносом данных и тестом.
// Здесь перечислены только поля, по которым ищет база, а не все поля записи.
db.version(1).stores({
  students: '++id',
  lessons: '++id, studentId, startsAt',
})
