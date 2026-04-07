import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import {
  login as apiLogin,
  register as apiRegister,
  getCurrentUser,
  setAuthToken,
  getAuthToken,
  type AuthUser,
} from '@/config/api'

export const useAuthStore = defineStore('auth', () => {
  const user = ref<AuthUser | null>(null)
  const loading = ref(false)
  const initialized = ref(false)

  const isLoggedIn = computed(() => !!user.value)
  const isAdmin = computed(() => user.value?.role === 'admin')
  const isOperator = computed(() => user.value?.role === 'operator' || user.value?.role === 'admin')
  const canEdit = computed(() => isOperator.value)

  async function initialize() {
    if (initialized.value) return

    const token = getAuthToken()
    if (!token) {
      initialized.value = true
      return
    }

    loading.value = true
    try {
      const response = await getCurrentUser()
      user.value = response.user
    } catch (error) {
      console.error('Failed to get current user:', error)
      setAuthToken(null)
    } finally {
      loading.value = false
      initialized.value = true
    }
  }

  async function login(username: string, password: string) {
    loading.value = true
    try {
      const response = await apiLogin(username, password)
      setAuthToken(response.token)
      user.value = response.user
      return response
    } finally {
      loading.value = false
    }
  }

  async function register(
    username: string,
    password: string,
    role?: 'admin' | 'operator' | 'viewer',
  ) {
    loading.value = true
    try {
      const response = await apiRegister(username, password, role)
      setAuthToken(response.token)
      user.value = response.user
      return response
    } finally {
      loading.value = false
    }
  }

  function logout() {
    setAuthToken(null)
    user.value = null
  }

  return {
    user,
    loading,
    initialized,
    isLoggedIn,
    isAdmin,
    isOperator,
    canEdit,
    initialize,
    login,
    register,
    logout,
  }
})
