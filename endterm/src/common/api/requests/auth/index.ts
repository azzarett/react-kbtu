import { getApps, initializeApp } from 'firebase/app'
import {
  browserLocalPersistence,
  createUserWithEmailAndPassword,
  initializeAuth,
  signInWithEmailAndPassword,
} from 'firebase/auth'
import type { Auth } from 'firebase/auth'

const env = import.meta.env
const configuration = {
  apiKey: env.VITE_FIREBASE_API_KEY,
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: env.VITE_FIREBASE_APP_ID,
}

const appName = 'printroom'
let ready: Promise<Auth> | undefined

export function getPersistentAuth(): Promise<Auth> {
  if (!configuration.apiKey || !configuration.authDomain || !configuration.projectId || !configuration.appId) {
    return Promise.reject(new Error('Sign-in is unavailable until Firebase is configured.'))
  }
  ready ??= (async () => {
    const app = getApps().find(({ name }) => name === appName) ?? initializeApp(configuration, appName)
    // Choose storage at initialization. Moving an existing session between stores
    // can emit a transient sign-out in a second tab.
    const auth = initializeAuth(app, { persistence: browserLocalPersistence })
    await auth.authStateReady()
    return auth
  })().catch((error) => {
    ready = undefined
    throw error
  })
  return ready
}

export function authenticate(auth: Auth, mode: 'login' | 'signup', email: string, password: string) {
  return mode === 'login'
    ? signInWithEmailAndPassword(auth, email, password)
    : createUserWithEmailAndPassword(auth, email, password)
}

const errorMessages = new Map([
  ['auth/invalid-credential', 'That email or password did not match.'],
  ['auth/user-not-found', 'That email or password did not match.'],
  ['auth/wrong-password', 'That email or password did not match.'],
  ['auth/email-already-in-use', 'An account already uses that email. Sign in to continue.'],
  ['auth/invalid-email', 'Enter a valid email address.'],
  ['auth/weak-password', 'Choose a password that meets the sign-in requirements.'],
  ['auth/password-does-not-meet-requirements', 'Choose a password that meets the sign-in requirements.'],
  ['auth/too-many-requests', 'There have been too many attempts. Try again later.'],
  ['auth/network-request-failed', 'Could not reach the sign-in service. Check your connection and try again.'],
  ['auth/operation-not-allowed', 'Email and password sign-in is not enabled for this app.'],
])

export function authErrorMessage(error: unknown): string {
  if (typeof error === 'object' && error && 'code' in error && typeof error.code === 'string') {
    return errorMessages.get(error.code) ?? 'The sign-in service could not complete the request.'
  }
  return error instanceof Error ? error.message : 'There was a problem opening your account.'
}
