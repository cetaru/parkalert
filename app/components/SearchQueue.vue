<script setup lang="ts">
import type { SearchQueueEntry } from '~/types'

defineProps<{
  entry: SearchQueueEntry | null
  timeLeft: number
}>()

const emit = defineEmits<{
  (e: 'confirm'): void
  (e: 'cancel'): void
}>()
</script>

<template>
  <div v-if="entry" class="absolute bottom-24 left-4 right-4 bg-white rounded-2xl shadow-xl p-4">
    <div v-if="entry.status === 'waiting'" class="flex items-center gap-3">
      <div class="w-3 h-3 rounded-full bg-blue-500 animate-pulse" />
      <span class="text-gray-700 font-medium">Buscando lugar...</span>
    </div>

    <div v-else-if="entry.status === 'matched'" class="space-y-3">
      <p class="font-semibold text-gray-900">¡Lugar encontrado cerca!</p>
      <div class="flex items-center justify-between">
        <span class="text-sm text-gray-500">Confirmá en</span>
        <span class="text-2xl font-bold" :class="timeLeft <= 5 ? 'text-red-500' : 'text-blue-600'">
          {{ timeLeft }}s
        </span>
      </div>
      <div class="flex gap-2">
        <button
          class="flex-1 py-3 bg-blue-600 text-white rounded-xl font-semibold hover:bg-blue-700 active:scale-95 transition"
          @click="emit('confirm')"
        >
          Confirmar
        </button>
        <button
          class="px-4 py-3 bg-gray-100 text-gray-600 rounded-xl hover:bg-gray-200 active:scale-95 transition"
          @click="emit('cancel')"
        >
          Cancelar
        </button>
      </div>
    </div>

    <div v-else-if="entry.status === 'confirmed'" class="flex items-center gap-3 text-green-600">
      <span class="text-xl">✓</span>
      <span class="font-medium">Lugar asignado — ¡a estacionar!</span>
    </div>
  </div>
</template>
