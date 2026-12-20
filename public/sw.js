const CACHE_NAME = 'chiflow-v7'

// Only static, non-data assets are pre-cached. Dashboard pages are NOT
// pre-cached because they render live data from the database.
const ASSETS = ['/auth/login']

// Logo images are NOT pre-cached — they change based on theme (light/dark)
// and must always be fetched fresh from the network.
const LOGO_PATTERN = /\/images\/logo-chiflow-/

// Static build assets can safely be served cache-first.
const STATIC_PATTERN = /\/_next\/static\/|\/images\/|\/icons\/|\.(?:css|js|woff2?|png|jpg|jpeg|svg|ico|webp)$/

// Navigation and RSC payload requests must always be network-first so that
// freshly confirmed transactions appear immediately on every page.
function isDataRequest(request) {
  if (request.mode === 'navigate') return true
  const url = new URL(request.url)
  if (url.searchParams.has('_rsc')) return true
  return false
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS))
  )
  self.skipWaiting()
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

  // Pages and RSC payloads: network-first, cache only as offline fallback.
  if (isDataRequest(event.request)) {
    event.respondWith(
      fetch(event.request).then((response) => {
        if (response && response.status === 200) {
          const responseClone = response.clone()
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(event.request, responseClone)
          })
        }
        return response
      }).catch(() => {
        return caches.match(event.request).then((cached) => cached || caches.match('/auth/login'))
      })
    )
    return
  }

  // Static assets: cache-first with network fallback.
  if (STATIC_PATTERN.test(event.request.url)) {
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
        })
      })
    )
    return
  }

  // Everything else: straight to the network.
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
