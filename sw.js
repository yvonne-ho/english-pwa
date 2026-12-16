const CACHE = 'english-pwa-v2'
const shell = ['index.html','manifest.webmanifest','icon-180.png','icon-192.png',
  'icon-512.png','icon-maskable-512.png','content.json']
const url = path => new URL(path, self.registration.scope).href

self.addEventListener('install', event => event.waitUntil((async () => {
  const cache = await caches.open(CACHE)
  await cache.addAll(shell.map(path => new Request(url(path), {cache:'reload'})))
  await self.skipWaiting()
})()))

self.addEventListener('activate', event => event.waitUntil((async () => {
  const keys = await caches.keys()
  await Promise.all(keys.filter(k => k.startsWith('english-pwa-') && k !== CACHE)
    .map(k => caches.delete(k)))
  await self.clients.claim()
})()))

async function serve(path) {
  const cache = await caches.open(CACHE)
  const key = url(path)
  if (path !== 'content.json') return (await cache.match(key)) || fetch(key)
  try {
    const response = await fetch(key,{cache:'no-store'})
    if (!response.ok || !Array.isArray(await response.clone().json())) throw Error()
    await cache.put(key,response.clone()).catch(()=>{})
    return response
  } catch {
    return (await cache.match(key)) || Response.error()
  }
}

self.addEventListener('fetch', event => {
  const request = event.request
  if (request.method !== 'GET') return
  const address = new URL(request.url)
  address.search = ''
  const path = address.href === url('./') ? 'index.html' :
    shell.find(file => url(file) === address.href)
  if (path) event.respondWith(serve(path))
})
