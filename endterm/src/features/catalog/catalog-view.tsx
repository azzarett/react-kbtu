import { Link } from 'react-router-dom'
import type { PrintSummary } from '@/common/api/responses/print.response'
import { catalogFilters, pageSizes, printSort, printSorts } from './catalog-search'
import { MuseumOfflineNotice } from './museum-offline-notice'
import { PrintImage } from './print-image'
import { useCatalogFlow } from './use-catalog-flow'
import styles from './catalog-view.module.css'

const number = new Intl.NumberFormat('en-US')

function PrintCard({ print, catalogSearch }: { print: PrintSummary; catalogSearch: string }) {
  return (
    <li>
      <Link
        className={styles.card}
        to={`/prints/${print.id}`}
        state={{ catalogSearch }}
      >
        <PrintImage print={print} alt="" width={600} loading="lazy" className={styles.cardImage} />
        <div className={styles.cardContent}>
          <h2>{print.title}</h2>
          <p>{[print.artist_title, print.date_display].filter(Boolean).join(' · ') || 'Artist and date unknown'}</p>
          {print.classification_title && <p className={styles.classification}>{print.classification_title}</p>}
        </div>
      </Link>
    </li>
  )
}

export default function CatalogView() {
  const catalog = useCatalogFlow()
  const { search, query } = catalog
  const isOffline = query.isPaused || (query.isError && !navigator.onLine)
  const isLoading = !isOffline && (query.isPending || catalog.isSearchPending)
  const firstResult = (search.page - 1) * search.size + 1
  const lastResult = Math.min(firstResult + search.size - 1, catalog.accessibleTotal)

  return (
    <div className={`container ${styles.catalog}`}>
      <header className={styles.intro}>
        <div className={styles.introTitle}>
          <p className="eyebrow">Art Institute of Chicago</p>
          <h1 className="page-title">Explore the archive</h1>
        </div>
        <p>Browse public-domain prints from the museum’s collection and hang your favorites together on a wall.</p>
      </header>

      <form className={styles.searchForm} onSubmit={(event) => {
        event.preventDefault()
        catalog.applySearch()
      }}>
        <div className={styles.searchRow}>
          <label className={styles.searchLabel}>
            <span className={styles.label}>Search prints</span>
            <span className={styles.searchInput}>
              <svg viewBox="0 0 24 24" width="17" height="17" fill="none" aria-hidden="true">
                <circle cx="10.8" cy="10.8" r="6" stroke="currentColor" strokeWidth="1.7" />
                <path d="m15.2 15.2 4 4" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
              </svg>
              <input
                type="search"
                maxLength={120}
                value={catalog.searchInput}
                onChange={(event) => catalog.setSearchInput(event.target.value)}
                placeholder="Try Hokusai or woodblock"
              />
            </span>
          </label>
          {catalog.hasFilters && (
            <button type="button" className={styles.clear} onClick={catalog.clear}>Clear filters</button>
          )}
        </div>
        <div className={styles.filters}>
          {catalogFilters.map(({ key, label, options }) => (
            <label key={key}>
              <span className={styles.label}>{label}</span>
              <select value={search[key]} onChange={(event) => catalog.update({ [key]: event.target.value })}>
                <option value="">All</option>
                {options.map(([value, title]) => <option value={value} key={value}>{title}</option>)}
              </select>
            </label>
          ))}
        </div>
      </form>

      <section className={styles.results} aria-label="Print results" aria-busy={isLoading}>
        <div className={styles.resultsBar}>
          <p className={styles.count} role="status">
            {query.data && !catalog.isSearchPending
              ? catalog.total > 0 && firstResult <= lastResult
                ? `${number.format(firstResult)}–${number.format(lastResult)} of ${number.format(catalog.total)} prints`
                : '0 prints'
              : ''}
          </p>
          <div className={styles.resultControls}>
            <label>
              <span className={styles.label}>Sort by</span>
              <select value={search.sort} onChange={(event) => {
                const nextSort = printSort.safeParse(event.target.value)
                if (nextSort.success) catalog.update({ sort: nextSort.data })
              }}>
                {Object.entries(printSorts).map(([value, title]) => <option value={value} key={value}>{title}</option>)}
              </select>
            </label>
            <label>
              <span className={styles.label}>Per page</span>
              <select value={search.size} onChange={(event) => catalog.update({ size: Number(event.target.value) })}>
                {pageSizes.map((size) => <option value={size} key={size}>{size}</option>)}
              </select>
            </label>
          </div>
        </div>

        {query.data?.source === 'snapshot' && !isLoading && (
          <p className={styles.snapshotNotice}>Showing the bundled museum snapshot while the live catalog is unavailable.</p>
        )}
        {isOffline && !query.data && <MuseumOfflineNotice subject="this selection from the museum catalog" />}
        {isOffline && query.data && <p className="feedback" role="status">You’re viewing cached results.</p>}
        {isLoading && <p className="feedback" role="status">Loading prints…</p>}
        {!isLoading && !isOffline && query.isError && (
          <div className="feedback" role="alert">
            <p>The museum catalog couldn’t load.</p>
            <button className="button secondary" type="button" onClick={() => void query.refetch()}>Try again</button>
          </div>
        )}
        {!isLoading && query.data && catalog.total === 0 && (
          <div className="feedback">
            <p>No prints match your search.</p>
            {catalog.hasFilters && <button className="button secondary" type="button" onClick={catalog.clear}>Clear filters</button>}
          </div>
        )}
        {!isLoading && query.data && query.data.data.length > 0 && (
          <ul className={styles.grid}>
            {query.data.data.map((print) => <PrintCard key={print.id} print={print} catalogSearch={catalog.catalogSearch} />)}
          </ul>
        )}
        {!isLoading && query.data && catalog.pageCount > 1 && (
          <nav className={styles.pagination} aria-label="Print results pages">
            <button className="button secondary" type="button" disabled={search.page === 1} onClick={() => catalog.update({ page: search.page - 1 })}>
              ← Previous
            </button>
            <span>Page {Math.min(search.page, catalog.pageCount)} of {catalog.pageCount}</span>
            <button className="button secondary" type="button" disabled={search.page >= catalog.pageCount} onClick={() => catalog.update({ page: search.page + 1 })}>
              Next →
            </button>
          </nav>
        )}
        {!isLoading && query.data && catalog.total > catalog.accessibleTotal && (
          <p className={styles.windowNote}>The museum makes the first {number.format(catalog.accessibleTotal)} matches available. Refine your search to explore more.</p>
        )}
      </section>
    </div>
  )
}
