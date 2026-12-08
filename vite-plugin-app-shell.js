import crypto from 'node:crypto'

const STATIC_PRECACHE = [
  '/',
  '/index.html',
  '/manifest.webmanifest',
  '/favicon.svg',
  '/icons/icon.svg',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
  '/icons/icon-maskable-512.png',
  '/icons/apple-touch-icon.png',
]

function buildServiceWorker(precache, version) {
  return `/* Wygenerowane automatycznie przez vite-plugin-app-shell.js */
const CACHE_NAME = 'domowy-barek-${version}'
const PRECACHE = ${JSON.stringify(precache)}
const SHELL_URL = '/'

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE_NAME)
      await cache.addAll(PRECACHE)
      await self.skipWaiting()
    })(),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys()
      await Promise.all(
        keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key)),
      )
      await self.clients.claim()
    })(),
  )
})

self.addEventListener('fetch', (event) => {
  const request = event.request
  if (request.method !== 'GET') return

  const url = new URL(request.url)
  if (url.origin !== self.location.origin) return
  if (url.pathname.startsWith('/api/')) return
  if (url.pathname === '/sw.js') return

  if (request.mode === 'navigate') {
    event.respondWith(
      (async () => {
        const cache = await caches.open(CACHE_NAME)
        try {
          const response = await fetch(request)
          if (response && response.ok) {
            await cache.put(SHELL_URL, response.clone())
            return response
          }
          return (
            (await cache.match(SHELL_URL, { ignoreSearch: true })) ||
            (await cache.match('/index.html', { ignoreSearch: true })) ||
            response
          )
        } catch {
          return (
            (await cache.match(SHELL_URL, { ignoreSearch: true })) ||
            (await cache.match('/index.html', { ignoreSearch: true })) ||
            Response.error()
          )
        }
      })(),
    )
    return
  }

  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE_NAME)
      const cached = await cache.match(request, { ignoreVary: true })
      if (cached) return cached
      try {
        const response = await fetch(request)
        if (response && response.ok) {
          await cache.put(request, response.clone())
        }
        return response
      } catch {
        return Response.error()
      }
    })(),
  )
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  event.waitUntil(
    self.clients
      .matchAll({ type: 'window', includeUncontrolled: true })
      .then((clients) => {
        const existing = clients.find((client) => client.url.startsWith(self.location.origin))
        if (existing) return existing.focus()
        return self.clients.openWindow('/')
      }),
  )
})
`
}

/** Generuje manifest aplikacji (sw.js) z listą plików do cache'owania offline. */
export default function appShellPlugin() {
  return {
    name: 'domowy-barek-app-shell',
    apply: 'build',
    generateBundle(_options, bundle) {
      const assets = Object.keys(bundle)
        .filter((fileName) => /\.(js|css)$/.test(fileName))
        .sort()
        .map((fileName) => `/${fileName}`)

      const precache = [...STATIC_PRECACHE, ...assets]
      const version = crypto
        .createHash('sha256')
        .update(`${Date.now()}|${precache.join('|')}`)
        .digest('hex')
        .slice(0, 10)

      this.emitFile({
        type: 'asset',
        fileName: 'sw.js',
        source: buildServiceWorker(precache, version),
      })
    },
  }
}
