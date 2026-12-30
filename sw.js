const root = new URL(self.registration.scope);
const prefix = 'chess-chaos-' + root.href + '-';
const cacheName = prefix + 'f5021d8720051a10';
const files = ['./','./privacy.html','./manifest.webmanifest','./icon192.png','./icon512.png','./apple.png','./play/'];
const routes = new Map(files.map(file => [new URL(file, root).pathname, file]));
routes.set(new URL('index.html', root).pathname, './');

self.addEventListener('install', event => event.waitUntil((async () => {
  const cache = await caches.open(cacheName);
  // Cache the canonical URL. Chrome rejects redirected navigation responses.
  const response = await fetch(root.href, {cache:'reload', redirect:'error'});
  if (!response.ok || !(await response.clone().text()).includes('id="phone"')) throw Error('Game unavailable');
  await cache.put(root.href, response);
  await Promise.allSettled(files.slice(1).map(file =>
    cache.add(new Request(new URL(file,root), {cache:'reload', redirect:'error'}))));
  await self.skipWaiting();
})()));

self.addEventListener('activate', event => event.waitUntil((async () => {
  for (const name of await caches.keys()) {
    if (name.startsWith(prefix) && name !== cacheName) await caches.delete(name);
  }
  await self.clients.claim();
})()));

self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  const path = routes.get(url.pathname);
  if (event.request.method !== 'GET' || url.origin !== root.origin || !path) return;
  event.respondWith((async () => {
    const cached = await caches.open(cacheName).then(cache => cache.match(new URL(path, root))).catch(() => null);
    if (cached && !cached.redirected) return cached;
    return fetch(event.request);
  })());
});
