const encoder = new TextEncoder()
const decoder = new TextDecoder('utf-8', { fatal: true })

export interface EncryptedWalls {
  iv: Uint8Array<ArrayBuffer>
  ciphertext: ArrayBuffer
}

function additionalData(uid: string) {
  return encoder.encode(JSON.stringify(['printroom-walls-v1', uid]))
}

export function randomSalt(): string {
  return encodeBytes(crypto.getRandomValues(new Uint8Array(16)))
}

function encodeBytes(bytes: Uint8Array): string {
  return btoa(String.fromCharCode(...bytes))
}

export async function deriveUnlockKey(uid: string, salt: string, password: string): Promise<Uint8Array<ArrayBuffer>> {
  const encodedPassword = encoder.encode(password)
  try {
    const material = await crypto.subtle.importKey('raw', encodedPassword, 'PBKDF2', false, ['deriveBits'])
    const bits = await crypto.subtle.deriveBits({
      name: 'PBKDF2',
      hash: 'SHA-256',
      salt: encoder.encode(JSON.stringify(['printroom-key-v1', uid, salt])),
      iterations: 600_000,
    }, material, 256)
    return new Uint8Array(bits)
  } finally {
    encodedPassword.fill(0)
  }
}

export function importUnlockKey(raw: Uint8Array<ArrayBuffer>): Promise<CryptoKey> {
  return crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['encrypt', 'decrypt'])
}

export async function encryptWalls(uid: string, key: CryptoKey, value: unknown): Promise<EncryptedWalls> {
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const data = encoder.encode(JSON.stringify(value))
  try {
    const ciphertext = await crypto.subtle.encrypt({
      name: 'AES-GCM',
      iv,
      additionalData: additionalData(uid),
    }, key, data)
    return { iv, ciphertext }
  } finally {
    data.fill(0)
  }
}

export async function decryptWalls(uid: string, key: CryptoKey, data: EncryptedWalls): Promise<unknown> {
  const result = await crypto.subtle.decrypt({
    name: 'AES-GCM',
    iv: data.iv,
    additionalData: additionalData(uid),
  }, key, data.ciphertext)
  try {
    return JSON.parse(decoder.decode(result))
  } finally {
    new Uint8Array(result).fill(0)
  }
}
