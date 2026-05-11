import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import * as authApi from '../api/auth'
import type { AuthCredentials, PersistedAuth, User } from '../types/models'

const STORAGE_KEY = 'todo_auth'

function loadPersisted(): PersistedAuth | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as PersistedAuth
    if (!parsed.token || !parsed.user) return null
    return parsed
  } catch {
    return null
  }
}

export const useAuthStore = defineStore('auth', () => {
  const persisted = loadPersisted()
  const token = ref<string | null>(persisted?.token ?? null)
  const user = ref<User | null>(persisted?.user ?? null)

  const isAuthenticated = computed(() => token.value !== null)

  function persist() {
    if (token.value && user.value) {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ token: token.value, user: user.value } satisfies PersistedAuth),
      )
    } else {
      localStorage.removeItem(STORAGE_KEY)
    }
  }

  async function login(credentials: AuthCredentials) {
    const res = await authApi.login(credentials)
    token.value = res.token
    user.value = res.user
    persist()
  }

  async function register(credentials: AuthCredentials) {
    const res = await authApi.register(credentials)
    token.value = res.token
    user.value = res.user
    persist()
  }

  function clear() {
    token.value = null
    user.value = null
    persist()
  }

  async function logout() {
    try {
      await authApi.logout()
    } catch {
      // best-effort
    }
    clear()
  }

  return {
    token,
    user,
    isAuthenticated,
    login,
    register,
    logout,
    clear,
  }
})
