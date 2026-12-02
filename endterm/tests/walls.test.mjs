import assert from 'node:assert/strict'
import test from 'node:test'

import { sameUnlock } from '../src/common/api/requests/walls/vault-db.ts'
import { addPlacement, changeWall, occupiedWidth, readWalls } from '../src/common/api/requests/walls/wall-rules.ts'
import {
  decryptWalls,
  deriveUnlockKey,
  encryptWalls,
  importUnlockKey,
  randomSalt,
} from '../src/common/api/requests/walls/vault-crypto.ts'

const wall = { id: 'test-wall', name: 'Gallery', width: 80, gap: 10, placements: [] }
const firstPrint = { id: 1, title: 'First print', imageId: 'example-image-1', width: 30 }
const secondPrint = { id: 2, title: 'Second print', imageId: null, width: 40 }

test('validates dimensions and normalizes the wall name', () => {
  assert.equal(changeWall(wall, { ...wall, name: '  North wall  ' }).name, 'North wall')
  assert.throws(() => changeWall(wall, { ...wall, name: ' ' }), /wall name/i)
  assert.throws(() => changeWall(wall, { ...wall, width: 0 }), /wall width/i)
  assert.throws(() => changeWall(wall, { ...wall, width: Infinity }))
  assert.throws(() => changeWall(wall, { ...wall, gap: -1 }), /spacing/i)
  assert.throws(() => addPlacement(wall, { ...firstPrint, width: NaN }))
})

test('allows an exact fit with gaps and rejects duplicate or oversized prints', () => {
  assert.equal(occupiedWidth([], wall.gap), 0)
  const withFirst = addPlacement(wall, firstPrint)
  assert.equal(occupiedWidth(withFirst.placements, wall.gap), 30)
  const withTwo = addPlacement(withFirst, secondPrint)
  assert.equal(occupiedWidth(withTwo.placements, wall.gap), 80)
  assert.throws(() => addPlacement(withFirst, firstPrint), /already on the wall/i)
  assert.throws(() => addPlacement(withFirst, { ...secondPrint, width: 41 }), /exceed/i)
  assert.deepEqual(wall.placements, [])
})

test('prevents reducing wall width or increasing the gap beyond existing print fit', () => {
  const withTwo = addPlacement(addPlacement(wall, firstPrint), secondPrint)
  assert.throws(() => changeWall(withTwo, { ...wall, width: 79 }), /exceed/i)
  assert.throws(() => changeWall(withTwo, { ...wall, gap: 11 }), /exceed/i)
  assert.equal(changeWall(withTwo, { ...wall, width: 85, gap: 15 }).placements.length, 2)
})

test('allows an exact decimal fit and rejects invalid saved records', () => {
  const decimalWall = { ...wall, width: 0.3, gap: 0 }
  const placed = addPlacement(addPlacement(decimalWall, { ...firstPrint, width: 0.1 }), { ...secondPrint, width: 0.2 })
  assert.deepEqual(readWalls([placed]), [placed])
  assert.throws(() => readWalls([placed, placed]), /duplicate/i)
  assert.throws(() => readWalls([{ ...placed, placements: [firstPrint, firstPrint] }]), /duplicate/i)
  assert.throws(() => readWalls([{ ...placed, width: 0.29 }]), /exceed/i)
  assert.throws(() => readWalls({ walls: [placed] }))
})

test('encrypted walls reopen only with the matching account and password', async () => {
  const uid = 'account-a'
  const differentUid = 'account-b'
  const salt = randomSalt()
  const password = 'Test password used only for this fixture'
  const walls = [addPlacement(wall, firstPrint)]
  const [raw, otherUidRaw, otherPasswordRaw] = await Promise.all([
    deriveUnlockKey(uid, salt, password),
    deriveUnlockKey(differentUid, salt, password),
    deriveUnlockKey(uid, salt, 'Another test password'),
  ])
  const key = await importUnlockKey(raw)
  const restored = structuredClone(key)
  const ciphertext = await encryptWalls(uid, key, walls)
  const secondEncryption = await encryptWalls(uid, key, walls)

  assert.equal(key.extractable, false)
  assert.notDeepEqual(ciphertext.iv, secondEncryption.iv)
  assert.deepEqual(await decryptWalls(uid, restored, ciphertext), walls)
  assert.equal(Buffer.from(ciphertext.ciphertext).includes(wall.name), false)
  await assert.rejects(decryptWalls(uid, await importUnlockKey(otherUidRaw), ciphertext))
  await assert.rejects(decryptWalls(uid, await importUnlockKey(otherPasswordRaw), ciphertext))
  await assert.rejects(decryptWalls(differentUid, key, ciphertext))
  const tampered = new Uint8Array(ciphertext.ciphertext.slice(0))
  tampered[0] ^= 1
  await assert.rejects(decryptWalls(uid, key, { ...ciphertext, ciphertext: tampered.buffer }))
})

test('revocation applies only to the matching account and unlock generation', () => {
  const unlock = { uid: 'account-a', id: 'generation-1' }
  assert.equal(sameUnlock({ ...unlock }, unlock), true)
  assert.equal(sameUnlock({ ...unlock, id: 'generation-2' }, unlock), false)
  assert.equal(sameUnlock({ ...unlock, uid: 'account-b' }, unlock), false)
  assert.equal(sameUnlock(undefined, unlock), false)
})
