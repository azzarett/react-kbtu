import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { after, before, test } from 'node:test'
import { createServer } from 'vite'

let vite
let search
let prints

before(async () => {
  vite = await createServer({ server: { middlewareMode: true, ws: false, watch: null }, configFile: 'vite.config.ts' })
  search = await vite.ssrLoadModule('/src/features/catalog/catalog-search.ts')
  prints = await vite.ssrLoadModule('/src/common/api/requests/prints/index.ts')
})

after(async () => vite?.close())

test('restores catalog filters and resets invalid URL values', () => {
  const raw = new URLSearchParams('q=+great+wave+&origin=Japan&artist=31492&technique=woodblock+print&period=1800&sort=oldest&size=20&page=2')
  const state = search.parsePrintSearch(raw)

  assert.equal(state.q, 'great wave')
  assert.equal(state.page, 2)
  assert.equal(state.size, 20)
  assert.equal(state.technique, 'woodblock print')
  assert.deepEqual(search.parsePrintSearch(search.serializePrintSearch(state)), state)

  const invalid = search.parsePrintSearch(new URLSearchParams('page=-1&size=1001&sort=recent&origin=wrong'))
  assert.equal(invalid.page, 1)
  assert.equal(invalid.origin, '')
  assert.equal(invalid.size, 8)
  assert.equal(invalid.sort, 'relevance')
})

test('limits requested pages to the museum’s 1,000-result window', () => {
  for (const size of search.pageSizes) {
    const state = search.parsePrintSearch(new URLSearchParams({ size, page: 9999 }))
    assert.equal(state.size, size)
    assert.equal(state.page * size, 1000)
  }
})

test('requires text matches and sends each selected filter and all metadata sorts to the API', async (context) => {
  const mock = context.mock.method(globalThis, 'fetch', async () => new Response(JSON.stringify({
    data: [],
    pagination: { total: 0, total_pages: 0 },
  })))
  const params = 'q=great+wave&origin=Japan&artist=31492&technique=woodblock+print&style=Japanese+(culture+or+style)&period=1800&page=2&size=20'
  const sorts = {
    oldest: { date_start: 'asc' },
    newest: { date_start: 'desc' },
    title: { 'title.keyword': 'asc' },
  }

  for (const [sort, order] of Object.entries(sorts)) {
    const state = search.parsePrintSearch(new URLSearchParams(`${params}&sort=${sort}`))
    const controller = new AbortController()
    await prints.getPrints(state, controller.signal)

    const [url, options] = mock.mock.calls.at(-1).arguments
    assert.equal(url.origin, 'https://api.artic.edu')
    assert.equal(url.pathname, '/api/v1/artworks/search')
    assert.equal(options.signal.aborted, false)
    controller.abort()
    assert.equal(options.signal.reason, controller.signal.reason)

    const payload = JSON.parse(url.searchParams.get('params'))
    assert.equal(payload.page, 2)
    assert.equal(payload.limit, 20)
    assert.deepEqual(payload.sort, [order, { id: 'asc' }])
    assert.equal(payload.query.bool.must[0].multi_match.query, 'great wave')
    assert.deepEqual(payload.query.bool.filter, [
      { term: { artwork_type_id: 18 } },
      { term: { is_public_domain: true } },
      { exists: { field: 'image_id' } },
      { match_phrase: { place_of_origin: 'Japan' } },
      { match_phrase: { classification_titles: 'woodblock print' } },
      { match_phrase: { style_title: 'Japanese (culture or style)' } },
      { range: { date_start: { lte: 1899 } } },
      { range: { date_end: { gte: 1800 } } },
      { term: { artist_id: 31492 } },
    ])
  }
})

test('loads print details separately and rejects records outside the archive', async (context) => {
  const record = { id: 24645, title: 'Under the Wave off Kanagawa', image_id: 'image-id', artwork_type_id: 18, is_public_domain: true }
  const mock = context.mock.method(globalThis, 'fetch', async () => new Response(JSON.stringify({ data: record })))
  const signal = new AbortController().signal

  assert.equal((await prints.getPrint(24645, signal)).id, 24645)
  const [url] = mock.mock.calls[0].arguments
  assert.equal(url.pathname, '/api/v1/artworks/24645')
  assert.ok(url.searchParams.get('fields').includes('dimensions'))

  record.is_public_domain = false
  await assert.rejects(prints.getPrint(24645, signal), { status: 404 })
})

