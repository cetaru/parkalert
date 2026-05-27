import { defineStore } from 'pinia'

export const useAuthStore = defineStore('auth', () => {
  const pb = usePocketBase()

  const isAuthenticated = ref(pb.authStore.isValid)
  const currentUser = ref(pb.authStore.record)

  pb.authStore.onChange(() => {
    isAuthenticated.value = pb.authStore.isValid
    currentUser.value = pb.authStore.record
  })

  async function login(email: string, password: string) {
    await pb.collection('users').authWithPassword(email, password)
  }

  async function register(email: string, password: string, passwordConfirm: string) {
    await pb.collection('users').create({ email, password, passwordConfirm })
    await login(email, password)
  }

  function logout() {
    pb.authStore.clear()
  }

  async function refreshAuth() {
    if (pb.authStore.isValid) {
      await pb.collection('users').authRefresh()
    }
  }

  return { isAuthenticated, currentUser, login, register, logout, refreshAuth }
})
