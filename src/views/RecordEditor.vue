<script setup lang="ts">
import { updateTime, cancelRecord } from '../services/attendanceService.ts'
import { confirmDialog } from '../lib/dialog.ts'
import { run } from '../lib/toast.ts'
import type { AttendanceRecord } from '../types.ts'

const props = defineProps<{ record: AttendanceRecord; title: string }>()
const emit = defineEmits<{ close: [] }>()
const time = ref(props.record.time)

async function save() {
  if (!(await confirmDialog(`將時間由 ${props.record.time} 改為 ${time.value}？`))) return
  if (await run(() => updateTime(props.record.id, time.value), '已修改')) emit('close')
}

async function cancel() {
  if (!(await confirmDialog('確定取消這筆點名紀錄？'))) return
  if (await run(() => cancelRecord(props.record.id), '已取消')) emit('close')
}
</script>

<template>
  <div class="overlay">
    <div class="modal">
      <h3>{{ title }}</h3>
      <label>點名時間<input v-model="time" type="time"></label>
      <div class="modal-actions">
        <button type="button" @click="emit('close')">關閉</button>
        <button type="button" class="btn-danger" @click="cancel">取消點名</button>
        <button type="button" class="btn-primary" :disabled="time === record.time" @click="save">儲存時間</button>
      </div>
    </div>
  </div>
</template>
