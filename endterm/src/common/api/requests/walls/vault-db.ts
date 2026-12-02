import { randomSalt } from './vault-crypto.ts'
import type { EncryptedWalls } from './vault-crypto.ts'

interface VaultRecord {
  uid: string
  salt: string
  revision: string
  data?: EncryptedWalls
}

export interface UnlockId {
  uid: string
  id: string
}

interface UnlockRecord extends UnlockId {
  key?: CryptoKey
}

const vaultStore = 'accounts'
const unlockStore = 'unlock'
const unlockRecordKey = 'active'
let pendingDatabase: Promise<IDBDatabase> | undefined

function getDatabase(): Promise<IDBDatabase> {
  if (!pendingDatabase) {
    pendingDatabase = new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open('printroom-walls', 2)
      request.onupgradeneeded = (event) => {
        if (event.oldVersion < 1) request.result.createObjectStore(vaultStore, { keyPath: 'uid' })
        if (event.oldVersion < 2) request.result.createObjectStore(unlockStore)
      }
      request.onerror = () => reject(request.error)
      request.onsuccess = () => {
        const database = request.result
        database.onversionchange = () => {
          database.close()
          pendingDatabase = undefined
        }
        resolve(database)
      }
    }).catch((error) => {
      pendingDatabase = undefined
      throw error
    })
  }
  return pendingDatabase
}

async function withRecord<Record, Result>(
  storeName: string,
  recordKey: string,
  mode: IDBTransactionMode,
  signal: AbortSignal,
  apply: (record: Record | undefined, store: IDBObjectStore) => Result,
  requiredUnlock?: UnlockId,
): Promise<Result> {
  const database = await getDatabase()
  signal.throwIfAborted()
  return new Promise((resolve, reject) => {
    const stores = requiredUnlock ? [storeName, unlockStore] : storeName
    const transaction = database.transaction(stores, mode)
    const store = transaction.objectStore(storeName)
    let result: Result
    let failure: unknown

    const abort = () => {
      try {
        transaction.abort()
      } catch {
        // An already-completed transaction cannot be aborted.
      }
    }
    signal.addEventListener('abort', abort, { once: true })

    const readRecord = () => {
      const request = store.get(recordKey)
      request.onsuccess = () => {
        try {
          signal.throwIfAborted()
          result = apply(request.result, store)
        } catch (error) {
          failure = error
          abort()
        }
      }
    }
    if (requiredUnlock) {
      const request = transaction.objectStore(unlockStore).get(unlockRecordKey)
      request.onsuccess = () => {
        if (sameUnlock(request.result, requiredUnlock)) readRecord()
        else {
          failure = new Error('This session has ended. Sign in to access your walls.')
          abort()
        }
      }
    } else readRecord()

    transaction.oncomplete = () => {
      signal.removeEventListener('abort', abort)
      if (signal.aborted) reject(signal.reason)
      else resolve(result)
    }
    transaction.onabort = () => {
      signal.removeEventListener('abort', abort)
      reject(failure ?? transaction.error ?? signal.reason ?? new Error('Wall storage was interrupted.'))
    }
  })
}

export function createVaultRecord(uid: string, signal: AbortSignal): Promise<VaultRecord> {
  return withRecord<VaultRecord, VaultRecord>(vaultStore, uid, 'readwrite', signal, (record, store) => {
    if (record) return record
    const newRecord = { uid, salt: randomSalt(), revision: crypto.randomUUID() }
    store.add(newRecord)
    return newRecord
  })
}

export function readVaultRecord(uid: string, signal: AbortSignal): Promise<VaultRecord> {
  return withRecord<VaultRecord, VaultRecord>(vaultStore, uid, 'readonly', signal, (record) => {
    if (!record) throw new Error('Sign in again to open your walls.')
    return record
  })
}

export function replaceVaultData(
  uid: string,
  revision: string,
  data: EncryptedWalls,
  signal: AbortSignal,
  unlock: UnlockId,
): Promise<boolean> {
  return withRecord<VaultRecord, boolean>(vaultStore, uid, 'readwrite', signal, (record, store) => {
    if (record?.revision !== revision) return false
    store.put({ ...record, revision: crypto.randomUUID(), data })
    return true
  }, unlock)
}

export function sameUnlock(record: UnlockId | undefined, expected: UnlockId): boolean {
  return record?.id === expected.id && record.uid === expected.uid
}

export function claimUnlock(uid: string, signal: AbortSignal): Promise<UnlockId> {
  return withRecord<UnlockRecord, UnlockId>(unlockStore, unlockRecordKey, 'readwrite', signal, (_record, store) => {
    const unlock = { uid, id: crypto.randomUUID() }
    store.put(unlock, unlockRecordKey)
    return unlock
  })
}

export function readUnlock(signal: AbortSignal): Promise<UnlockRecord | undefined> {
  return withRecord<UnlockRecord, UnlockRecord | undefined>(
    unlockStore, unlockRecordKey, 'readonly', signal, (record) => record,
  )
}

export function activateUnlock(unlock: UnlockId, key: CryptoKey, signal: AbortSignal): Promise<void> {
  return withRecord<UnlockRecord, void>(unlockStore, unlockRecordKey, 'readwrite', signal, (record, store) => {
    if (!sameUnlock(record, unlock)) throw new Error('The sign-in session changed. Try again.')
    store.put({ ...unlock, key }, unlockRecordKey)
  })
}

export function revokeUnlock(unlock: UnlockId): Promise<boolean> {
  return withRecord<UnlockRecord, boolean>(
    unlockStore, unlockRecordKey, 'readwrite', new AbortController().signal, (record, store) => {
      if (!sameUnlock(record, unlock)) return false
      store.delete(unlockRecordKey)
      return true
    },
  )
}
