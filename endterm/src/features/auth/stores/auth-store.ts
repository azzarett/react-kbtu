import { onAuthStateChanged, signOut } from 'firebase/auth'
import type { Auth, User } from 'firebase/auth'
import { makeObservable, observable, reaction, runInAction } from 'mobx'

import { authenticate, getPersistentAuth } from '@/common/api/requests/auth'
import { claimUnlock, restoreWalls, revokeUnlock, unlockWalls } from '@/common/api/requests/walls'
import type { WallSession } from '@/common/api/requests/walls'

interface Account {
  uid: string
  email: string | null
}

interface AuthState {
  user: Account | null
  loading: boolean
}

const authChannel = 'printroom-auth'
function withAuthLock<T>(action: () => Promise<T>): Promise<T> {
  return navigator.locks ? navigator.locks.request(authChannel, action) : action()
}

class AuthStore {
  state: AuthState = { user: null, loading: true }
  private startPromise?: Promise<void>
  private operation = false
  private session?: WallSession
  private controller?: AbortController
  private channel?: BroadcastChannel

  constructor() {
    makeObservable(this, { state: observable.ref })
  }

  getSnapshot = () => this.state

  subscribe = (notify: () => void) => reaction(this.getSnapshot, notify)

  start = () => {
    this.startPromise ??= getPersistentAuth().then((auth) => {
      try {
        sessionStorage.removeItem('printroom-wall-session-v1')
      } catch {
        // The earlier tab-scoped unlock is no longer used.
      }

      const sync = () => {
        if (!this.operation) void this.restore(auth)
      }
      if (typeof BroadcastChannel === 'function') {
        this.channel = new BroadcastChannel(authChannel)
        this.channel.onmessage = sync
      } else {
        window.addEventListener('focus', sync)
      }
      onAuthStateChanged(auth, sync)
    }).catch(() => this.close())
    return this.startPromise
  }

  private setState(user: Account | null, loading = false) {
    runInAction(() => { this.state = { user, loading } })
  }

  private accept(user: User, session: WallSession) {
    this.session = session
    this.setState({ uid: user.uid, email: user.email })
  }

  private close(loading = false) {
    this.controller?.abort()
    this.controller = undefined
    this.session = undefined
    this.setState(null, loading)
  }

  private async restore(auth: Auth) {
    const previous = this.session
    const user = auth.currentUser
    this.close(Boolean(user))
    const controller = new AbortController()
    this.controller = controller
    try {
      if (previous && previous.uid !== user?.uid) await revokeUnlock(previous)
      if (!user || controller.signal.aborted) return
      const session = await restoreWalls(user.uid, controller.signal)
      if (controller.signal.aborted || this.operation || auth.currentUser?.uid !== user.uid) return
      if (session) this.accept(user, session)
      else this.close()
    } catch {
      if (!controller.signal.aborted) this.close()
    }
  }

  async signIn(mode: 'login' | 'signup', email: string, password: string): Promise<void> {
    const auth = await getPersistentAuth()
    if (this.operation) throw new Error('An account request is already in progress.')
    this.operation = true
    try {
      await withAuthLock(async () => {
        const { user } = await authenticate(auth, mode, email, password)
        this.close()
        const controller = new AbortController()
        this.controller = controller
        let unlock
        try {
          if (auth.currentUser?.uid !== user.uid) throw new Error('The sign-in session changed. Try again.')
          unlock = await claimUnlock(user.uid, controller.signal)
          this.channel?.postMessage('changed')
          const session = await unlockWalls(unlock, password, controller.signal)
          if (auth.currentUser?.uid !== user.uid) throw new Error('The sign-in session changed. Try again.')
          this.accept(user, session)
          this.channel?.postMessage('changed')
        } catch (error) {
          this.close()
          try {
            if (unlock && await revokeUnlock(unlock)) {
              this.channel?.postMessage('changed')
              if (auth.currentUser?.uid === user.uid) await signOut(auth)
            }
          } catch {
            // Preserve the storage error that prevented the app session from opening.
          }
          throw error
        }
      })
    } finally {
      this.operation = false
      if (!this.session || this.session.uid !== auth.currentUser?.uid) {
        await this.restore(auth)
      }
    }
  }

  logout = async () => {
    const session = this.session
    if (!session) return
    const auth = await getPersistentAuth()
    if (this.operation) throw new Error('An account request is already in progress.')
    this.operation = true
    try {
      await withAuthLock(async () => {
        const revoked = await revokeUnlock(session)
        this.close()
        if (revoked) {
          this.channel?.postMessage('changed')
          if (auth.currentUser?.uid === session.uid) await signOut(auth)
        }
      })
    } finally {
      this.operation = false
      if (auth.currentUser) await this.restore(auth)
    }
  }

  requireWallSession(uid: string | undefined): WallSession {
    if (this.session && !this.session.signal.aborted && this.session.uid === uid) return this.session
    throw new Error('Sign in to access your walls.')
  }
}

export const authStore = new AuthStore()