test('loads the artist’s date fields from the related agent endpoint', async (context) => {
  const record = { id: 31492, title: 'Katsushika Hokusai', birth_date: 1760, death_date: 1849 }
  const mock = context.mock.method(globalThis, 'fetch', async () => new Response(JSON.stringify({ data: record })))
  const controller = new AbortController()

  assert.deepEqual(await prints.getArtist(record.id, controller.signal), { ...record, source: 'live' })
  const [url, options] = mock.mock.calls[0].arguments
  assert.equal(url.pathname, '/api/v1/agents/31492')
  assert.equal(url.searchParams.get('fields'), 'id,title,birth_date,death_date')
  controller.abort()
  assert.equal(options.signal.reason, controller.signal.reason)
})

test('falls back to the real snapshot, filtering and sorting before pagination', async (context) => {
  const snapshot = await readFile(new URL('../public/data/museum-snapshot.json', import.meta.url), 'utf8')
  const original = JSON.parse(snapshot)
  const mock = context.mock.method(globalThis, 'fetch', async (url) => {
    if (String(url).endsWith('/data/museum-snapshot.json')) return new Response(snapshot)
    if (String(url).includes('/agents/')) return new Response(null, { status: 429 })
    if (String(url).includes('/artworks/24645?')) return new Response(null, { status: 403 })
    throw new TypeError('Network request failed')
  })
  const signal = new AbortController().signal
  const read = (query = '') => prints.getPrints(search.parsePrintSearch(new URLSearchParams(query)), signal)
  const first = await read()

  assert.equal(first.source, 'snapshot')
  assert.equal(first.pagination.total, original.prints.length)
  assert.equal(first.data.length, 8)
  assert.deepEqual(first.data.map(({ id }) => id), [89503, 111, 27, 65, 16, 20, 28, 24])
  const second = await read('page=2')
  assert.ok(second.data.every(({ id }) => first.data.every((print) => print.id !== id)))

  const matching = await read('q=hokusai&origin=Japan&artist=31492&technique=woodblock+print&period=1800&style=Japanese+(culture+or+style)&sort=title&size=20')
  assert.ok(matching.pagination.total > 0)
  const titles = matching.data.map((print) => print.title)
  assert.deepEqual(titles, titles.toSorted((a, b) => a.localeCompare(b, 'en')))
  assert.equal(matching.data.every((print) => print.artist_title === 'Katsushika Hokusai'), true)

  const detail = await prints.getPrint(24645, signal)
  assert.equal(detail.source, 'snapshot')
  assert.equal(detail.main_reference_number, '1925.3245')
  const artist = await prints.getArtist(detail.artist_id, signal)
  assert.equal(artist.source, 'snapshot')
  assert.equal(artist.birth_date, 1760)
  assert.equal(artist.death_date, 1849)
  const unavailableRecord = prints.getPrint(99999999, signal)
  await assert.rejects(unavailableRecord, TypeError)
  assert.equal(mock.mock.calls.filter(({ arguments: [url] }) => String(url).includes('/data/')).length, 1)
})

test('preserves a live missing-record response even for a snapshot ID', async (context) => {
  const mock = context.mock.method(globalThis, 'fetch', async () => new Response(null, { status: 404 }))
  const signal = new AbortController().signal

  await assert.rejects(prints.getPrint(24645, signal), { status: 404 })
  assert.equal(mock.mock.calls.length, 1)
})

test('keeps an uncached and unmatched offline search in the offline state', async (context) => {
  const snapshot = await readFile(new URL('../public/data/museum-snapshot.json', import.meta.url), 'utf8')
  context.mock.method(globalThis, 'fetch', async (url) => {
    if (String(url).includes('/data/')) return new Response(snapshot)
    return new Response(null, { status: 503 })
  })

  const searchState = search.parsePrintSearch(new URLSearchParams('q=nomatchingworktest'))
  const signal = new AbortController().signal
  assert.equal((await prints.getPrints(searchState, signal)).pagination.total, 0)

  Object.defineProperty(navigator, 'onLine', { value: false, configurable: true })
  try {
    await assert.rejects(prints.getPrints(searchState, signal), { status: 503 })
  } finally {
    delete navigator.onLine
  }
})
