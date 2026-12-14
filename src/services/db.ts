import { addDays, today, weekdayOf } from '../lib/dates.ts'
import type { Database, Project, Student, Team, User } from '../types.ts'

const KEY = 'rollcall-poc-v1'

export const newId = () => crypto.randomUUID()

// 示範資料
function seed(): Database {
  const t = today()
  const projects: Project[] = [
    { id: 'camp1', name: '冬令體驗營（示範）', type: 'camp', dates: [t, addDays(t, 1), addDays(t, 3)] },
    { id: 'week1', name: '社區棒球（示範）', type: 'weekly', weekday: 6, startDate: addDays(t, -90 - weekdayOf(t)), endDate: null },
  ]
  const teams: Team[] = []
  const students: Student[] = []
  const names = ['王小明', '陳小美', '林大同', '張可可', '李安安', '黃樂樂', '吳星星', '周果果']
  for (const p of projects) {
    ['老鷹隊', '獅子隊'].forEach((name, i) => teams.push({ id: `${p.id}-t${i + 1}`, projectId: p.id, number: String(i + 1), name, active: true }))
    names.forEach((name, i) => students.push({
      id: `${p.id}-s${i + 1}`, projectId: p.id, code: `A${String(i + 1).padStart(3, '0')}`, name, teamId: `${p.id}-t${(i % 2) + 1}`, active: true,
    }))
  }
  const users: User[] = [
    { id: 'u1', account: 'admin', password: 'admin123', name: '管理員', role: 'admin' },
    { id: 'u2', account: 'staff', password: 'staff123', name: '工作人員', role: 'staff' },
  ]
  return { users, projects, teams, students, records: [], statuses: [], logs: [] }
}

export function load(): Database {
  const raw = localStorage.getItem(KEY)
  if (raw) return JSON.parse(raw)
  const data = seed()
  save(data)
  return data
}

export function save(data: Database) {
  localStorage.setItem(KEY, JSON.stringify(data))
}
