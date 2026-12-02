import { addPlacement, changeWall, readWalls } from './wall-rules.ts'
import {
  activateUnlock,
  claimUnlock,
  createVaultRecord,
  readUnlock,
  readVaultRecord,
  replaceVaultData,
  revokeUnlock,
  sameUnlock,
} from './vault-db.ts'
import type { UnlockId } from './vault-db.ts'
import { decryptWalls, deriveUnlockKey, encryptWalls, importUnlockKey } from './vault-crypto.ts'

import type { Placement, Wall, WallInput } from '@/features/walls/wall.types'

export interface WallSession extends UnlockId {
  key: CryptoKey
  signal: AbortSignal
}

export const wallQueryKey = ['walls'] as const
export { claimUnlock, revokeUnlock }

export async function unlockWalls(unlock: UnlockId, password: string, signal: AbortSignal): Promise<WallSession> {
  const { uid } = unlock
  const record = await createVaultRecord(uid, signal)
  const raw = await deriveUnlockKey(uid, record.salt, password)
  try {
    const key = await importUnlockKey(raw)
    const session = { ...unlock, key, signal }
    if (!record.data) {
      const data = await encryptWalls(uid, key, [])
      await replaceVaultData(uid, record.revision, data, signal, unlock)
    }
    await readWallData(session)
    await activateUnlock(unlock, key, signal)
    return session
  } finally {
    raw.fill(0)
  }
}

export async function restoreWalls(uid: string, signal: AbortSignal): Promise<WallSession | null> {
  const active = await readUnlock(signal)
  if (active?.uid !== uid || !active.key || active.key.extractable) return null
  const session = { ...active, key: active.key, signal }
  await listWalls(session)
  return session
}

async function requireActiveUnlock(session: WallSession): Promise<void> {
  if (!sameUnlock(await readUnlock(session.signal), session)) {
    throw new Error('This session has ended. Sign in to access your walls.')
  }
}

async function decryptRecord(session: WallSession, record: Awaited<ReturnType<typeof readVaultRecord>>) {
  const { uid, key, signal } = session
  signal.throwIfAborted()
  let walls: Wall[]
  try {
    if (!record.data) throw new Error('Missing wall data.')
    walls = readWalls(await decryptWalls(uid, key, record.data))
  } catch {
    throw new Error('Your saved walls could not be unlocked. They need the password originally used on this browser.')
  }
  signal.throwIfAborted()
  return walls
}

async function readWallData(session: WallSession): Promise<Wall[]> {
  return decryptRecord(session, await readVaultRecord(session.uid, session.signal))
}

export async function listWalls(session: WallSession): Promise<Wall[]> {
  await requireActiveUnlock(session)
  const walls = await readWallData(session)
  await requireActiveUnlock(session)
  return walls
}

async function mutateWalls<T>(
  session: WallSession,
  apply: (walls: Wall[]) => { walls: Wall[]; result: T },
): Promise<T> {
  const { uid, key, signal } = session
  for (let attempt = 0; attempt < 8; attempt++) {
    await requireActiveUnlock(session)
    const record = await readVaultRecord(uid, signal)
    const updated = apply(await decryptRecord(session, record))
    const data = await encryptWalls(uid, key, updated.walls)
    if (await replaceVaultData(uid, record.revision, data, signal, session)) return updated.result
  }
  throw new Error('Your walls changed in another tab. Please try again.')
}

function mutateWall(session: WallSession, id: string, apply: (wall: Wall) => Wall): Promise<Wall> {
  return mutateWalls(session, (walls) => {
    const index = walls.findIndex((wall) => wall.id === id)
    if (index < 0) throw new Error('This wall could not be found.')
    const result = apply(walls[index])
    const updated = [...walls]
    updated[index] = result
    return { walls: updated, result }
  })
}

export async function createWall(session: WallSession, input: WallInput): Promise<Wall> {
  const wall = changeWall({ id: crypto.randomUUID(), name: '', width: 0, gap: 0, placements: [] }, input)
  return mutateWalls(session, (walls) => ({ walls: [...walls, wall], result: wall }))
}

export function updateWall(session: WallSession, id: string, input: WallInput): Promise<Wall> {
  return mutateWall(session, id, (wall) => changeWall(wall, input))
}

export function deleteWall(session: WallSession, id: string): Promise<void> {
  return mutateWalls(session, (walls) => ({ walls: walls.filter((wall) => wall.id !== id), result: undefined }))
}

export function hangPrint(session: WallSession, id: string, placement: Placement): Promise<Wall> {
  return mutateWall(session, id, (wall) => addPlacement(wall, placement))
}

export function removePrint(session: WallSession, id: string, printId: number): Promise<Wall> {
  return mutateWall(session, id, (wall) => ({ ...wall, placements: wall.placements.filter(({ id }) => id !== printId) }))
}
