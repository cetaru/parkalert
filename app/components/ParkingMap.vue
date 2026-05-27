<script setup lang="ts">
import maplibregl from 'maplibre-gl'
import type { ParkingSpot, Coords } from '~/types'

const props = defineProps<{
  center: Coords
  spots: ParkingSpot[]
  userLocation?: Coords | null
  userSpot?: ParkingSpot | null
}>()

const emit = defineEmits<{
  (e: 'spotClick', spot: ParkingSpot): void
  (e: 'mapMove', coords: Coords): void
}>()

const mapContainer = ref<HTMLDivElement | null>(null)
let map: maplibregl.Map | null = null
const markers = new Map<string, maplibregl.Marker>()
let userMarker: maplibregl.Marker | null = null
let userSpotMarker: maplibregl.Marker | null = null
const config = useRuntimeConfig()

onMounted(async () => {
  if (!mapContainer.value) return

  await nextTick()

  map = new maplibregl.Map({
    container: mapContainer.value,
    style: config.public.mapTilesUrl,
    center: [props.center.lng, props.center.lat],
    zoom: 15,
  })

  map.addControl(new maplibregl.NavigationControl(), 'top-right')

  map.on('load', () => map?.resize())

  map.on('moveend', () => {
    if (!map) return
    const c = map.getCenter()
    emit('mapMove', { lat: c.lat, lng: c.lng })
  })

  syncMarkers(props.spots)
  if (props.userLocation) setUserMarker(props.userLocation)
  if (props.userSpot) setUserSpotMarker(props.userSpot)
})

onUnmounted(() => {
  markers.forEach((m) => m.remove())
  markers.clear()
  userMarker?.remove()
  userMarker = null
  userSpotMarker?.remove()
  userSpotMarker = null
  map?.remove()
  map = null
})

watch(() => props.spots, (newSpots) => syncMarkers(newSpots), { deep: true })

watch(() => props.center, (c) => {
  if (!map) return
  const curr = map.getCenter()
  if (Math.abs(curr.lat - c.lat) < 0.00001 && Math.abs(curr.lng - c.lng) < 0.00001) return
  map.flyTo({ center: [c.lng, c.lat], speed: 1.5 })
})

watch(() => props.userLocation, (loc) => {
  if (loc) setUserMarker(loc)
})

watch(() => props.userSpot, (spot) => {
  if (spot) setUserSpotMarker(spot)
  else {
    userSpotMarker?.remove()
    userSpotMarker = null
  }
})

function setUserSpotMarker(spot: ParkingSpot) {
  if (!map) return
  if (!userSpotMarker) {
    const el = document.createElement('div')
    el.className = 'w-10 h-10 rounded-full bg-orange-500 border-2 border-white shadow-xl cursor-pointer flex items-center justify-center text-white text-lg'
    el.textContent = '🅿'
    el.title = 'Tu lugar libre'
    userSpotMarker = new maplibregl.Marker({ element: el })
      .setLngLat([spot.lng, spot.lat])
      .addTo(map)
  } else {
    userSpotMarker.setLngLat([spot.lng, spot.lat])
  }
}

function setUserMarker(loc: Coords) {
  if (!map) return
  if (!userMarker) {
    const el = document.createElement('div')
    el.className = 'w-5 h-5 rounded-full bg-blue-500 border-2 border-white shadow-lg'
    el.style.cssText = 'position:relative'
    const pulse = document.createElement('div')
    pulse.className = 'absolute inset-0 rounded-full bg-blue-400 animate-ping opacity-75'
    el.appendChild(pulse)
    userMarker = new maplibregl.Marker({ element: el })
      .setLngLat([loc.lng, loc.lat])
      .addTo(map)
  } else {
    userMarker.setLngLat([loc.lng, loc.lat])
  }
}

function syncMarkers(spots: ParkingSpot[]) {
  const seen = new Set<string>()

  spots.forEach((spot) => {
    seen.add(spot.id)
    if (markers.has(spot.id)) return
    if (props.userSpot?.id === spot.id) return

    const el = document.createElement('div')
    el.className = 'w-8 h-8 rounded-full bg-green-500 border-2 border-white shadow-lg cursor-pointer flex items-center justify-center text-white text-xs font-bold'
    el.textContent = 'P'
    el.addEventListener('click', () => emit('spotClick', spot))

    const marker = new maplibregl.Marker({ element: el })
      .setLngLat([spot.lng, spot.lat])
      .addTo(map!)

    markers.set(spot.id, marker)
  })

  markers.forEach((marker, id) => {
    if (!seen.has(id)) {
      marker.remove()
      markers.delete(id)
    }
  })
}
</script>

<template>
  <div ref="mapContainer" style="position: absolute; inset: 0;" />
</template>
