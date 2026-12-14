import { load } from './db.ts'
import type { SessionUser } from '../types.ts'

const SESSION = 'rollcall-poc-user'

export function currentUser(): SessionUser | null {
  const id = sessionStorage.getItem(SESSION)
  const user = load().users.find((u) => u.id === id)
  return user ? { id: user.id, name: user.name, role: user.role } : null
}

export function login(account: string, password: string): SessionUser {
  const user = load().users.find((u) => u.account === account.trim() && u.password === password)
  if (!user) throw new Error('帳號或密碼錯誤')
  sessionStorage.setItem(SESSION, user.id)
  return currentUser()!
}

export const logout = () => sessionStorage.removeItem(SESSION)
