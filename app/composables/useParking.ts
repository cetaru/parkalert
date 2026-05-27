import type { ParkingSpot, Coords } from '~/types'

export const SPOT_TTL_MS = 2 * 60 * 1000 // 2 minutos (igual que el hook de PB)

export function useParking() {
  const pb = usePocketBase()
  const spots = ref<ParkingSpot[]>([])
  const loading = ref(false)
  const error = ref<string | null>(null)

  async function loadNearbySpots(center: Coords, radiusKm = 1) {
    loading.value = true
    error.value = null
    try {
      const latDelta = radiusKm / 111
      const lngDelta = radiusKm / (111 * Math.cos((center.lat * Math.PI) / 180))

      const result = await pb.collection('parking_spots').getList<ParkingSpot>(1, 50, {
        filter: pb.filter(
          'status = "available" && expires_at >= {:now} && lat >= {:minLat} && lat <= {:maxLat} && lng >= {:minLng} && lng <= {:maxLng}',
          {
            now: new Date().toISOString(),
            minLat: center.lat - latDelta,
            maxLat: center.lat + latDelta,
            minLng: center.lng - lngDelta,
            maxLng: center.lng + lngDelta,
          }
        ),
        sort: '-created',
      })
      spots.value = result.items
    } catch (e: unknown) {
      error.value = e instanceof Error ? e.message : 'Error loading spots'
    } finally {
      loading.value = false
    }
  }

  async function publishSpot(coords: Coords, address = ''): Promise<ParkingSpot | null> {
    loading.value = true
    error.value = null
    try {
      const spot = await pb.collection('parking_spots').create<ParkingSpot>({
        lat: coords.lat,
        lng: coords.lng,
        address,
        status: 'available',
        expires_at: new Date(Date.now() + SPOT_TTL_MS).toISOString(),
      })
      return spot
    } catch (e: unknown) {
      error.value = e instanceof Error ? e.message : 'Error publishing spot'
      return null
    } finally {
      loading.value = false
    }
  }

  async function reportFalseSpot(spotId: string) {
    try {
      await pb.collection('spot_reports').create({ spot_id: spotId })
    } catch (e: unknown) {
      error.value = e instanceof Error ? e.message : 'Error reporting spot'
    }
  }

  function subscribeToSpots(center: Coords, onUpdate: (spots: ParkingSpot[]) => void) {
    pb.collection('parking_spots').subscribe<ParkingSpot>('*', () => {
      loadNearbySpots(center).then(() => onUpdate(spots.value))
    })
    return () => pb.collection('parking_spots').unsubscribe()
  }

  onUnmounted(() => {
    pb.collection('parking_spots').unsubscribe()
  })

  return { spots, loading, error, loadNearbySpots, publishSpot, reportFalseSpot, subscribeToSpots }
}
