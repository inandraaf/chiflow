const CACHE_NAME = 'chiflow-v6'
const ASSETS = [
  '/',
  '/auth/login',
  '/dashboard',
  '/dashboard/recurring-bills',
  '/dashboard/bill-payments',
]

// Logo images are NOT pre-cached — they change based on theme (light/dark)
// and must always be fetched fresh from the network.
const LOGO_PATTERN = /\/images\/logo-chiflow-/

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS))
  )
})

self.addEventListener('fetch', (event) => {
  // Skip non-GET requests
  if (event.request.method !== 'GET') return

  // Skip API requests (don't cache dynamic data)
  if (event.request.url.includes('/api/')) return

  // Logo images: network-first so theme changes are reflected immediately
  if (LOGO_PATTERN.test(event.request.url)) {
    event.respondWith(
      fetch(event.request).then((response) => {
        if (!response || response.status !== 200) {
          return caches.match(event.request).then((cached) => cached || response)
        }
        const responseClone = response.clone()
        caches.open(CACHE_NAME).then((cache) => {
          cache.put(event.request, responseClone)
        })
        return response
      }).catch(() => {
        return caches.match(event.request)
      })
    )
    return
  }

  // Other assets: cache-first with network fallback
  event.respondWith(
    caches.match(event.request).then((cachedResponse) => {
      if (cachedResponse) return cachedResponse

      return fetch(event.request).then((networkResponse) => {
        if (!networkResponse || networkResponse.status !== 200) {
          return networkResponse
        }
        const responseClone = networkResponse.clone()
        caches.open(CACHE_NAME).then((cache) => {
          cache.put(event.request, responseClone)
        })
        return networkResponse
      }).catch(() => {
        return caches.match('/')
      })
    })
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))
      )
    }).then(() => {
      return self.clients.claim()
    })
  )
})
