export type ItemKey = 'in' | 'out' | 'allIn' | 'allOut'
export type StatusKey = 'leave' | 'absent'
export type Role = 'admin' | 'staff'

export interface User { id: string; account: string; password: string; name: string; role: Role }
export type SessionUser = Pick<User, 'id' | 'name' | 'role'>

interface ProjectBase { id: string; name: string }
export interface CampProject extends ProjectBase { type: 'camp'; dates: string[] }
export interface WeeklyProject extends ProjectBase { type: 'weekly'; weekday: number; startDate: string; endDate: string | null }
export type Project = CampProject | WeeklyProject

export interface ProjectInput {
  id: string
  name: string
  type: Project['type']
  dates: string[]
  weekday: number
  startDate: string
  endDate: string | null
}

export interface Team { id: string; projectId: string; number: string; name: string; active: boolean }
export interface Student { id: string; projectId: string; code: string; name: string; teamId: string; active: boolean }
export interface AttendanceRecord { id: string; projectId: string; studentId: string; date: string; item: ItemKey; time: string; by: string }
export interface DayStatus { projectId: string; studentId: string; date: string; status: StatusKey }

export interface Log {
  id: string
  action: string
  projectId: string
  studentId: string
  date: string
  item: ItemKey | null
  before: string | null
  after: string | null
  by: string
  at: string
}

export interface Database {
  users: User[]
  projects: Project[]
  teams: Team[]
  students: Student[]
  records: AttendanceRecord[]
  statuses: DayStatus[]
  logs: Log[]
}

export interface Sheet { teams: Team[]; students: Student[]; records: AttendanceRecord[]; statuses: DayStatus[] }

export interface RosterRow { line: number; code: string; name: string; teamNumber: string; teamName: string }
export interface ImportPreview {
  fresh: RosterRow[]
  duplicate: RosterRow[]
  conflict: (RosterRow & { otherName: string })[]
  invalid: (RosterRow & { error: string })[]
}
