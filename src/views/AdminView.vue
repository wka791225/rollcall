<script setup lang="ts">
import * as admin from '../services/adminService.ts'
import { parseRoster, classifyImport } from '../lib/csv.ts'
import { ITEM_LABELS, STATUS_LABELS } from '../lib/rules.ts'
import { addDays, WEEKDAYS } from '../lib/dates.ts'
import { confirmDialog } from '../lib/dialog.ts'
import { run } from '../lib/toast.ts'
import type { AttendanceRecord, ImportPreview, Project, ProjectInput } from '../types.ts'

const data = ref(admin.snapshot())
const refresh = () => (data.value = admin.snapshot())
const tab = ref('project')
const projectId = ref(data.value.projects[0]?.id ?? '')

const inProject = <T extends { projectId: string }>(list: T[]) => list.filter((x) => x.projectId === projectId.value)
const teams = computed(() => inProject(data.value.teams).filter((t) => t.active))
const students = computed(() => inProject(data.value.students).filter((s) => s.active))
const studentById = (id: string) => data.value.students.find((s) => s.id === id)!
const teamName = (id: string) => data.value.teams.find((t) => t.id === id)?.name ?? ''
const logValue = (v: string | null) => (v === 'leave' || v === 'absent' ? STATUS_LABELS[v] : v ?? '無')

async function submit(action: () => void, message = '已儲存') {
  const ok = await run(action, message)
  refresh()
  return ok
}

// 專案
const emptyProject = (): ProjectInput => ({ id: '', name: '', type: 'camp', dates: [], weekday: 6, startDate: '', endDate: '' })
const form = reactive(emptyProject())
const range = reactive({ from: '', to: '' })
const editProject = (p: Project) => Object.assign(form, emptyProject(), JSON.parse(JSON.stringify(p)))

function addRange() {
  if (!range.from) return
  const last = range.to || range.from
  for (let d = range.from, i = 0; d <= last && i < 60; d = addDays(d, 1), i++) {
    if (!form.dates.includes(d)) form.dates.push(d)
  }
  form.dates.sort()
}

async function saveProject() {
  if (await submit(() => admin.saveProject(form))) Object.assign(form, emptyProject())
}

// 小隊與學員
const team = reactive({ id: '', number: '', name: '' })
const student = reactive({ id: '', code: '', name: '', teamId: '' })
const clearTeam = () => Object.assign(team, { id: '', number: '', name: '' })
const clearStudent = () => Object.assign(student, { id: '', code: '', name: '', teamId: '' })

async function saveTeam() {
  if (await submit(() => admin.saveTeam({ ...team, projectId: projectId.value }))) clearTeam()
}

async function saveStudent() {
  if (student.id && !(await confirmDialog('確定修改這位學員？'))) return
  if (await submit(() => admin.saveStudent({ ...student, projectId: projectId.value }))) clearStudent()
}

async function remove(label: string, action: () => void) {
  if (await confirmDialog(`確定刪除「${label}」？過去的點名紀錄會保留。`)) await submit(action, '已刪除')
}

// 匯入
const preview = ref<ImportPreview | null>(null)
const choice = reactive({ overwrite: false, conflict: false })

async function readFile(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file) return
  await run(async () => {
    if (file.size > 1_000_000) throw new Error('檔案超過 1 MB')
    const bytes = await file.arrayBuffer()
    let text: string
    try {
      text = new TextDecoder('utf-8', { fatal: true }).decode(bytes)
    } catch {
      text = new TextDecoder('big5').decode(bytes)
    }
    preview.value = classifyImport(students.value, parseRoster(text))
    Object.assign(choice, { overwrite: false, conflict: false })
  })
}

async function confirmImport() {
  const p = preview.value!
  const rows = [...p.fresh, ...(choice.overwrite ? p.duplicate : []), ...(choice.conflict ? p.conflict : [])]
  if (await submit(() => admin.importStudents(projectId.value, rows, choice.overwrite), `已匯入 ${rows.length} 筆`)) preview.value = null
}

watch(projectId, () => {
  preview.value = null
  clearTeam()
  clearStudent()
})

