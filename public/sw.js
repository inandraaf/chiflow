const CACHE_NAME = 'chiflow-v1'
const ASSETS = [
  '/',
  '/auth/login',
  '/dashboard',
  '/dashboard/recurring-bills',
  '/dashboard/bill-payments',
  '/images/logo-chiflow.png',
  '/images/logo-chiflow-2.png',
]

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS))
  )
})

self.addEventListener('fetch', (event) => {
  event.respondWith(
    caches.match(event.request).then((response) => {
      if (response) return response
      return fetch(event.request)
    })
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))
      )
    })
  )
})
