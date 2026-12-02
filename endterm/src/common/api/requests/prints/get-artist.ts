import { request } from '@/common/api/request'
import { findSnapshotArtist, withMuseumSnapshot } from './museum-snapshot'
import { artistResponse } from '@/common/api/responses/artist.response'

export async function getArtist(id: number, signal: AbortSignal) {
  const result = await withMuseumSnapshot(signal, async () => {
    const response = await request(`agents/${id}`, {
      fields: 'id,title,birth_date,death_date',
    }, signal)

    return artistResponse.parse(response).data
  }, (snapshot) => findSnapshotArtist(snapshot, id))
  return { ...result.data, source: result.source }
}
