<script setup lang="ts">
const authStore = useAuthStore()

const email = ref('')
const password = ref('')
const isRegister = ref(false)
const passwordConfirm = ref('')
const error = ref<string | null>(null)
const loading = ref(false)

async function submit() {
  error.value = null
  loading.value = true
  try {
    if (isRegister.value) {
      await authStore.register(email.value, password.value, passwordConfirm.value)
    } else {
      await authStore.login(email.value, password.value)
    }
    navigateTo('/')
  } catch (e: unknown) {
    error.value = e instanceof Error ? e.message : 'Error de autenticación'
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="min-h-screen flex items-center justify-center bg-gray-50 px-4">
    <div class="w-full max-w-sm bg-white rounded-2xl shadow-lg p-6 space-y-5">
      <h1 class="text-2xl font-bold text-gray-900 text-center">ParkAlert</h1>
      <p class="text-sm text-gray-500 text-center">
        {{ isRegister ? 'Crear cuenta' : 'Iniciar sesión' }}
      </p>

      <form class="space-y-4" @submit.prevent="submit">
        <input
          v-model="email"
          type="email"
          placeholder="Email"
          required
          class="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        <input
          v-model="password"
          type="password"
          placeholder="Contraseña"
          required
          class="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        <input
          v-if="isRegister"
          v-model="passwordConfirm"
          type="password"
          placeholder="Confirmar contraseña"
          required
          class="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
        />

        <p v-if="error" class="text-sm text-red-500 text-center">{{ error }}</p>

        <button
          type="submit"
          :disabled="loading"
          class="w-full py-3 bg-blue-600 text-white rounded-xl font-semibold hover:bg-blue-700 active:scale-95 transition disabled:opacity-50"
        >
          {{ loading ? 'Cargando...' : isRegister ? 'Crear cuenta' : 'Entrar' }}
        </button>
      </form>

      <button
        class="w-full text-sm text-gray-500 hover:text-blue-600 transition"
        @click="isRegister = !isRegister"
      >
        {{ isRegister ? '¿Ya tenés cuenta? Iniciá sesión' : '¿No tenés cuenta? Registrate' }}
      </button>
    </div>
  </div>
</template>
