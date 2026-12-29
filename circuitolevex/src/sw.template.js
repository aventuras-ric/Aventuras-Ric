// Generado al compilar. Cada versión tiene su propia caché y elimina las anteriores.
const CACHE = 'levex-__ID__'
const FILES = __FILES__
const EXTRA = ['/offline.html', '/img/logo-mini.webp', '/img/logo.webp']

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll([...FILES, ...EXTRA].map((u) => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()))
})
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()))
})
self.addEventListener('fetch', (e) => {
  const { request } = e
  const url = new URL(request.url)
  // Los datos (Supabase) y todo lo externo van siempre directos a la red, sin caché.
  if (request.method !== 'GET' || url.origin !== location.origin) return
  if (request.mode === 'navigate') {
    e.respondWith(fetch(request).catch(() => caches.match('/offline.html')))
  } else if (FILES.includes(url.pathname) || EXTRA.includes(url.pathname)) {
    e.respondWith(caches.match(url.pathname).then((r) => r || fetch(request)))
  }
})
