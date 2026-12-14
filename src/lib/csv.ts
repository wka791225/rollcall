import type { ImportPreview, RosterRow, Student } from '../types.ts'

const HEADERS = { code: '編號', name: '姓名', teamNumber: '隊伍號碼', teamName: '小隊名稱' }
const KEYS = ['code', 'name', 'teamNumber', 'teamName'] as const

export function parseCsv(text: string) {
  const rows: string[][] = [[]]
  let cell = ''
  let quoted = false
  const src = text.replace(/^﻿/, '')
  for (let i = 0; i < src.length; i++) {
    const c = src[i]
    if (quoted) {
      if (c !== '"') cell += c
      else if (src[i + 1] === '"') { cell += '"'; i++ }
      else quoted = false
    } else if (c === '"' && cell === '') quoted = true
    else if (c === ',') { rows.at(-1)!.push(cell); cell = '' }
    else if (c === '\n') { rows.at(-1)!.push(cell); cell = ''; rows.push([]) }
    else if (c !== '\r') cell += c
  }
  rows.at(-1)!.push(cell)
  return rows.filter((r) => r.some((v) => v.trim()))
}

// 名單欄位轉換
export function parseRoster(text: string): RosterRow[] {
  const [header = [], ...body] = parseCsv(text)
  const index = { code: 0, name: 0, teamNumber: 0, teamName: 0 }
  for (const key of KEYS) {
    const label = HEADERS[key]
    index[key] = header.findIndex((h) => h.trim() === label)
    if (index[key] < 0) throw new Error(`缺少欄位「${label}」`)
  }
  return body.map((cells, i) => {
    const row: RosterRow = { line: i + 2, code: '', name: '', teamNumber: '', teamName: '' }
    for (const key of KEYS) row[key] = (cells[index[key]] ?? '').trim()
    return row
  })
}

export function checkStudent({ code, name }: Pick<Student, 'code' | 'name'>) {
  if (!code || !name) return '編號與姓名必填'
  if (code.length > 20 || name.length > 50) return '編號上限 20 字、姓名上限 50 字'
  return ''
}

// 匯入分類：新增、重複、同編號不同名、錯誤
export function classifyImport(existing: Pick<Student, 'code' | 'name'>[], rows: RosterRow[]) {
  const result: ImportPreview = { fresh: [], duplicate: [], conflict: [], invalid: [] }
  const seen = existing.map((s) => ({ code: s.code, name: s.name }))
  for (const row of rows) {
    const error = checkStudent(row) || (!row.teamNumber || !row.teamName ? '隊伍號碼與小隊名稱必填' : '')
    if (error) { result.invalid.push({ ...row, error }); continue }
    const sameCode = seen.filter((s) => s.code === row.code)
    if (sameCode.some((s) => s.name === row.name)) result.duplicate.push(row)
    else if (sameCode.length) result.conflict.push({ ...row, otherName: sameCode[0].name })
    else result.fresh.push(row)
    seen.push({ code: row.code, name: row.name })
  }
  return result
}
