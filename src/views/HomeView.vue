<script setup lang="ts">
import type { Project } from '../types.ts'
import { useSessionStore } from '../stores/session.ts'
import { listOpenProjects } from '../services/attendanceService.ts'

const session = useSessionStore()
const projects = ref<Project[]>([])
onMounted(async () => (projects.value = await listOpenProjects()))
</script>

<template>
  <h2>選擇活動</h2>
  <p v-if="!projects.length" class="empty-state">目前沒有進行中的活動。</p>
  <div v-else class="project-grid">
    <button type="button" v-for="p in projects" :key="p.id" class="card project-card" @click="session.openProject(p)">
      <strong>{{ p.name }}</strong>
      <small class="project-type">{{ p.type === 'camp' ? '營隊活動' : '固定週期活動' }}</small>
    </button>
  </div>
</template>
