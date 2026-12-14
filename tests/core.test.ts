import test from 'node:test'
import assert from 'node:assert/strict'
import { itemsFor, isOpen, dayNumber, defaultDate, progressOf } from '../src/lib/rules.ts'
import type { CampProject, WeeklyProject } from '../src/types.ts'
import { parseRoster, classifyImport } from '../src/lib/csv.ts'

const camp: CampProject = { id: 'c', name: '營隊', type: 'camp', dates: ['2026-12-18', '2026-12-14', '2026-12-16'] }
const weekly: WeeklyProject = { id: 'w', name: '課程', type: 'weekly', weekday: 6, startDate: '2026-09-05', endDate: null }

test('營隊首末日多一個全體項目', () => {
  assert.deepEqual(itemsFor(camp, '2026-12-14'), ['in', 'out', 'allIn'])
  assert.deepEqual(itemsFor(camp, '2026-12-16'), ['in', 'out'])
  assert.deepEqual(itemsFor(camp, '2026-12-18'), ['in', 'out', 'allOut'])
})

test('固定課程只有兩項', () => {
  assert.deepEqual(itemsFor(weekly, '2026-09-05'), ['in', 'out'])
})

test('跳日營隊的天數與結束判斷', () => {
  assert.equal(dayNumber(camp, '2026-12-16'), 2)
  assert.equal(isOpen(camp, '2026-12-18'), true)
  assert.equal(isOpen(camp, '2026-12-19'), false)
  assert.equal(isOpen(weekly, '2030-01-01'), true)
})

test('固定課程預設最近一個上課日', () => {
  assert.equal(defaultDate(weekly, '2026-12-14'), '2026-12-12')
})

test('請假者不列入應到人數', () => {
  const p = progressOf([{ id: '1' }, { id: '2' }, { id: '3' }], [{ studentId: '1', item: 'in' }], [{ studentId: '3' }], 'in')
  assert.deepEqual(p, { total: 3, excused: 1, done: 1, pending: 1, percent: 50 })
})

test('匯入分類', () => {
  const rows = parseRoster('﻿編號,姓名,隊伍號碼,小隊名稱\nA1,王小明,1,老鷹\nA1,李小華,1,老鷹\nA2,"陳,大文",2,獅子\n,無編號,1,老鷹\n')
  const result = classifyImport([{ code: 'A1', name: '王小明' }], rows)
  assert.equal(result.duplicate.length, 1)
  assert.equal(result.conflict[0].name, '李小華')
  assert.equal(result.fresh[0].name, '陳,大文')
  assert.equal(result.invalid.length, 1)
})

test('缺欄位時拒絕', () => {
  assert.throws(() => parseRoster('姓名\n王小明'), /缺少欄位/)
})
