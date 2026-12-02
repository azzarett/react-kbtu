import { useState } from 'react'
import { printImageUrl } from '@/common/api/requests/prints'
import type { PrintSummary } from '@/common/api/responses/print.response'
import { printReproductions } from './print-image-sources'
import styles from './print-image.module.css'

type PrintImageProps = {
  print: Pick<PrintSummary, 'id' | 'image_id' | 'thumbnail'>
  alt: string
  width: number
  loading?: 'eager' | 'lazy'
  className: string
  showCredit?: boolean
}

export function PrintImage({ print, alt, width, loading = 'eager', className, showCredit }: PrintImageProps) {
  const [failedRequests, setFailedRequests] = useState(0)
  const reproduction = failedRequests === 1 ? printReproductions[print.id] : undefined
  const isReference = reproduction && !reproduction.exact
  const showImage = failedRequests === 0 || reproduction
  const imageUrl = reproduction
    ? `${import.meta.env.BASE_URL}art/${reproduction.file}`
    : printImageUrl(print.image_id, width)
  const lqip = print.thumbnail?.lqip
  const preview = lqip?.startsWith('data:image/gif;base64,') ? lqip : undefined
  const imageFrame = (
    <div className={`${className} ${styles.frame}`}>
      {showImage ? (
        <>
          <img
            className={styles.image}
            src={imageUrl}
            alt={isReference && alt ? 'Reference impression of the same print' : alt}
            loading={loading}
            decoding="async"
            onError={() => setFailedRequests((count) => count + 1)}
          />
          {isReference && !showCredit && <span className={styles.referenceLabel}>Reference impression</span>}
        </>
      ) : (
        <div className={styles.fallback}>
          {preview && <img className={styles.preview} src={preview} alt="" />}
          <span>{preview ? 'Low-resolution preview' : 'Image unavailable'}</span>
        </div>
      )}
    </div>
  )

  if (!showCredit) return imageFrame

  return (
    <figure className={styles.figure}>
      {imageFrame}
      <figcaption>
        {isReference ? 'Reference impression' : 'Art Institute of Chicago'}
        {reproduction && (
          <>
            {' · '}
            {reproduction.commonsTitle ? (
              <a
                href={`https://commons.wikimedia.org/wiki/File:${encodeURIComponent(reproduction.commonsTitle.replaceAll(' ', '_'))}`}
                target="_blank"
                rel="noreferrer"
              >
                Wikimedia Commons
              </a>
            ) : 'Wikimedia Commons'}
          </>
        )}
        {' · Public domain'}
      </figcaption>
    </figure>
  )
}
