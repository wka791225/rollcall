<script setup lang="ts">
import { useSessionStore } from '../stores/session.ts'
import { run } from '../lib/toast.ts'

const session = useSessionStore()
const account = ref('')
const password = ref('')

const submit = () => run(() => session.signIn(account.value, password.value))
</script>

<template>
  <main class="login-screen">
    <form class="card login-card" @submit.prevent="submit">
      <h1>學員點名系統</h1>
      <label>帳號<input v-model="account" autocomplete="username" required></label>
      <label>密碼<input v-model="password" type="password" autocomplete="current-password" required></label>
      <button type="submit" class="btn-primary w-full">登入</button>
      <small class="login-hint">
        <strong>示範帳號</strong>
        <span>管理員　admin / admin123</span>
        <span>工作人員　staff / staff123</span>
      </small>
    </form>
  </main>
</template>
