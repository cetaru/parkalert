import { Motion } from '@capacitor/motion'
import { Geolocation } from '@capacitor/geolocation'
import type { PluginListenerHandle } from '@capacitor/core'

export type ActivityType = 'still' | 'walking' | 'driving' | 'unknown'

const DRIVING_SPEED_MS = 4.0    // > ~14 km/h → driving
const WALKING_SPEED_MS = 0.5    // > ~1.8 km/h → possibly walking
const ACCEL_WALK_THRESHOLD = 1.2 // m/s² variance → walking
const ACCEL_WINDOW = 20          // ~2s of samples at 10Hz

export function useActivityDetection() {
  const activity = ref<ActivityType>('unknown')
  const speed = ref<number | null>(null)
  const accelMagnitudeVariance = ref<number>(0)
  const confidence = ref<'low' | 'medium' | 'high'>('low')

  let watchId: string | null = null
  let accelHandle: PluginListenerHandle | null = null
  const accelSamples: number[] = []

  function calcVariance(arr: number[]): number {
    if (arr.length < 2) return 0
    const mean = arr.reduce((a, b) => a + b, 0) / arr.length
    return arr.reduce((s, v) => s + (v - mean) ** 2, 0) / arr.length
  }

  function classify(spd: number | null, accelVar: number): ActivityType {
    if (spd !== null && spd > DRIVING_SPEED_MS) return 'driving'
    if (spd !== null && spd > WALKING_SPEED_MS) return 'walking'
    return accelVar > ACCEL_WALK_THRESHOLD ? 'walking' : 'still'
  }

  function updateActivity() {
    const accelVar = calcVariance(accelSamples)
    accelMagnitudeVariance.value = accelVar
    activity.value = classify(speed.value, accelVar)

    if (speed.value !== null && speed.value > DRIVING_SPEED_MS) {
      confidence.value = 'high'
    } else if (accelSamples.length >= ACCEL_WINDOW) {
      confidence.value = 'medium'
    } else {
      confidence.value = 'low'
    }
  }

  async function start() {
    watchId = await Geolocation.watchPosition({ enableHighAccuracy: true }, (pos, err) => {
      if (err || !pos) return
      speed.value = pos.coords.speed
      updateActivity()
    })

    try {
      accelHandle = await Motion.addListener('accel', (event) => {
        // Use accelerationIncludingGravity — always available, gravity is constant when still
        const { x, y, z } = event.accelerationIncludingGravity
        const mag = Math.sqrt(x * x + y * y + z * z)
        accelSamples.push(mag)
        if (accelSamples.length > ACCEL_WINDOW) accelSamples.shift()

        // Only update from accel when GPS speed is low/unavailable
        if (speed.value === null || speed.value <= WALKING_SPEED_MS) {
          updateActivity()
        }
      })
    } catch {
      // DeviceMotion unavailable — GPS-only mode
    }
  }

  async function stop() {
    if (watchId) {
      await Geolocation.clearWatch({ id: watchId })
      watchId = null
    }
    if (accelHandle) {
      await accelHandle.remove()
      accelHandle = null
    }
    accelSamples.length = 0
    activity.value = 'unknown'
    speed.value = null
  }

  onUnmounted(() => stop())

  return { activity, speed, accelMagnitudeVariance, confidence, start, stop }
}
