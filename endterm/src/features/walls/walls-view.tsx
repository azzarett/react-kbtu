import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Plus } from 'lucide-react'
import { useWalls } from './hooks/use-walls'
import { WallEditor } from './wall-editor'
import { WallCard } from './wall-card'
import styles from './walls-view.module.css'

export default function WallsView() {
  const [params] = useSearchParams()
  const targetPrint = params.get('print')
  const { walls, isLoading, error, createWall, updateWall, deleteWall, removePrint } = useWalls()
  const [adding, setAdding] = useState(false)
  const [notice, setNotice] = useState('')
  return (
    <section className="container page">
      <p className="eyebrow">Private studio</p>
      <div className={styles.head}>
        <h1 className="page-title">My walls</h1>
        <button className="button" disabled={adding || isLoading} onClick={() => setAdding(true)}>
          <Plus size={16} /> New wall
        </button>
      </div>
      <p className="subtle">Plan the available width and spacing, then hang prints from the archive.</p>
      <div className={styles.stack}>
        {targetPrint && /^\d+$/.test(targetPrint) && (
          <Link className="textlink" to={'/prints/' + targetPrint}>
            Return to your selected print →
          </Link>
        )}
        {notice && <p role="status">{notice}</p>}
        {adding && (
          <WallEditor
            onSave={async (input) => {
              await createWall(input)
              setNotice('Wall created.')
            }}
            onClose={() => setAdding(false)}
          />
        )}
        {error ? (
          <p role="alert">{error.message}</p>
        ) : isLoading ? (
          <p role="status">Loading wall plans…</p>
        ) : walls.length ? (
          walls.map((w) => (
            <WallCard
              key={w.id}
              wall={w}
              update={(input) => updateWall(w.id, input)}
              remove={async () => {
                await deleteWall(w.id)
                setNotice('Wall deleted.')
              }}
              unhang={(id) => removePrint(w.id, id)}
            />
          ))
        ) : (
          !adding && (
            <div className="panel">
              <h2>Your first wall</h2>
              <p className="subtle">
                Measure your wall in centimetres and choose New wall to start your plan.
              </p>
            </div>
          )
        )}
      </div>
    </section>
  )
}
