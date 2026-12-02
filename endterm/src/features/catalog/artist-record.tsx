import { useQuery } from '@tanstack/react-query'
import { getArtist, printQueryKeys } from '@/common/api/requests/prints'
import styles from './print-view.module.css'

export function ArtistRecord({ id }: { id: number }) {
  const query = useQuery({
    queryKey: printQueryKeys.artist(id),
    queryFn: ({ signal }) => getArtist(id, signal),
    refetchOnReconnect: (current) => current.state.data?.source === 'snapshot' ? 'always' : true,
  })
  const artist = query.data
  const isOffline = query.isPaused || (query.isError && !navigator.onLine)

  return (
    <section className={styles.artist} aria-label="Artist record">
      <h2>Artist record</h2>
      {artist?.source === 'snapshot' && <p>From the museum snapshot.</p>}
      {artist ? (
        <dl>
          <div><dt>Artist</dt><dd>{artist.title}</dd></div>
          {artist.birth_date !== null && <div><dt>Born</dt><dd>{formatYear(artist.birth_date)}</dd></div>}
          {artist.death_date !== null && <div><dt>Died</dt><dd>{formatYear(artist.death_date)}</dd></div>}
        </dl>
      ) : isOffline ? (
        <p role="status">The artist record is unavailable offline.</p>
      ) : query.isPending ? (
        <p role="status">Loading artist record…</p>
      ) : query.isError ? (
        <div role="alert">
          <p>The artist record couldn’t load.</p>
          <button type="button" className="secondary" onClick={() => void query.refetch()}>Retry artist record</button>
        </div>
      ) : null}
    </section>
  )
}

function formatYear(year: number) {
  return year < 0 ? `${Math.abs(year)} BCE` : String(year)
}
