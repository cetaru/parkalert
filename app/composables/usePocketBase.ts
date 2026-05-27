import PocketBase from 'pocketbase'

export function usePocketBase(): PocketBase {
  const { $pb } = useNuxtApp()
  return $pb as PocketBase
}
