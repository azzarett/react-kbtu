import { skipToken, useQuery } from '@tanstack/react-query'
import { Link, useLocation, useParams } from 'react-router-dom'
import { z } from 'zod'
import { ApiError } from '@/common/api/request'
import { getPrint, printQueryKeys } from '@/common/api/requests/prints'
import { HangPrint } from '@/features/walls/hang-print'
import { ArtistRecord } from './artist-record'
import { MuseumOfflineNotice } from './museum-offline-notice'
import { PrintImage } from './print-image'
import styles from './print-view.module.css'

const printIdSchema = z.string().regex(/^[1-9]\d*$/).transform(Number).pipe(z.number().int().positive())
const catalogLocationSchema = z.object({ catalogSearch: z.string().startsWith('?').or(z.literal('')) })

export default function PrintView() {
  const { id } = useParams()
  const printId = printIdSchema.safeParse(id).data
  const location = useLocation()
  const catalogSearch = catalogLocationSchema.safeParse(location.state).data?.catalogSearch ?? ''
  const query = useQuery({
    queryKey: printQueryKeys.detail(printId),
    queryFn: printId === undefined ? skipToken : ({ signal }) => getPrint(printId, signal),
    refetchOnReconnect: (current) => current.state.data?.source === 'snapshot' ? 'always' : true,
    retry: (count, error) => count < 1 && !(error instanceof ApiError && error.status === 404),
  })

  const print = query.data
  const missing = printId === undefined || (query.error instanceof ApiError && query.error.status === 404)
  const isOffline = query.isPaused || (query.isError && !navigator.onLine)
  const metadata = print ? [
    ['Artist', print.artist_display ?? print.artist_title],
    ['Date', print.date_display],
    ['Medium', print.medium_display],
    ['Dimensions', print.dimensions],
    ['Place of origin', print.place_of_origin],
    ['Style', print.style_title],
    ['Classification', print.classification_title],
    ['Department', print.department_title],
    ['Collection credit', print.credit_line],
    ['Accession number', print.main_reference_number],
  ] : []

  return (
    <div className={`container ${styles.detail}`}>
      <Link className={styles.back} to={{ pathname: '/prints', search: catalogSearch }}>← Back to the archive</Link>
      {missing ? (
        <section className="feedback">
          <h1>Print unavailable</h1>
          <p>This print isn’t in the public-domain catalog.</p>
        </section>
      ) : (
        <>
          {isOffline && !print && <MuseumOfflineNotice subject="this museum record" />}
          {isOffline && print && <p className="feedback" role="status">You’re viewing a cached museum record.</p>}
          {!isOffline && query.isPending && <p className="feedback" role="status">Loading museum record…</p>}
          {!isOffline && query.isError && (
            <div className="feedback" role="alert">
              <p>The museum record couldn’t load.</p>
              <button type="button" className="button secondary" onClick={() => void query.refetch()}>Try again</button>
            </div>
          )}
          {print?.source === 'snapshot' && <p className={styles.snapshotNotice}>Showing the museum snapshot record.</p>}
          {print && (
            <article className={styles.record}>
              <PrintImage
                key={print.id}
                print={print}
                alt={print.thumbnail?.alt_text ?? print.title}
                width={843}
                className={styles.image}
                showCredit
              />
              <div className={styles.info}>
                <p className="eyebrow">{print.artwork_type_title ?? 'Print'}</p>
                <h1 className="page-title">{print.title}</h1>
                <dl className={styles.metadata}>
                  {metadata.map(([label, value]) => (
                    <div key={label}>
                      <dt>{label}</dt>
                      <dd>{value || 'Unrecorded'}</dd>
                    </div>
                  ))}
                </dl>
                <HangPrint print={{ id: print.id, title: print.title, imageId: print.image_id }} />
                <a className={styles.source} href={`https://www.artic.edu/artworks/${print.id}`} target="_blank" rel="noreferrer">
                  View museum record ↗
                </a>
                {print.artist_id && <ArtistRecord id={print.artist_id} />}
              </div>
            </article>
          )}
        </>
      )}
    </div>
  )
}
