import { useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import { occupiedWidth } from '@/common/api/requests/walls/wall-rules'
import { useWalls } from '@/features/walls/hooks/use-walls'

export function useDashboardFlow() {
  const { walls, isLoading, error } = useWalls()
  const [params, setParams] = useSearchParams()
  const id = params.get('wall') ?? ''
  const data = useMemo(() => {
    const rows = walls
      .filter((w) => !id || w.id === id)
      .map((wall) => ({
        wall,
        used: occupiedWidth(wall.placements, wall.gap),
      }))
    const placements = rows.flatMap((row) => row.wall.placements)
    const used = rows.reduce((total, row) => total + row.used, 0)
    const available = rows.reduce((total, row) => total + row.wall.width, 0)
    const bands = [
      { label: 'Under 30 cm', count: placements.filter((p) => p.width < 30).length },
      { label: '30 to 60 cm', count: placements.filter((p) => p.width >= 30 && p.width <= 60).length },
      { label: 'Over 60 cm', count: placements.filter((p) => p.width > 60).length },
    ]
    return { rows, placements, used, free: Math.max(0, available - used), bands }
  }, [id, walls])
  return {
    ...data,
    walls,
    id,
    isLoading,
    error,
    select: (value: string) => setParams(value ? { wall: value } : {}),
  }
}
