import { addDays, weekdayOf } from './dates.ts'
import type { AttendanceRecord, CampProject, DayStatus, ItemKey, Project, StatusKey, Student } from '../types.ts'

export const ITEM_LABELS: Record<ItemKey, string> = {
  in: '早上報到',
  out: '下午簽退',
  allIn: '全體簽到',
  allOut: '全體簽退',
}

export const STATUS_LABELS: Record<StatusKey, string> = { leave: '請假', absent: '缺席' }

const sortedDates = (project: CampProject) => [...project.dates].sort()

// 當日點名項目
export function itemsFor(project: Project, date: string) {
  const items: ItemKey[] = ['in', 'out']
  if (project.type !== 'camp') return items
  const dates = sortedDates(project)
  if (date === dates[0]) items.push('allIn')
  if (date === dates.at(-1)) items.push('allOut')
  return items
}

export const dayNumber = (project: CampProject, date: string) => sortedDates(project).indexOf(date) + 1

export const endDateOf = (project: Project) =>
  project.type === 'camp' ? sortedDates(project).at(-1) : project.endDate || null

export function isOpen(project: Project, todayStr: string) {
  const end = endDateOf(project)
  return !end || end >= todayStr
}

export function isValidDate(project: Project, date: string) {
  if (!date) return false
  if (project.type === 'camp') return project.dates.includes(date)
  return date >= project.startDate && (!project.endDate || date <= project.endDate)
}

// 預設點名日期
export function defaultDate(project: Project, todayStr: string): string {
  if (project.type === 'camp') {
    const dates = sortedDates(project)
    return dates.includes(todayStr) ? todayStr : dates.find((d) => d > todayStr) ?? dates.at(-1)!
  }
  for (let i = 0; i < 7; i++) {
    const date = addDays(todayStr, -i)
    if (weekdayOf(date) === project.weekday && isValidDate(project, date)) return date
  }
  return isValidDate(project, todayStr) ? todayStr : project.startDate
}

export function progressOf(
  students: Pick<Student, 'id'>[],
  records: Pick<AttendanceRecord, 'studentId' | 'item'>[],
  statuses: Pick<DayStatus, 'studentId'>[],
  item: ItemKey,
) {
  const excused = new Set(statuses.map((s) => s.studentId))
  const done = new Set(records.filter((r) => r.item === item).map((r) => r.studentId))
  const expected = students.filter((s) => !excused.has(s.id))
  const finished = expected.filter((s) => done.has(s.id)).length
  return {
    total: students.length,
    excused: students.length - expected.length,
    done: finished,
    pending: expected.length - finished,
    percent: expected.length ? Math.round((finished / expected.length) * 100) : 0,
  }
}
