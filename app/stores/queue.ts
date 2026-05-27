import { defineStore } from 'pinia'
import type { SearchQueueEntry } from '~/types'

export const useQueueStore = defineStore('queue', () => {
  const isSearching = ref(false)
  const entry = ref<SearchQueueEntry | null>(null)
  const matchedSpotId = ref<string | null>(null)

  function setSearching(val: boolean) {
    isSearching.value = val
  }

  function setEntry(e: SearchQueueEntry | null) {
    entry.value = e
    isSearching.value = e !== null && ['waiting', 'matched'].includes(e.status)
    matchedSpotId.value = e?.matched_spot_id ?? null
  }

  function clearEntry() {
    entry.value = null
    isSearching.value = false
    matchedSpotId.value = null
  }

  return { isSearching, entry, matchedSpotId, setSearching, setEntry, clearEntry }
})
