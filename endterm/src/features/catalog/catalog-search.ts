import { z } from 'zod'
import { printResultWindow, type PrintSearch } from '@/common/api/requests/prints'

export const printFilters = {
  origin: {
    label: 'Place of origin',
    options: { Japan: 'Japan', France: 'France', Italy: 'Italy', Netherlands: 'Netherlands', England: 'England' },
  },
  technique: {
    label: 'Technique',
    options: { 'woodblock print': 'Woodblock', etching: 'Etching', lithograph: 'Lithograph', engraving: 'Engraving' },
  },
  artist: {
    label: 'Artist',
    options: { '31492': 'Katsushika Hokusai', '34950': 'Utagawa Hiroshige II', '33890': 'Mary Cassatt' },
  },
  period: {
    label: 'Period',
    options: { '1500': '16th century', '1600': '17th century', '1700': '18th century', '1800': '19th century', '1900': '20th century' },
  },
  style: {
    label: 'Style',
    options: { 'Japanese (culture or style)': 'Japanese', Impressionism: 'Impressionism' },
  },
} satisfies Record<string, { label: string; options: Record<string, string> }>

const filterKeys = ['origin', 'technique', 'artist', 'period', 'style'] as const

export const catalogFilters = filterKeys.map((key) => ({
  key,
  label: printFilters[key].label,
  options: Object.entries(printFilters[key].options),
}))

export const printSorts = {
  relevance: 'Relevance',
  oldest: 'Oldest first',
  newest: 'Newest first',
  title: 'Title (A–Z)',
}

export const pageSizes = [8, 20, 40] as const

export const searchText = z.string().trim().max(120)

const filterValue = (options: object) =>
  z.string().refine((value) => Object.hasOwn(options, value)).catch('')

export const printSort = z.enum(['relevance', 'oldest', 'newest', 'title'])

const printSearchSchema = z.object({
  q: searchText.catch(''),
  origin: filterValue(printFilters.origin.options),
  technique: filterValue(printFilters.technique.options),
  artist: filterValue(printFilters.artist.options),
  period: filterValue(printFilters.period.options),
  style: filterValue(printFilters.style.options),
  sort: printSort.catch('relevance'),
  page: z.coerce.number().int().positive().catch(1),
  size: z.coerce.number().refine((value) => pageSizes.some((size) => size === value)).catch(pageSizes[0]),
})

const printSearchDefaults = printSearchSchema.parse({})

export function parsePrintSearch(params: URLSearchParams): PrintSearch {
  const search = printSearchSchema.parse(Object.fromEntries(params))
  const page = Math.min(search.page, Math.floor(printResultWindow / search.size))

  return { ...search, page }
}

export function serializePrintSearch(search: PrintSearch) {
  const keys = ['q', ...filterKeys, 'sort', 'page', 'size'] as const
  const params = new URLSearchParams()

  for (const key of keys) {
    if (search[key] !== printSearchDefaults[key]) params.set(key, String(search[key]))
  }

  return params
}
