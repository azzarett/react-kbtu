import { Link } from 'react-router-dom'
import { useDashboardFlow } from './use-dashboard-flow'
import styles from './dashboard-view.module.css'

const format = new Intl.NumberFormat('en', { maximumFractionDigits: 1 })
export default function DashboardView() {
  const flow = useDashboardFlow()
  const { rows, placements, used, free, bands } = flow
  return (
    <section className="container page">
      <p className="eyebrow">Studio overview</p>
      <h1 className="page-title">Dashboard</h1>
      {flow.error ? (
        <p role="alert">{flow.error.message}</p>
      ) : flow.isLoading ? (
        <p role="status">Loading your plans…</p>
      ) : (
        <>
          <label className={styles.filter}>
            Show wall{' '}
            <select value={flow.id} onChange={(e) => flow.select(e.target.value)}>
              <option value="">All walls</option>
              {flow.walls.map((w) => (
                <option value={w.id} key={w.id}>
                  {w.name}
                </option>
              ))}
            </select>
          </label>
          <div className={styles.stats}>
            {[
              ['Walls', rows.length],
              ['Prints hung', placements.length],
              ['Occupied (cm)', format.format(used)],
              ['Free (cm)', format.format(free)],
            ].map(([label, value]) => (
              <div key={label} className="panel">
                <span className="eyebrow">{label}</span>
                <strong>{value}</strong>
              </div>
            ))}
          </div>
          <div className={styles.breakdowns}>
            <section className="panel">
              <h2>Wall occupancy</h2>
              {rows.length ? (
                rows.map(({ wall, used: width }) => (
                  <div key={wall.id} className={styles.row}>
                    <div>
                      <span>{wall.name}</span>
                      <b>
                        {format.format(width)} / {format.format(wall.width)} cm
                      </b>
                    </div>
                    <progress
                      aria-label={wall.name + ' occupied width'}
                      value={Math.min(width, wall.width)}
                      max={wall.width}
                    />
                  </div>
                ))
              ) : (
                <p className="feedback">Create a wall to see its available space.</p>
              )}
              <Link to="/walls" className="textlink">
                Manage walls →
              </Link>
            </section>
            <section className="panel">
              <h2>Framed print widths</h2>
              {bands.map((b) => (
                <div className={styles.row} key={b.label}>
                  <div>
                    <span>{b.label}</span>
                    <b>{b.count}</b>
                  </div>
                  <progress aria-label={b.label} value={b.count} max={Math.max(1, placements.length)} />
                </div>
              ))}
            </section>
          </div>
        </>
      )}
    </section>
  )
}