// 紀錄
const filter = reactive({ date: '', teamId: '', name: '' })
const editing = ref<{ record: AttendanceRecord; title: string } | null>(null)
const editRecord = (r: AttendanceRecord) => (editing.value = { record: r, title: `${studentById(r.studentId).name}・${ITEM_LABELS[r.item]}` })
const records = computed(() => inProject(data.value.records)
  .filter((r) => {
    const s = studentById(r.studentId)
    return (!filter.date || r.date === filter.date) && (!filter.teamId || s.teamId === filter.teamId) && s.name.includes(filter.name.trim())
  })
  .sort((a, b) => `${b.date}${b.time}`.localeCompare(`${a.date}${a.time}`)))
const logs = computed(() => inProject(data.value.logs).reverse())

function closeEditor() {
  editing.value = null
  refresh()
}
</script>

<template>
  <h2>後台管理</h2>
  <nav class="tabs" aria-label="後台功能">
    <button type="button" v-for="(label, key) in { project: '專案', team: '小隊', student: '學員與匯入', record: '點名紀錄' }" :key="key" :class="{ 'btn-primary': tab === key }" :aria-pressed="tab === key" @click="tab = key">{{ label }}</button>
  </nav>
  <label v-if="tab !== 'project'">專案
    <select v-model="projectId"><option v-for="p in data.projects" :key="p.id" :value="p.id">{{ p.name }}</option></select>
  </label>

  <template v-if="tab === 'project'">
    <ul>
      <li v-for="p in data.projects" :key="p.id" class="row">
        <div class="who"><strong>{{ p.name }}</strong><small>{{ p.type === 'camp' ? `營隊，共 ${p.dates.length} 天` : `每週${WEEKDAYS[p.weekday]}` }}</small></div>
        <button type="button" @click="editProject(p)">修改</button>
      </li>
    </ul>
    <form class="card" @submit.prevent="saveProject">
      <h3>{{ form.id ? '修改專案' : '新增專案' }}</h3>
      <label>名稱<input v-model="form.name" maxlength="50" required></label>
      <label>類型
        <select v-model="form.type" :disabled="!!form.id"><option value="camp">營隊活動</option><option value="weekly">固定週期活動</option></select>
      </label>
      <template v-if="form.type === 'camp'">
        <label>起日<input v-model="range.from" type="date"></label>
        <label>迄日（單日可不填）<input v-model="range.to" type="date"></label>
        <button type="button" @click="addRange">加入日期</button>
        <p>共 {{ form.dates.length }} 天（點日期可移除）</p>
        <button v-for="d in form.dates" :key="d" type="button" class="mr-1.5 mb-1.5" @click="form.dates.splice(form.dates.indexOf(d), 1)">{{ d }} ✕</button>
      </template>
      <template v-else>
        <label>上課星期<select v-model="form.weekday"><option v-for="(w, i) in WEEKDAYS" :key="i" :value="i">星期{{ w }}</option></select></label>
        <label>開始日期<input v-model="form.startDate" type="date"></label>
        <label>結束日期（長期活動不填）<input v-model="form.endDate" type="date"></label>
      </template>
      <div>
        <button type="submit" class="btn-primary">儲存</button>
        <button type="button" @click="Object.assign(form, emptyProject())">清空</button>
      </div>
    </form>
  </template>

  <template v-else-if="tab === 'team'">
    <ul>
      <li v-for="t in teams" :key="t.id" class="row">
        <div class="who"><strong>{{ t.number }}. {{ t.name }}</strong></div>
        <button type="button" @click="Object.assign(team, { id: t.id, number: t.number, name: t.name })">修改</button>
        <button type="button" class="btn-danger" @click="remove(t.name, () => admin.removeTeam(t.id))">刪除</button>
      </li>
    </ul>
    <form class="card" @submit.prevent="saveTeam">
      <h3>{{ team.id ? '修改小隊' : '新增小隊' }}</h3>
      <label>隊伍號碼<input v-model="team.number" maxlength="10" required></label>
      <label>小隊名稱<input v-model="team.name" maxlength="50" required></label>
      <button type="submit" class="btn-primary">儲存</button>
      <button type="button" @click="clearTeam">清空</button>
    </form>
  </template>

  <template v-else-if="tab === 'student'">
    <div class="card">
      <h3>匯入 CSV</h3>
      <p>欄位：編號、姓名、隊伍號碼、小隊名稱（第一列為標題）。隊伍號碼已存在時沿用現有小隊名稱。</p>
      <input type="file" accept=".csv" @change="readFile">
      <template v-if="preview">
        <p>新增 {{ preview.fresh.length }} 筆、重複 {{ preview.duplicate.length }} 筆、同編號不同名 {{ preview.conflict.length }} 筆、錯誤 {{ preview.invalid.length }} 筆</p>
        <template v-if="preview.duplicate.length">
          <p class="warn">重複（編號與姓名相同）：<span v-for="r in preview.duplicate" :key="r.line">第 {{ r.line }} 列 {{ r.code }} {{ r.name }}；</span></p>
          <label class="flex-row! items-center"><input v-model="choice.overwrite" type="checkbox">用新資料覆蓋重複者的小隊（不勾則保留舊資料）</label>
        </template>
        <template v-if="preview.conflict.length">
          <p class="warn">注意，編號相同但姓名不同：<span v-for="r in preview.conflict" :key="r.line">第 {{ r.line }} 列 {{ r.code }} {{ r.name }}（另一筆是 {{ r.otherName }}）；</span></p>
          <label class="flex-row! items-center"><input v-model="choice.conflict" type="checkbox">仍然匯入這些學員</label>
        </template>
        <p v-if="preview.invalid.length" class="warn">不會匯入：<span v-for="r in preview.invalid" :key="r.line">第 {{ r.line }} 列 {{ r.error }}；</span></p>
        <button type="button" class="btn-primary" @click="confirmImport">確認匯入</button>
        <button type="button" @click="preview = null">放棄</button>
      </template>
    </div>
    <ul>
      <li v-for="s in students" :key="s.id" class="row">
        <div class="who"><strong>{{ s.name }}</strong><small>{{ s.code }}・{{ teamName(s.teamId) }}</small></div>
        <button type="button" @click="Object.assign(student, { id: s.id, code: s.code, name: s.name, teamId: s.teamId })">修改</button>
        <button type="button" class="btn-danger" @click="remove(s.name, () => admin.removeStudent(s.id))">刪除</button>
      </li>
    </ul>
    <form class="card" @submit.prevent="saveStudent">
      <h3>{{ student.id ? '修改學員' : '新增學員' }}</h3>
      <label>編號<input v-model="student.code" maxlength="20" required></label>
      <label>姓名<input v-model="student.name" maxlength="50" required></label>
      <label>小隊<select v-model="student.teamId" required><option v-for="t in teams" :key="t.id" :value="t.id">{{ t.number }}. {{ t.name }}</option></select></label>
      <button type="submit" class="btn-primary">儲存</button>
      <button type="button" @click="clearStudent">清空</button>
    </form>
  </template>

  <template v-else>
    <div class="filters">
      <label>日期<input v-model="filter.date" type="date"></label>
      <label>小隊<select v-model="filter.teamId"><option value="">全部</option><option v-for="t in teams" :key="t.id" :value="t.id">{{ t.name }}</option></select></label>
      <label>姓名<input v-model="filter.name" type="search"></label>
    </div>
    <ul>
      <li v-for="r in records" :key="r.id" class="row">
        <div class="who"><strong>{{ studentById(r.studentId).name }}</strong><small>{{ r.date }} {{ r.time }}・{{ ITEM_LABELS[r.item] }}・{{ r.by }}</small></div>
        <button type="button" @click="editRecord(r)">修改</button>
      </li>
    </ul>
    <p v-if="!records.length" class="empty-state">沒有符合的紀錄。</p>
    <h3>操作紀錄</h3>
    <ul>
      <li v-for="l in logs" :key="l.id" class="row">
        <small>{{ new Date(l.at).toLocaleString('zh-TW') }}　{{ l.by }}　{{ l.action }}：{{ studentById(l.studentId).name }} {{ l.date }} {{ l.item ? ITEM_LABELS[l.item] : '' }}（{{ logValue(l.before) }} → {{ logValue(l.after) }}）</small>
      </li>
    </ul>
    <p v-if="!logs.length" class="empty-state">尚無修改或取消。</p>
  </template>

  <RecordEditor v-if="editing" v-bind="editing" @close="closeEditor" />
</template>
