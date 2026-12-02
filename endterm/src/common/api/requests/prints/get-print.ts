import { ApiError, request } from '@/common/api/request'
import { printResponse } from '@/common/api/responses/print.response'
import { findSnapshotPrint, withMuseumSnapshot } from './museum-snapshot'
import { printArtworkTypeId } from './get-prints'

const fields = [
  'id', 'title', 'image_id', 'artist_title', 'date_display', 'classification_title',
  'artwork_type_id', 'artwork_type_title', 'is_public_domain', 'thumbnail', 'artist_id', 'artist_display',
  'credit_line', 'department_title', 'dimensions', 'main_reference_number',
  'medium_display', 'place_of_origin', 'style_title',
].join(',')

export async function getPrint(id: number, signal: AbortSignal) {
  const result = await withMuseumSnapshot(signal, async () => {
    const response = await request(`artworks/${id}`, { fields }, signal)
    const { data } = printResponse.parse(response)

    if (data.artwork_type_id !== printArtworkTypeId || !data.is_public_domain || !data.image_id) {
      throw new ApiError(404)
    }

    return { ...data, image_id: data.image_id }
  }, (snapshot) => findSnapshotPrint(snapshot, id))
  return { ...result.data, source: result.source }
}
