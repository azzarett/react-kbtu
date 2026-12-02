import { useQuery, useQueryClient } from '@tanstack/react-query'

import * as api from '@/common/api/requests/walls'
import { useAuthSession } from '@/features/auth/hooks/use-auth-session'
import { authStore } from '@/features/auth/stores/auth-store'
import type { Placement, WallInput } from '../wall.types'

export function useWalls() {
  const { user, loading } = useAuthSession()
  const uid = user?.uid
  const queryClient = useQueryClient()
  const queryKey = [...api.wallQueryKey, uid]

  const query = useQuery({
    queryKey,
    queryFn: () => api.listWalls(authStore.requireWallSession(uid)),
    enabled: Boolean(uid),
    staleTime: 0,
    retry: false,
  })

  async function change<T>(write: (session: api.WallSession) => Promise<T>) {
    const session = authStore.requireWallSession(uid)
    const result = await write(session)
    session.signal.throwIfAborted()
    await queryClient.invalidateQueries({ queryKey, exact: true })
    session.signal.throwIfAborted()
    return result
  }

  return {
    walls: query.data ?? [],
    isLoading: loading || query.isLoading,
    error: query.error,
    createWall: (input: WallInput) => change((session) => api.createWall(session, input)),
    updateWall: (id: string, input: WallInput) => change((session) => api.updateWall(session, id, input)),
    deleteWall: (id: string) => change((session) => api.deleteWall(session, id)),
    hangPrint: (id: string, placement: Placement) => change((session) => api.hangPrint(session, id, placement)),
    removePrint: (id: string, printId: number) => change((session) => api.removePrint(session, id, printId)),
  }
}
