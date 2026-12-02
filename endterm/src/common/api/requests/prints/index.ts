import type { PrintSearch } from './get-prints'

export { getArtist } from './get-artist'
export { getPrint } from './get-print'
export { getPrints, printResultWindow, type PrintSearch } from './get-prints'

export const printQueryKeys = {
  list: (search: PrintSearch) => ['prints', 'list', search] as const,
  detail: (id: number | undefined) => ['prints', 'detail', id] as const,
  artist: (id: number) => ['prints', 'artist', id] as const,
}

export function printImageUrl(imageId: string, width: number) {
  return `https://www.artic.edu/iiif/2/${encodeURIComponent(imageId)}/full/${width},/0/default.jpg`
}
