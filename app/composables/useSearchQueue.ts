import type { SearchQueueEntry, Coords } from '~/types'

const RESPONSE_WINDOW_MS = 20_000

export function useSearchQueue() {
  const pb = usePocketBase()
  const activeEntry = ref<SearchQueueEntry | null>(null)
  const loading = ref(false)
  const error = ref<string | null>(null)
  const responseDeadline = ref<Date | null>(null)
  const timeLeft = ref(0)

  let countdownTimer: ReturnType<typeof setInterval> | null = null

  async function joinQueue(zone: Coords): Promise<SearchQueueEntry | null> {
    loading.value = true
    error.value = null
    try {
      const entry = await pb.collection('search_queue').create<SearchQueueEntry>({
        zone_lat: zone.lat,
        zone_lng: zone.lng,
        status: 'waiting',
      })
      activeEntry.value = entry
      subscribeToEntry(entry.id)
      return entry
    } catch (e: unknown) {
      error.value = e instanceof Error ? e.message : 'Error joining queue'
      return null
    } finally {
      loading.value = false
    }
  }

  async function leaveQueue() {
    if (!activeEntry.value) return
    try {
      await pb.collection('search_queue').update(activeEntry.value.id, { status: 'cancelled' })
      clearEntry()
    } catch (e: unknown) {
      error.value = e instanceof Error ? e.message : 'Error leaving queue'
    }
  }

  async function confirmMatch() {
    if (!activeEntry.value || activeEntry.value.status !== 'matched') return
    try {
      await pb.collection('search_queue').update(activeEntry.value.id, { status: 'confirmed' })
      stopCountdown()
    } catch (e: unknown) {
      error.value = e instanceof Error ? e.message : 'Error confirming match'
    }
  }

  function subscribeToEntry(entryId: string) {
    pb.collection('search_queue').subscribe<SearchQueueEntry>(entryId, (e) => {
      if (e.action === 'update') {
        activeEntry.value = e.record
        if (e.record.status === 'matched' && e.record.response_deadline) {
          startCountdown(new Date(e.record.response_deadline))
        }
        if (['confirmed', 'expired', 'cancelled'].includes(e.record.status)) {
          stopCountdown()
        }
      }
    })
  }

  function startCountdown(deadline: Date) {
    responseDeadline.value = deadline
    stopCountdown()
    countdownTimer = setInterval(() => {
      const remaining = deadline.getTime() - Date.now()
      timeLeft.value = Math.max(0, Math.floor(remaining / 1000))
      if (remaining <= 0) stopCountdown()
    }, 500)
  }

  function stopCountdown() {
    if (countdownTimer) {
      clearInterval(countdownTimer)
      countdownTimer = null
    }
    timeLeft.value = 0
    responseDeadline.value = null
  }

  function clearEntry() {
    activeEntry.value = null
    pb.collection('search_queue').unsubscribe()
    stopCountdown()
  }

  onUnmounted(() => {
    pb.collection('search_queue').unsubscribe()
    stopCountdown()
  })

  return {
    activeEntry,
    loading,
    error,
    timeLeft,
    responseDeadline,
    joinQueue,
    leaveQueue,
    confirmMatch,
  }
}
