import { load, save, newId } from './db.ts'
import { nowTime, today } from '../lib/dates.ts'
import { isOpen, isValidDate, itemsFor, ITEM_LABELS } from '../lib/rules.ts'
import { currentUser } from './authService.ts'
import type { Database, ItemKey, Log, SessionUser, Sheet, StatusKey } from '../types.ts'

export const network = { offline: false }

function mutate(change: (data: Database, user: SessionUser) => void) {
  if (network.offline) throw new Error('送出失敗，請確認網路後再按一次')
  const user = currentUser()
  if (!user) throw new Error('請重新登入')
  const data = load()
  change(data, user)
  save(data)
}

type Target = Pick<Log, 'projectId' | 'studentId' | 'date' | 'item'>

function addLog(data: Database, user: SessionUser, action: string, target: Target, before: string | null, after: string | null) {
  const { projectId, studentId, date, item } = target
  data.logs.push({ id: newId(), action, projectId, studentId, date, item, before, after, by: user.name, at: new Date().toISOString() })
}

const sameDay = (a: { studentId: string; date: string }, b: { studentId: string; date: string }) => a.studentId === b.studentId && a.date === b.date

export async function listOpenProjects() {
  return load().projects.filter((p) => isOpen(p, today()))
}

export async function getSheet(projectId: string, date: string): Promise<Sheet> {
  const data = load()
  const of = <T extends { projectId: string }>(list: T[]) => list.filter((x) => x.projectId === projectId)
  return {
    teams: of(data.teams).filter((t) => t.active),
    students: of(data.students).filter((s) => s.active),
    records: of(data.records).filter((r) => r.date === date),
    statuses: of(data.statuses).filter((s) => s.date === date),
  }
}

export async function checkIn(projectId: string, studentId: string, date: string, item: ItemKey) {
  return mutate((data, user) => {
    const project = data.projects.find((p) => p.id === projectId)
    const target = { projectId, studentId, date, item }
    if (!project || !isValidDate(project, date) || !itemsFor(project, date).includes(item)) throw new Error('這一天沒有此點名項目')
    if (data.statuses.some((s) => sameDay(s, target))) throw new Error('學員當天已標記請假或缺席')
    if (data.records.some((r) => sameDay(r, target) && r.item === item)) throw new Error(`已完成${ITEM_LABELS[item]}，不可重複點名`)
    data.records.push({ id: newId(), ...target, time: nowTime(), by: user.name })
  })
}

export async function updateTime(recordId: string, time: string) {
  return mutate((data, user) => {
    const record = data.records.find((r) => r.id === recordId)
    if (!record) throw new Error('紀錄已被取消')
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) throw new Error('請輸入正確時間')
    addLog(data, user, '修改時間', record, record.time, time)
    record.time = time
  })
}

export async function cancelRecord(recordId: string) {
  return mutate((data, user) => {
    const record = data.records.find((r) => r.id === recordId)
    if (!record) throw new Error('紀錄已被取消')
    addLog(data, user, '取消點名', record, record.time, null)
    data.records = data.records.filter((r) => r.id !== recordId)
  })
}

// 請假缺席，status 空字串代表取消
export async function setStatus(projectId: string, studentId: string, date: string, status: StatusKey | '') {
  return mutate((data, user) => {
    const target: Target = { projectId, studentId, date, item: null }
    if (status && data.records.some((r) => sameDay(r, target))) throw new Error('已有點名紀錄，請先取消')
    const before = data.statuses.find((s) => sameDay(s, target))?.status ?? null
    data.statuses = data.statuses.filter((s) => !sameDay(s, target))
    if (status) data.statuses.push({ projectId, studentId, date, status })
    addLog(data, user, '請假缺席', target, before, status || null)
  })
}
