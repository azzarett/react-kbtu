import { Link, useLocation } from 'react-router-dom'
import { useAuthSession } from '@/features/auth/hooks/use-auth-session'
import { useWalls } from './hooks/use-walls'
import { useWallAction } from './hooks/use-wall-action'
import type { Placement } from './wall.types'
import styles from './walls-view.module.css'

export function HangPrint({ print }: { print: Omit<Placement, 'width'> }) {
  const { user, loading } = useAuthSession()
  const { walls, isLoading, error, hangPrint } = useWalls()
  const action = useWallAction()
  const location = useLocation()
  if (loading || isLoading) return <p role="status">Opening wall plans…</p>
  if (!user)
    return (
      <Link className="button" to="/login" state={{ from: location.pathname }}>
        Sign in to hang this print
      </Link>
    )
  if (error) return <p role="alert">{error.message}</p>
  if (!walls.length)
    return (
      <div>
        <p className="feedback">Create a wall to try this print in your space.</p>
        <Link className="button" to={'/walls?print=' + print.id}>
          Create a wall
        </Link>
      </div>
    )
  return (
    <form
      className={'panel ' + styles.hang}
      onSubmit={async (e) => {
        e.preventDefault()
        const fields = new FormData(e.currentTarget)
        await action.run(
          () => hangPrint(String(fields.get('wall')), { ...print, width: Number(fields.get('width')) }),
          'Print hung. Your wall plan has been updated.',
        )
      }}
    >
      <h2>Hang this print</h2>
      <label>
        Wall
        <select name="wall">
          {walls.map((w) => (
            <option key={w.id} value={w.id}>
              {w.name}
            </option>
          ))}
        </select>
      </label>
      <label>
        Framed width (cm)
        <input name="width" type="number" step="0.1" min="0.1" placeholder="e.g. 40" required />
      </label>
      <div className="actions">
        <button className="button" disabled={action.pending}>
          {action.pending ? 'Hanging…' : 'Hang print'}
        </button>
        <Link to="/walls" className="textlink">
          View walls
        </Link>
      </div>
      {action.message && <p role={action.error ? 'alert' : 'status'}>{action.message}</p>}
    </form>
  )
}
