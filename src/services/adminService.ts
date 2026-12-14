import { load, save, newId } from './db.ts'
import { currentUser } from './authService.ts'
import { checkStudent } from '../lib/csv.ts'
import type { Database, Project, ProjectInput, RosterRow, Student, Team } from '../types.ts'

function mutate(change: (data: Database) => void) {
  if (currentUser()?.role !== 'admin') throw new Error('需要管理員權限')
  const data = load()
  change(data)
  save(data)
}

const required = (value: string, label: string, max = 50) => {
  const text = String(value ?? '').trim()
  if (!text) throw new Error(`${label}必填`)
  if (text.length > max) throw new Error(`${label}上限 ${max} 字`)
  return text
}

export const snapshot = () => load()

export function saveProject(input: ProjectInput) {
  mutate((data) => {
    const base = { id: input.id || newId(), name: required(input.name, '名稱') }
    let project: Project
    if (input.type === 'camp') {
      if (!input.dates.length) throw new Error('請至少加入一個活動日期')
      project = { ...base, type: 'camp', dates: [...new Set(input.dates)].sort() }
    } else {
      if (!input.startDate) throw new Error('開始日期必填')
      if (input.endDate && input.endDate < input.startDate) throw new Error('結束日期不可早於開始日期')
      project = { ...base, type: 'weekly', weekday: Number(input.weekday), startDate: input.startDate, endDate: input.endDate || null }
    }
    const i = data.projects.findIndex((p) => p.id === project.id)
    if (i < 0) data.projects.push(project)
    else data.projects[i] = project
  })
}

export function saveTeam(input: Omit<Team, 'active'>) {
  mutate((data) => {
    const team = { id: input.id || newId(), projectId: input.projectId, number: required(input.number, '隊伍號碼', 10), name: required(input.name, '小隊名稱'), active: true }
    const clash = data.teams.some((t) => t.active && t.projectId === team.projectId && t.id !== team.id && t.number === team.number)
    if (clash) throw new Error('隊伍號碼已使用')
    const i = data.teams.findIndex((t) => t.id === team.id)
    if (i < 0) data.teams.push(team)
    else data.teams[i] = team
  })
}

export function removeTeam(id: string) {
  mutate((data) => {
    if (data.students.some((s) => s.active && s.teamId === id)) throw new Error('小隊內還有學員，請先移到其他小隊')
    data.teams.find((t) => t.id === id)!.active = false
  })
}

export function saveStudent(input: Omit<Student, 'active'>) {
  mutate((data) => {
    const code = String(input.code ?? '').trim()
    const name = String(input.name ?? '').trim()
    const error = checkStudent({ code, name })
    if (error) throw new Error(error)
    if (!input.teamId) throw new Error('請選擇小隊')
    const student = { id: input.id || newId(), projectId: input.projectId, code, name, teamId: input.teamId, active: true }
    const clash = data.students.some((s) => s.active && s.projectId === student.projectId && s.id !== student.id && s.code === code && s.name === name)
    if (clash) throw new Error('已有相同編號與姓名的學員')
    const i = data.students.findIndex((s) => s.id === student.id)
    if (i < 0) data.students.push(student)
    else data.students[i] = student
  })
}

export function removeStudent(id: string) {
  mutate((data) => { data.students.find((s) => s.id === id)!.active = false })
}

export function importStudents(projectId: string, rows: RosterRow[], overwrite: boolean) {
  mutate((data) => {
    for (const row of rows) {
      let team = data.teams.find((t) => t.active && t.projectId === projectId && t.number === row.teamNumber)
      if (!team) {
        team = { id: newId(), projectId, number: row.teamNumber, name: row.teamName, active: true }
        data.teams.push(team)
      }
      const found = data.students.find((s) => s.active && s.projectId === projectId && s.code === row.code && s.name === row.name)
      if (!found) data.students.push({ id: newId(), projectId, code: row.code, name: row.name, teamId: team.id, active: true })
      else if (overwrite) found.teamId = team.id
    }
  })
}
