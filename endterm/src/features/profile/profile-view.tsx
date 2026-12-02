import { Link } from 'react-router-dom'
import { useAuthSession } from '@/features/auth/hooks/use-auth-session'
import { useWalls } from '@/features/walls/hooks/use-walls'
import { useWallAction } from '@/features/walls/hooks/use-wall-action'

export default function ProfileView() {
  const { user, logout } = useAuthSession()
  const { walls, isLoading, error } = useWalls()
  const action = useWallAction()
  return (
    <section className="container page">
      <p className="eyebrow">Your account</p>
      <h1 className="page-title">Profile</h1>
      <div className="panel" style={{ maxWidth: '45rem', display: 'grid', gap: '1rem' }}>
        <div>
          <p className="eyebrow">Signed in as</p>
          <p style={{ overflowWrap: 'anywhere' }}>{user?.email}</p>
        </div>
        <h2>Your studio activity</h2>
        {error ? (
          <p role="alert">{error.message}</p>
        ) : isLoading ? (
          <p role="status">Loading…</p>
        ) : (
          <p>
            {walls.length} walls · {walls.reduce((n, w) => n + w.placements.length, 0)} prints hung
          </p>
        )}
        <p className="subtle">
          Your plans are encrypted in this browser. Sign back in here to open them again.
        </p>
        <div className="actions">
          <Link to="/walls" className="button">
            My walls
          </Link>
          <Link to="/dashboard" className="secondary">
            Dashboard
          </Link>
          <button
            className="secondary"
            disabled={action.pending}
            onClick={() => action.run(logout, 'Signed out.')}
          >
            Sign out
          </button>
        </div>
        {action.error && <p role="alert">{action.message}</p>}
      </div>
    </section>
  )
}
