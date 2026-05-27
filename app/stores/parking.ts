import { defineStore } from 'pinia'
import type { ParkingSpot, Coords } from '~/types'

export const useParkingStore = defineStore('parking', () => {
  const spots = ref<ParkingSpot[]>([])
  const userSpot = ref<ParkingSpot | null>(null)
  const mapCenter = ref<Coords>({ lat: -38.9516, lng: -68.0591 }) // Neuquén centro

  function setSpots(newSpots: ParkingSpot[]) {
    spots.value = newSpots
  }

  function setUserSpot(spot: ParkingSpot | null) {
    userSpot.value = spot
  }

  function updateMapCenter(coords: Coords) {
    mapCenter.value = coords
  }

  function upsertSpot(spot: ParkingSpot) {
    const idx = spots.value.findIndex((s) => s.id === spot.id)
    if (idx >= 0) {
      spots.value[idx] = spot
    } else {
      spots.value.unshift(spot)
    }
  }

  function removeSpot(spotId: string) {
    spots.value = spots.value.filter((s) => s.id !== spotId)
  }

  return { spots, userSpot, mapCenter, setSpots, setUserSpot, updateMapCenter, upsertSpot, removeSpot }
})
