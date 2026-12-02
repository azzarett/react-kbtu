import { useState } from 'react'
import { Link } from 'react-router-dom'
import { printImageUrl } from '@/common/api/requests/prints'
import { printReproductions } from '@/features/catalog/print-image-sources'
import { occupiedWidth } from '@/common/api/requests/walls/wall-rules'
import type { Wall, WallInput } from './wall.types'
import { useWallAction } from './hooks/use-wall-action'
import { WallEditor } from './wall-editor'
import styles from './walls-view.module.css'

export const cm = (value: number) => Number(value.toFixed(1)).toLocaleString('en')
interface Props {
  wall: Wall
  update: (input: WallInput) => Promise<Wall>
  remove: () => Promise<void>
  unhang: (id: number) => Promise<Wall>
}
export function WallCard({ wall, update, remove, unhang }: Props) {
  const [mode, setMode] = useState<'view' | 'edit' | 'delete'>('view')
  const action = useWallAction()
  const [notice, setNotice] = useState('')
  const used = occupiedWidth(wall.placements, wall.gap)
  if (mode === 'edit')
    return (
      <WallEditor
        wall={wall}
        onSave={async (input) => {
          await update(input)
          setNotice('Wall updated.')
        }}
        onClose={() => setMode('view')}
      />
    )
  return (
    <article className={'panel ' + styles.wall}>
      <div className={styles.wallTop}>
        <div>
          <p className="eyebrow">Wall plan</p>
          <h2>{wall.name}</h2>
        </div>
        <div className="actions">
          <button type="button" onClick={() => setMode('edit')} className="secondary">
            Edit
          </button>
          <button type="button" onClick={() => setMode('delete')} className={styles.textButton}>
            Delete
          </button>
        </div>
      </div>
      <p className="subtle">
        {cm(wall.width)} cm wall · {cm(wall.gap)} cm between frames ·{' '}
        {cm(Math.max(0, wall.width - used))} cm free
      </p>
      <div
        className={styles.scale}
        aria-label={'Scaled placement plan for ' + wall.name}
        style={{ columnGap: (wall.gap / wall.width) * 100 + '%' }}
      >
        {wall.placements.map((p, i) => (
          <Link
            key={p.id}
            to={'/prints/' + p.id}
            style={{ width: (p.width / wall.width) * 100 + '%' }}
            title={p.title + ' · ' + p.width + ' cm'}
            aria-label={p.title}
          >
            {(p.imageId || printReproductions[p.id]) && (
              <img
                alt=""
                loading="lazy"
                src={
                  printReproductions[p.id]
                    ? import.meta.env.BASE_URL + 'art/' + printReproductions[p.id]?.file
                    : printImageUrl(p.imageId!, 200)
                }
                onError={(event) => {
                  event.currentTarget.hidden = true
                }}
              />
            )}
            <span>{i + 1}</span>
          </Link>
        ))}
      </div>
      {wall.placements.length ? (
        <ol className={styles.placements}>
          {wall.placements.map((p) => (
            <li key={p.id}>
              <Link to={'/prints/' + p.id}>{p.title}</Link>
              <span>{cm(p.width)} cm</span>
              <button
                disabled={action.pending}
                className={styles.textButton}
                type="button"
                onClick={() => action.run(() => unhang(p.id), 'Print removed.')}
              >
                Remove
              </button>
            </li>
          ))}
        </ol>
      ) : (
        <p className="subtle">
          Your wall is empty. Choose a print and enter its framed width to hang it here.
        </p>
      )}
      <Link className="textlink" to="/prints">
        Find a print →
      </Link>
      {mode === 'delete' && (
        <div className={styles.confirm}>
          <p>
            Delete “{wall.name}” and its {wall.placements.length} placements?
          </p>
          <div className="actions">
            <button
              className="button"
              disabled={action.pending}
              onClick={() => action.run(remove, 'Wall deleted.')}
            >
              Delete wall
            </button>
            <button className="secondary" onClick={() => setMode('view')}>
              Keep wall
            </button>
          </div>
        </div>
      )}
      {(action.message || notice) && (
        <p role={action.error ? 'alert' : 'status'}>{action.message || notice}</p>
      )}
    </article>
  )
}
