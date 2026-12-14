<script setup lang="ts">
import { getSheet, checkIn, setStatus } from '../services/attendanceService.ts'
import { ITEM_LABELS, STATUS_LABELS, itemsFor, dayNumber, defaultDate, isValidDate, progressOf } from '../lib/rules.ts'
import { today, weekdayOf, WEEKDAYS } from '../lib/dates.ts'
import { run } from '../lib/toast.ts'
import type { AttendanceRecord, ItemKey, Project, Sheet, StatusKey, Student } from '../types.ts'

const props = defineProps<{ project: Project }>()
const date = ref(defaultDate(props.project, today()))
const item = ref<ItemKey>('in')
const teamId = ref('')
const keyword = ref('')
const sheet = ref<Sheet>({ teams: [], students: [], records: [], statuses: [] })
const busy = ref(new Set<string>())
const editing = ref<{ record: AttendanceRecord; title: string } | null>(null)

const valid = computed(() => isValidDate(props.project, date.value))
const items = computed(() => itemsFor(props.project, date.value))
const reload = async () => (sheet.value = await getSheet(props.project.id, date.value))

watch(date, () => {
  if (!items.value.includes(item.value)) item.value = 'in'
  reload()
}, { immediate: true })

const recordOf = (s: Student) => sheet.value.records.find((r) => r.studentId === s.id && r.item === item.value)
const statusOf = (s: Student) => sheet.value.statuses.find((x) => x.studentId === s.id)?.status ?? ''
const stateText = (s: Student) => {
  const status = statusOf(s)
  if (status) return STATUS_LABELS[status]
  const record = recordOf(s)
  return record ? `${record.time} 已完成` : '尚未點名'
}
const edit = (s: Student) => (editing.value = { record: recordOf(s)!, title: `${s.name}・${ITEM_LABELS[item.value]}` })

const groups = computed(() => {
  const q = keyword.value.trim()
  return sheet.value.teams
    .filter((t) => !teamId.value || t.id === teamId.value)
    .sort((a, b) => a.number.localeCompare(b.number, 'zh-Hant', { numeric: true }))
    .map((team) => {
      const members = sheet.value.students.filter((s) => s.teamId === team.id)
      const shown = members.filter((s) => !q || s.name.includes(q) || s.code === q || team.number === q)
      return { team, shown, progress: progressOf(members, sheet.value.records, sheet.value.statuses, item.value) }
    })
    .filter((g) => !q || g.shown.length)
})

const total = computed(() => {
  const inScope = sheet.value.students.filter((s) => !teamId.value || s.teamId === teamId.value)
  return progressOf(inScope, sheet.value.records, sheet.value.statuses, item.value)
})

async function press(student: Student) {
  busy.value.add(student.id)
  await run(() => checkIn(props.project.id, student.id, date.value, item.value), `${student.name} ${ITEM_LABELS[item.value]}送出成功`)
  await reload()
  busy.value.delete(student.id)
}

async function mark(student: Student, event: Event) {
  const select = event.target as HTMLSelectElement
  await run(() => setStatus(props.project.id, student.id, date.value, select.value as StatusKey | ''), '已更新')
  await reload()
  select.value = statusOf(student)
}

async function closeEditor() {
  editing.value = null
  await reload()
}
</script>

<template>
  <h2>{{ project.name }}</h2>
  <div class="filters">
    <label v-if="project.type === 'camp'">活動日期
      <select v-model="date">
        <option v-for="d in project.dates" :key="d" :value="d">第 {{ dayNumber(project, d) }} 天 {{ d }}（{{ WEEKDAYS[weekdayOf(d)] }}）</option>
      </select>
    </label>
    <label v-else>上課日期（{{ date ? `星期${WEEKDAYS[weekdayOf(date)]}` : '未選擇' }}）
      <input v-model="date" type="date" :min="project.type === 'weekly' ? project.startDate : undefined" :max="project.type === 'weekly' ? project.endDate ?? undefined : undefined">
    </label>
    <label>小隊
      <select v-model="teamId">
        <option value="">全部小隊</option>
        <option v-for="t in sheet.teams" :key="t.id" :value="t.id">{{ t.number }}. {{ t.name }}</option>
      </select>
    </label>
    <label>搜尋<input v-model="keyword" type="search" placeholder="姓名、編號或隊伍號碼"></label>
  </div>

  <p v-if="!valid" class="warn">這個日期不在活動期間內。</p>
  <template v-else>
    <p v-if="project.type === 'weekly' && weekdayOf(date) !== project.weekday" class="warn">
      所選日期不是固定上課日（星期{{ WEEKDAYS[project.weekday] }}），請確認是否為補課。
    </p>
    <p v-if="date !== today()" class="warn">所選日期不是今天，點名時間會記為現在時刻，可再修改。</p>

    <nav class="tabs" aria-label="點名項目">
      <button type="button" v-for="key in items" :key="key" :class="{ 'btn-primary': item === key }" :aria-pressed="item === key" @click="item = key">{{ ITEM_LABELS[key] }}</button>
    </nav>
    <div class="progress-panel">
      <p class="progress-stats">
        <strong>完成 {{ total.percent }}%</strong>
        <span>已完成 {{ total.done }}</span>
        <span>尚未 {{ total.pending }}</span>
        <span>請假缺席 {{ total.excused }}</span>
        <span>總人數 {{ total.total }}</span>
      </p>
      <progress aria-label="點名完成進度" :value="total.percent" max="100"></progress>
    </div>

    <section v-for="{ team, shown, progress } in groups" :key="team.id">
      <h3>{{ team.number }}. {{ team.name }} <small>{{ progress.total }} 人，已完成 {{ progress.done }}</small></h3>
      <ul>
        <li v-for="s in shown" :key="s.id" class="row">
          <div class="who" :class="{ 'is-marked': recordOf(s) || statusOf(s) }">
            <strong>{{ s.name }}</strong>
            <small>{{ s.code }}・{{ team.name }}・{{ stateText(s) }}</small>
          </div>
          <select :value="statusOf(s)" :aria-label="`${s.name} 出缺狀態`" @change="mark(s, $event)">
            <option value="">正常</option>
            <option value="leave">請假</option>
            <option value="absent">缺席</option>
          </select>
          <button type="button" v-if="recordOf(s)" @click="edit(s)">修改</button>
          <button type="button" v-else class="btn-primary" :disabled="busy.has(s.id) || !!statusOf(s)" @click="press(s)">{{ ITEM_LABELS[item] }}</button>
        </li>
      </ul>
    </section>
    <p v-if="!groups.length" class="empty-state">找不到符合的學員。</p>
  </template>

  <RecordEditor v-if="editing" v-bind="editing" @close="closeEditor" />
</template>
