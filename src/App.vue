<script setup lang="ts">
import { dialog, closeDialog } from './lib/dialog.ts'
import { toast } from './lib/toast.ts'
import { useSessionStore } from './stores/session.ts'

const session = useSessionStore()
const { user, page, project, offline } = storeToRefs(session)
</script>

<template>
  <LoginView v-if="!user" />
  <template v-else>
    <header class="app-header">
      <div class="header-inner">
        <nav class="header-nav" aria-label="主導覽">
          <button type="button" :aria-current="page === 'home' ? 'page' : undefined" @click="page = 'home'">活動首頁</button>
          <button type="button" v-if="user.role === 'admin'" :aria-current="page === 'admin' ? 'page' : undefined" @click="page = 'admin'">後台管理</button>
        </nav>
        <div class="header-tools">
          <label class="mb-0 flex-row items-center"><input v-model="offline" type="checkbox">模擬斷網</label>
          <span class="header-user">{{ user.name }}</span>
          <button type="button" @click="session.signOut()">登出</button>
        </div>
      </div>
    </header>
    <main class="app-main">
      <HomeView v-if="page === 'home'" />
      <AttendanceView v-else-if="page === 'sheet' && project" :project="project" />
      <AdminView v-else-if="user.role === 'admin'" />
    </main>
  </template>

  <div v-if="toast.text" class="toast" :class="toast.error ? 'bg-red-700' : 'bg-indigo-800'" role="status">{{ toast.text }}</div>
  <div v-if="dialog.open" class="overlay z-20">
    <div class="modal" role="alertdialog">
      <p class="mb-3">{{ dialog.message }}</p>
      <div class="modal-actions">
        <button type="button" @click="closeDialog(false)">返回</button>
        <button type="button" class="btn-primary" @click="closeDialog(true)">確認</button>
      </div>
    </div>
  </div>
</template>
