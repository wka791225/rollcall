import { currentUser, login, logout } from '../services/authService.ts'
import { network } from '../services/attendanceService.ts'
import type { Project } from '../types.ts'

// 登入者與目前頁面
export const useSessionStore = defineStore('session', () => {
  const user = ref(currentUser())
  const page = ref<'home' | 'sheet' | 'admin'>('home')
  const project = ref<Project | null>(null)
  const offline = ref(false)

  watch(offline, (value) => (network.offline = value))

  function signIn(account: string, password: string) {
    user.value = login(account, password)
  }

  function signOut() {
    logout()
    user.value = null
    page.value = 'home'
  }

  function openProject(selected: Project) {
    project.value = selected
    page.value = 'sheet'
  }

  return { user, page, project, offline, signIn, signOut, openProject }
})
