import { registerPlugin } from '@capacitor/core'
import { LocalNotifications } from '@capacitor/local-notifications'
import type { BackgroundGeolocationPlugin } from '@capacitor-community/background-geolocation'
import type { Coords } from '~/types'
import { SPOT_TTL_MS } from '~/composables/useParking'

const BackgroundGeolocation = registerPlugin<BackgroundGeolocationPlugin>('BackgroundGeolocation')

export type ParkState = 'unknown' | 'driving' | 'possibly_parked' | 'parked'

const DRIVING_SPEED_MS = 4.0      // > ~14 km/h = driving
const PARK_CONFIRM_MS  = 120_000  // 2 min still after driving = parked
const MIN_DRIVE_BEFORE_PARK_MS = 30_000 // must have driven at least 30s before park counts

export function useAutoParking() {
  const parkState    = ref<ParkState>('unknown')
  const parkedCoords = ref<Coords | null>(null)

  let watcherId: string | null = null
  let parkTimer: ReturnType<typeof setTimeout> | null = null
  let lastDrivingAt = 0

  const pb           = usePocketBase()
  const parkingStore = useParkingStore()

  function clearParkTimer() {
    if (parkTimer) { clearTimeout(parkTimer); parkTimer = null }
  }

  async function autoPublishSpot(coords: Coords) {
    if (parkingStore.userSpot) return
    try {
      const spot = await pb.collection('parking_spots').create({
        lat: coords.lat,
        lng: coords.lng,
        address: '',
        status: 'available',
        expires_at: new Date(Date.now() + SPOT_TTL_MS).toISOString(),
      })
      parkingStore.setUserSpot(spot)
      await LocalNotifications.schedule({
        notifications: [{
          id: Date.now(),
          title: 'Trakit — Lugar liberado',
          body: 'Detectamos que saliste. Tu lugar fue publicado automáticamente.',
          schedule: { at: new Date(Date.now() + 200) },
        }],
      })
    } catch { /* silencio si falla */ }
  }

  function onLocation(speed: number | null, lat: number, lng: number) {
    if (speed === null) return
    const moving = speed > DRIVING_SPEED_MS

    switch (parkState.value) {
      case 'unknown':
        if (moving) {
          parkState.value = 'driving'
          lastDrivingAt = Date.now()
        }
        break

      case 'driving':
        if (moving) {
          lastDrivingAt = Date.now()
        } else {
          // Stop detected — only count as park if drove for at least MIN_DRIVE_BEFORE_PARK_MS
          if (Date.now() - lastDrivingAt >= MIN_DRIVE_BEFORE_PARK_MS) {
            parkState.value = 'possibly_parked'
            parkedCoords.value = { lat, lng }
            parkTimer = setTimeout(() => {
              if (parkState.value === 'possibly_parked') {
                parkState.value = 'parked'
              }
            }, PARK_CONFIRM_MS)
          }
        }
        break

      case 'possibly_parked':
        if (moving) {
          // False alarm (traffic light, etc.) — back to driving
          clearParkTimer()
          parkState.value = 'driving'
          lastDrivingAt = Date.now()
          parkedCoords.value = null
        }
        break

      case 'parked':
        if (moving) {
          clearParkTimer()
          const coords = parkedCoords.value
          parkState.value = 'driving'
          lastDrivingAt = Date.now()
          parkedCoords.value = null
          if (coords) autoPublishSpot(coords)
        }
        break
    }
  }

  async function start() {
    await LocalNotifications.requestPermissions()
    watcherId = await BackgroundGeolocation.addWatcher(
      {
        backgroundMessage: 'Monitoreando estacionamiento automático',
        backgroundTitle: 'Trakit',
        requestPermissions: true,
        stale: false,
        distanceFilter: 5,
      },
      (location, error) => {
        if (error || !location) return
        onLocation(location.speed, location.latitude, location.longitude)
      }
    )
  }

  async function stop() {
    clearParkTimer()
    if (watcherId) {
      await BackgroundGeolocation.removeWatcher({ id: watcherId })
      watcherId = null
    }
    parkState.value = 'unknown'
    parkedCoords.value = null
  }

  onUnmounted(() => stop())

  return { parkState, parkedCoords, start, stop }
}
