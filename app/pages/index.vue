<script setup lang="ts">
import type { ParkingSpot } from '~/types'

const authStore = useAuthStore()
const parkingStore = useParkingStore()
const queueStore = useQueueStore()

const { coords, getCurrentPosition, startWatching } = useGeolocation()
const { spots, loadNearbySpots, publishSpot, reportFalseSpot, subscribeToSpots } = useParking()
const { activeEntry, timeLeft, joinQueue, leaveQueue, confirmMatch } = useSearchQueue()
const { activity, speed, accelMagnitudeVariance, confidence, start: startActivity } = useActivityDetection()
const { parkState, parkedCoords, start: startAutoParking } = useAutoParking()

const selectedSpot = ref<ParkingSpot | null>(null)
const publishLoading = ref(false)

onMounted(async () => {
  if (!authStore.isAuthenticated) {
    navigateTo('/auth/login')
    return
  }

  const pos = await getCurrentPosition()
  if (pos) {
    parkingStore.updateMapCenter(pos)
    await loadNearbySpots(pos)
    subscribeToSpots(pos, (updated) => parkingStore.setSpots(updated))
  }
  startWatching()
  startActivity()
  startAutoParking()

  // Limpia spots expirados del mapa cada 30s
  const expiryInterval = setInterval(() => {
    const now = new Date().toISOString()
    parkingStore.spots
      .filter(s => s.expires_at && s.expires_at < now)
      .forEach(s => {
        parkingStore.removeSpot(s.id)
        if (parkingStore.userSpot?.id === s.id) parkingStore.setUserSpot(null)
      })
  }, 30_000)

  onUnmounted(() => clearInterval(expiryInterval))
})

watch(spots, (s) => parkingStore.setSpots(s))
watch(activeEntry, (e) => queueStore.setEntry(e))

async function onPublishSpot() {
  if (!coords.value) return
  publishLoading.value = true
  const spot = await publishSpot(coords.value)
  if (spot) parkingStore.setUserSpot(spot)
  publishLoading.value = false
}

async function onStartSearch() {
  if (!coords.value) return
  await joinQueue(coords.value)
}

async function onConfirmMatch() {
  await confirmMatch()
}

async function onCancelSearch() {
  await leaveQueue()
  queueStore.clearEntry()
}

async function onReportSpot() {
  if (!selectedSpot.value) return
  await reportFalseSpot(selectedSpot.value.id)
  selectedSpot.value = null
}
</script>

<template>
  <div style="position: fixed; inset: 0;">
    <ParkingMap
      :center="parkingStore.mapCenter"
      :spots="parkingStore.spots"
      :user-location="coords"
      :user-spot="parkingStore.userSpot"
      @spot-click="selectedSpot = $event"
      @map-move="parkingStore.updateMapCenter($event)"
    />

    <div class="absolute bottom-6 left-4 right-4 flex gap-3">
      <button
        v-if="!queueStore.isSearching"
        class="flex-1 py-4 bg-blue-600 text-white rounded-2xl font-semibold shadow-lg hover:bg-blue-700 active:scale-95 transition"
        @click="onStartSearch"
      >
        Buscar lugar
      </button>
      <button
        v-else
        class="flex-1 py-4 bg-gray-200 text-gray-700 rounded-2xl font-semibold shadow-lg hover:bg-gray-300 active:scale-95 transition"
        @click="onCancelSearch"
      >
        Cancelar búsqueda
      </button>

      <button
        class="py-4 px-5 bg-green-500 text-white rounded-2xl font-semibold shadow-lg hover:bg-green-600 active:scale-95 transition disabled:opacity-50"
        :disabled="publishLoading"
        @click="onPublishSpot"
      >
        Libero lugar
      </button>
    </div>

    <SearchQueue
      :entry="activeEntry"
      :time-left="timeLeft"
      @confirm="onConfirmMatch"
      @cancel="onCancelSearch"
    />

    <!-- Activity indicator -->
    <div class="absolute top-4 left-4 flex flex-col gap-1 pointer-events-none">
      <div
        class="flex items-center gap-2 px-3 py-2 rounded-xl shadow-lg text-sm font-semibold"
        :class="{
          'bg-gray-700 text-white': activity === 'still',
          'bg-green-500 text-white': activity === 'walking',
          'bg-blue-600 text-white': activity === 'driving',
          'bg-gray-300 text-gray-600': activity === 'unknown',
        }"
      >
        <span>
          {{ activity === 'still' ? '🧍' : activity === 'walking' ? '🚶' : activity === 'driving' ? '🚗' : '❓' }}
        </span>
        <span class="capitalize">{{ activity }}</span>
        <span class="text-xs opacity-75">({{ confidence }})</span>
      </div>
      <div class="bg-black/50 text-white text-xs px-2 py-1 rounded-lg font-mono">
        GPS: {{ speed !== null ? (speed * 3.6).toFixed(1) + ' km/h' : 'n/a' }}
        · accel σ²: {{ accelMagnitudeVariance.toFixed(2) }}
      </div>
      <div
        class="flex items-center gap-2 px-3 py-2 rounded-xl shadow-lg text-sm font-semibold"
        :class="{
          'bg-gray-500 text-white': parkState === 'unknown',
          'bg-blue-600 text-white': parkState === 'driving',
          'bg-yellow-400 text-gray-900': parkState === 'possibly_parked',
          'bg-purple-600 text-white': parkState === 'parked',
        }"
      >
        <span>
          {{ parkState === 'driving' ? '🚗' : parkState === 'possibly_parked' ? '⏳' : parkState === 'parked' ? '🅿️' : '❓' }}
        </span>
        <span>{{ parkState === 'possibly_parked' ? 'posible parking...' : parkState }}</span>
      </div>
    </div>

    <div
      v-if="selectedSpot"
      class="absolute top-4 left-4 right-4 bg-white rounded-2xl shadow-xl p-4 flex items-center justify-between"
    >
      <div>
        <p class="font-semibold text-gray-900">Lugar disponible</p>
        <p class="text-sm text-gray-500">{{ selectedSpot.address || 'Sin dirección' }}</p>
      </div>
      <div class="flex gap-2">
        <button
          class="text-xs px-3 py-1 bg-red-100 text-red-600 rounded-lg hover:bg-red-200"
          @click="onReportSpot"
        >
          Falso
        </button>
        <button
          class="text-xs px-3 py-1 bg-gray-100 text-gray-500 rounded-lg hover:bg-gray-200"
          @click="selectedSpot = null"
        >
          ✕
        </button>
      </div>
    </div>
  </div>
</template>
