import { Geolocation } from '@capacitor/geolocation'
import type { Coords } from '~/types'

export function useGeolocation() {
  const coords = ref<Coords | null>(null)
  const error = ref<string | null>(null)
  const watching = ref(false)

  let watchId: string | null = null

  async function getCurrentPosition(): Promise<Coords | null> {
    try {
      const pos = await Geolocation.getCurrentPosition({ enableHighAccuracy: true })
      coords.value = { lat: pos.coords.latitude, lng: pos.coords.longitude }
      return coords.value
    } catch (e: unknown) {
      error.value = e instanceof Error ? e.message : 'Geolocation error'
      return null
    }
  }

  async function startWatching() {
    if (watching.value) return
    watching.value = true
    watchId = await Geolocation.watchPosition({ enableHighAccuracy: true }, (pos, err) => {
      if (err) {
        error.value = err.message
        return
      }
      if (pos) {
        coords.value = { lat: pos.coords.latitude, lng: pos.coords.longitude }
      }
    })
  }

  async function stopWatching() {
    if (watchId) {
      await Geolocation.clearWatch({ id: watchId })
      watchId = null
    }
    watching.value = false
  }

  onUnmounted(() => {
    stopWatching()
  })

  return { coords, error, watching, getCurrentPosition, startWatching, stopWatching }
}
