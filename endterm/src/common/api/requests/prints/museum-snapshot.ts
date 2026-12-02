import { z } from 'zod'
import { ApiError } from '@/common/api/request'
import { artistResponse } from '@/common/api/responses/artist.response'
import { printResponse } from '@/common/api/responses/print.response'
import type { PrintSearch } from './get-prints'

const snapshotPrint = printResponse.shape.data.extend({
  image_id: z.string().min(1),
  artwork_type_id: z.literal(18),
  is_public_domain: z.literal(true),
  date_start: z.number().int().nullish(),
  date_end: z.number().int().nullish(),
  classification_titles: z.array(z.string()).nullish(),
})

const snapshotResponse = z.object({
  source: z.literal('https://api.artic.edu/api/v1/'),
  fetchedOn: z.iso.datetime(),
  prints: z.array(snapshotPrint).min(160),
  artists: z.array(artistResponse.shape.data),
})

type Snapshot = z.infer<typeof snapshotResponse>
type SnapshotPrint = z.infer<typeof snapshotPrint>

let snapshotRequest: Promise<Snapshot> | undefined

function loadSnapshot() {
  snapshotRequest ??= fetch(`${import.meta.env.BASE_URL}data/museum-snapshot.json`)
    .then(async (response) => {
      if (!response.ok) throw new ApiError(response.status)
      return snapshotResponse.parse(await response.json())
    })
    .catch((error: unknown) => {
      snapshotRequest = undefined
      throw error
    })

  return snapshotRequest
}

function canUseSnapshot(error: unknown) {
  return error instanceof TypeError || (
    error instanceof ApiError && (error.status === 403 || error.status === 429 || error.status >= 500)
  )
}

export async function withMuseumSnapshot<T>(
  signal: AbortSignal,
  live: () => Promise<T>,
  findSnapshot: (snapshot: Snapshot) => T | undefined,
) {
  try {
    return { data: await live(), source: 'live' as const }
  } catch (error) {
    signal.throwIfAborted()
    if (!canUseSnapshot(error)) throw error

    let alternative: T | undefined
    try {
      alternative = findSnapshot(await loadSnapshot())
    } catch {
      throw error
    }

    signal.throwIfAborted()
    if (alternative === undefined) throw error
    return { data: alternative, source: 'snapshot' as const }
  }
}

function words(value: string | null | undefined): string[] {
  return value?.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []
}

function containsPhrase(value: string | null | undefined, phrase: string) {
  return ` ${words(value).join(' ')} `.includes(` ${words(phrase).join(' ')} `)
}

function matchesFilters(print: SnapshotPrint, search: PrintSearch) {
  if (search.origin && !containsPhrase(print.place_of_origin, search.origin)) return false
  if (search.style && !containsPhrase(print.style_title, search.style)) return false
  if (search.technique && ![print.classification_title, ...(print.classification_titles ?? [])]
    .some((value) => containsPhrase(value, search.technique))) return false
  if (search.artist && print.artist_id !== Number(search.artist)) return false
  if (search.period) {
    const century = Number(search.period)
    if (print.date_start == null || print.date_end == null) return false
    if (print.date_start > century + 99 || print.date_end < century) return false
  }
  return true
}

function relevance(print: SnapshotPrint, terms: string[]) {
  if (terms.length === 0) return 1
  const fields = [
    { value: print.title, weight: 3 },
    { value: print.artist_title, weight: 2 },
    { value: print.place_of_origin, weight: 1 },
    { value: print.style_title, weight: 1 },
    ...(print.classification_titles ?? []).map((value) => ({ value, weight: 1 })),
  ]
  return fields.reduce((score, field) => {
    const tokens = words(field.value)
    return terms.every((term) => tokens.includes(term)) ? score + field.weight : score
  }, 0)
}

export function findSnapshotPrints(snapshot: Snapshot, search: PrintSearch) {
  const terms = words(search.q)
  const matches = snapshot.prints
    .filter((print) => matchesFilters(print, search))
    .map((print) => ({ print, relevance: relevance(print, terms) }))
    .filter((record) => record.relevance > 0)

  const { sort } = search
  if (sort === 'oldest') {
    matches.sort(({ print: a }, { print: b }) =>
      (a.date_start ?? Infinity) - (b.date_start ?? Infinity) || a.id - b.id)
  } else if (sort === 'newest') {
    matches.sort(({ print: a }, { print: b }) =>
      (b.date_start ?? -Infinity) - (a.date_start ?? -Infinity) || a.id - b.id)
  } else if (sort === 'title') {
    matches.sort(({ print: a }, { print: b }) => a.title.localeCompare(b.title, 'en') || a.id - b.id)
  } else {
    matches.sort((a, b) => b.relevance - a.relevance)
  }

  const total = matches.length
  if (total === 0 && navigator.onLine === false) return undefined

  const start = (search.page - 1) * search.size
  return {
    data: matches.slice(start, start + search.size).map(({ print }) => print),
    pagination: { total, total_pages: Math.ceil(total / search.size) },
  }
}

export function findSnapshotPrint(snapshot: Snapshot, id: number) {
  return snapshot.prints.find((print) => print.id === id)
}

export function findSnapshotArtist(snapshot: Snapshot, id: number) {
  return snapshot.artists.find((artist) => artist.id === id)
}
