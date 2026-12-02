import { useQueryClient } from '@tanstack/react-query'
import { useEffect, useSyncExternalStore } from 'react'

import { wallQueryKey } from '@/common/api/requests/walls'
import { authStore } from '../stores/auth-store'

export function useAuthSession() {
  const queryClient = useQueryClient()
  const state = useSyncExternalStore(authStore.subscribe, authStore.getSnapshot)

  useEffect(() => {
    let previousUid = authStore.getSnapshot().user?.uid
    const unsubscribe = authStore.subscribe(() => {
      const uid = authStore.getSnapshot().user?.uid
      if (previousUid && uid !== previousUid) {
        queryClient.removeQueries({ queryKey: wallQueryKey })
      }
      previousUid = uid
    })
    void authStore.start()
    return unsubscribe
  }, [queryClient])

  return { ...state, logout: authStore.logout }
}
