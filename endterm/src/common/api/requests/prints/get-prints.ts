import { request } from '@/common/api/request'
import { findSnapshotPrints, withMuseumSnapshot } from './museum-snapshot'
import { printsResponse } from '@/common/api/responses/print.response'

export const printArtworkTypeId = 18
export const printResultWindow = 1_000

export interface PrintSearch {
  q: string
  origin: string
  technique: string
  artist: string
  style: string
  period: string
  sort: 'relevance' | 'oldest' | 'newest' | 'title'
  page: number
  size: number
}

const summaryFields = 'id,title,image_id,artist_title,date_display,classification_title,thumbnail'

const sortFields = {
  relevance: { _score: 'desc' },
  oldest: { date_start: 'asc' },
  newest: { date_start: 'desc' },
  title: { 'title.keyword': 'asc' },
} satisfies Record<PrintSearch['sort'], Record<string, 'asc' | 'desc'>>

function buildFilters(search: PrintSearch) {
  const baseFilters = [
    { term: { artwork_type_id: printArtworkTypeId } },
    { term: { is_public_domain: true } },
    { exists: { field: 'image_id' } },
  ]
  const matchingFields = [
    ['place_of_origin', search.origin],
    ['classification_titles', search.technique],
    ['style_title', search.style],
  ]
  const phraseFilters = matchingFields.flatMap(([field, value]) =>
    value ? [{ match_phrase: { [field]: value } }] : [],
  )
  const century = Number(search.period)
  const periodFilters = search.period
    ? [{ range: { date_start: { lte: century + 99 } } }, { range: { date_end: { gte: century } } }]
    : []
  const artistFilters = search.artist ? [{ term: { artist_id: Number(search.artist) } }] : []

  return [...baseFilters, ...phraseFilters, ...periodFilters, ...artistFilters]
}

export async function getPrints(search: PrintSearch, signal: AbortSignal) {
  const textQuery = search.q
    ? [{
        multi_match: {
          query: search.q,
          fields: ['title^3', 'artist_title^2', 'classification_titles', 'place_of_origin', 'style_title'],
          operator: 'and',
        },
      }]
    : []
  const sort = [sortFields[search.sort], { id: 'asc' }]

  const { data, source } = await withMuseumSnapshot(signal, async () => {
    const response = await request('artworks/search', {
      params: JSON.stringify({
        fields: summaryFields,
        page: search.page,
        limit: search.size,
        query: { bool: { filter: buildFilters(search), must: textQuery } },
        sort,
      }),
    }, signal)
    return printsResponse.parse(response)
  }, (snapshot) => findSnapshotPrints(snapshot, search))

  return { ...data, source }
}
