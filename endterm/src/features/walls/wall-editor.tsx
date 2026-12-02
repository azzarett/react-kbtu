import { useWallAction } from './hooks/use-wall-action'
import type { WallInput } from './wall.types'
import styles from './walls-view.module.css'

interface Props {
  wall?: WallInput
  onSave: (input: WallInput) => Promise<unknown>
  onClose: () => void
}
export function WallEditor({ wall, onSave, onClose }: Props) {
  const action = useWallAction()
  return (
    <form
      className={'panel ' + styles.editor}
      onSubmit={async (e) => {
        e.preventDefault()
        const data = new FormData(e.currentTarget)
        const input = {
          name: String(data.get('name')),
          width: Number(data.get('width')),
          gap: Number(data.get('gap')),
        }
        if (await action.run(() => onSave(input), 'Saved.')) onClose()
      }}
    >
      <h2>{wall ? 'Edit wall' : 'New wall'}</h2>
      <div className={styles.inputs}>
        <label>
          Wall name
          <input
            name="name"
            maxLength={80}
            defaultValue={wall?.name}
            placeholder="e.g. Hallway"
            required
          />
        </label>
        <label>
          Wall width (cm)
          <input
            name="width"
            type="number"
            min="0.1"
            step="0.1"
            defaultValue={wall?.width}
            placeholder="e.g. 240"
            required
          />
        </label>
        <label>
          Gap between frames (cm)
          <input name="gap" type="number" min="0" step="0.1" defaultValue={wall?.gap ?? 5} required />
        </label>
      </div>
      <div className="actions">
        <button className="button" disabled={action.pending}>
          {action.pending ? 'Saving…' : 'Save wall'}
        </button>
        <button className="secondary" type="button" onClick={onClose} disabled={action.pending}>
          Cancel
        </button>
      </div>
      {action.message && <p role={action.error ? 'alert' : 'status'}>{action.message}</p>}
    </form>
  )
}
