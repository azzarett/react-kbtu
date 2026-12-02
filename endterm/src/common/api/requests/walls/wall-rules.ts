import { z } from 'zod'

import type { Placement, Wall, WallInput } from '@/features/walls/wall.types'

export const wallInputSchema = z.object({
  name: z.string().trim().min(1, 'Enter a wall name.').max(80, 'Use at most 80 characters.'),
  width: z.number().positive('Wall width must be greater than 0 cm.'),
  gap: z.number().nonnegative('Spacing must be at least 0 cm.'),
})

export const placementSchema = z.object({
  id: z.number().int().positive(),
  title: z.string().min(1),
  imageId: z.string().min(1).nullable(),
  width: z.number().positive('Print width must be greater than 0 cm.'),
})

const wallSchema = wallInputSchema.extend({
  id: z.string().min(1),
  placements: z.array(placementSchema),
})

export function occupiedWidth(placements: readonly Placement[], gap: number): number {
  return placements.reduce((total, print) => total + print.width, 0)
    + Math.max(0, placements.length - 1) * gap
}

function validateFit(wall: Wall): Wall {
  const used = occupiedWidth(wall.placements, wall.gap)
  const rounding = Number.EPSILON * Math.max(used, wall.width) * wall.placements.length
  if (!Number.isFinite(used) || used - wall.width > rounding) {
    throw new Error('The prints and spacing exceed the wall width.')
  }
  return wall
}

function readValid<T>(schema: z.ZodType<T>, value: unknown): T {
  const result = schema.safeParse(value)
  if (!result.success) throw new Error(result.error.issues[0]?.message ?? 'Check the wall details.')
  return result.data
}

export function readWalls(value: unknown): Wall[] {
  const walls = z.array(wallSchema).parse(value)
  const wallIds = new Set<string>()
  for (const wall of walls) {
    if (wallIds.has(wall.id) || new Set(wall.placements.map(({ id }) => id)).size !== wall.placements.length) {
      throw new Error('The saved walls contain duplicate entries.')
    }
    wallIds.add(wall.id)
    validateFit(wall)
  }
  return walls
}

export function changeWall(wall: Wall, input: WallInput): Wall {
  return validateFit({ ...wall, ...readValid(wallInputSchema, input) })
}

export function addPlacement(wall: Wall, input: Placement): Wall {
  const placement = readValid(placementSchema, input)
  if (wall.placements.some(({ id }) => id === placement.id)) {
    throw new Error('This print is already on the wall.')
  }
  return validateFit({ ...wall, placements: [...wall.placements, placement] })
}
