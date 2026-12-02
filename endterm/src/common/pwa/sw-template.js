const version = '__VERSION__'
const files = __PRECACHE__
const prefix = 'kbtu-printroom-'
const shell = prefix + 'shell-' + version
const records = prefix + 'museum-' + version
const base = self.registration.scope
self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(shell).then((cache) => cache.addAll(files)))
})
self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys()) {
        if (key.startsWith(prefix) && key !== shell && key !== records) await caches.delete(key)
      }
      await self.clients.claim()
    })(),
  )
})
async function museum(request) {
  const cache = await caches.open(records)
  try {
    const response = await fetch(request)
    if (response.ok) {
      try {
        await cache.put(request, response.clone())
        const keys = await cache.keys()
        if (keys.length > 80) await cache.delete(keys[0])
      } catch {
        // Storage quota or private browsing must not discard a live response.
      }
    } else if (response.status >= 500 || response.status === 429 || response.status === 403) {
      return (await cache.match(request)) || response
    }
    return response
  } catch {
    return (
      (await cache.match(request)) ||
      Response.json({ error: 'This print has not been cached.' }, { status: 503 })
    )
  }
}
self.addEventListener('fetch', (event) => {
  const request = event.request
  if (request.method !== 'GET' || request.headers.has('authorization')) return
  const url = new URL(request.url)
  if (
    url.origin === 'https://api.artic.edu' &&
    /^\/api\/v1\/(artworks|agents|artists)\//.test(url.pathname)
  ) {
    event.respondWith(museum(request))
  } else if (request.url.startsWith(base)) {
    event.respondWith(
      (async () => {
        const cache = await caches.open(shell)
        const entry = new URL('index.html', base).href
        if (
          request.mode === 'navigate' &&
          (url.pathname === new URL(base).pathname || url.pathname === new URL(entry).pathname)
        )
          return (await cache.match(entry)) || fetch(request)
        // These versioned, public build files are identical for every request origin.
        const cached = await cache.match(request, { ignoreVary: true })
        if (cached) return cached
        try {
          return await fetch(request)
        } catch {
          return request.mode === 'navigate'
            ? await cache.match(new URL('offline.html', base).href)
            : Response.error()
        }
      })(),
    )
  }
})
