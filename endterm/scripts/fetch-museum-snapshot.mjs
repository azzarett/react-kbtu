import { execFileSync } from 'node:child_process'
import { writeFile } from 'node:fs/promises'

const api = 'https://api.artic.edu/api/v1/'
const baseFilters = [
  { term: { artwork_type_id: 18 } },
  { term: { is_public_domain: true } },
  { exists: { field: 'image_id' } },
]
const printFields = [
  'id', 'title', 'image_id', 'artist_id', 'artist_title', 'artist_display',
  'date_display', 'date_start', 'date_end', 'classification_title', 'classification_titles',
  'artwork_type_id', 'artwork_type_title', 'is_public_domain', 'thumbnail', 'credit_line',
  'department_title', 'dimensions', 'main_reference_number', 'medium_display',
  'place_of_origin', 'style_title',
].join(',')
const featuredIds = [24645, 26577, 30283, 26027]

function request(path, params) {
  const url = new URL(path, api)
  url.search = new URLSearchParams(params).toString()
  return JSON.parse(execFileSync('curl', ['--fail', '--silent', '--show-error', '--max-time', '30', url.href], {
    encoding: 'utf8',
    maxBuffer: 3 * 1024 * 1024,
  }))
}

function search(page, limit, filters = []) {
  return request('artworks/search', {
    params: JSON.stringify({
      fields: printFields,
      page,
      limit,
      query: { bool: { filter: [...baseFilters, ...filters], must: [] } },
      sort: [{ _score: 'desc' }, { id: 'asc' }],
    }),
  }).data
}

const prints = new Map()
function add(records) {
  for (const record of records) {
    if (record.artwork_type_id !== 18 || !record.is_public_domain || !record.image_id) {
      throw new Error(`Artwork ${record.id} is outside the public-domain print collection.`)
    }
    if (record.thumbnail) {
      record.thumbnail = { alt_text: record.thumbnail.alt_text, lqip: record.thumbnail.lqip }
    }
    if (!prints.has(record.id)) prints.set(record.id, record)
  }
}

add(search(1, 80))
add(search(2, 80))
add(request('artworks', { ids: featuredIds.join(','), fields: printFields }).data)
for (const artist of [31492, 34950, 33890]) {
  add(search(1, 8, [{ term: { artist_id: artist } }]))
}
for (const place of ['Netherlands', 'England']) {
  add(search(1, 8, [{ match_phrase: { place_of_origin: place } }]))
}

const artistIds = [...new Set([...prints.values()].map((print) => print.artist_id).filter((id) => id > 0))]
const artists = []
for (let offset = 0; offset < artistIds.length; offset += 30) {
  const ids = artistIds.slice(offset, offset + 30).join(',')
  artists.push(...request('agents', { ids, fields: 'id,title,birth_date,death_date' }).data)
}

if (prints.size < 160 || !featuredIds.every((id) => prints.has(id))) {
  throw new Error('Museum snapshot is missing required print coverage.')
}

const snapshot = {
  source: api,
  fetchedOn: new Date().toISOString(),
  license: 'https://creativecommons.org/publicdomain/zero/1.0/',
  prints: [...prints.values()],
  artists,
}
const output = new URL('../public/data/museum-snapshot.json', import.meta.url)
await writeFile(output, JSON.stringify(snapshot) + '\n')
console.log(`Wrote ${prints.size} public-domain prints and ${artists.length} museum artist records.`)
