// Fait marcher l'app sans réseau. Écrit automatiquement à la construction.
const VERSION = '__VERSION__';
const FILES = __FILES__;
const CACHE = `tenues-${VERSION}`;
const root = new URL('./', self.location.href).href;
const keyOf = ([file, hash]) => `${root}${file}?v=${hash}`;

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    for (const entry of FILES) {
      const key = keyOf(entry);
      // Un gros fichier déjà présent dans l'ancienne version n'est pas téléchargé deux fois.
      const known = await caches.match(key);
      if (known) { await cache.put(key, known); continue; }
      const res = await fetch(root + entry[0], { cache: 'no-cache' });
      if (!res.ok) throw new Error(`Fichier introuvable : ${entry[0]}`);
      await cache.put(key, res);
    }
    // Première installation : prête tout de suite. Mise à jour : on attend l'accord.
    if (!self.registration.active) await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith('tenues-') && k !== CACHE) await caches.delete(k);
    await self.clients.claim();
  })());
});

self.addEventListener('message', (event) => {
  if (event.data === 'mettre-a-jour') self.skipWaiting();
});

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || !url.href.startsWith(root)) return;
  const path = url.href.slice(root.length).split(/[?#]/)[0] || 'index.html';
  const entry = FILES.find(([f]) => f === path);
  if (!entry && event.request.mode !== 'navigate') return;
  const wanted = entry ?? FILES.find(([f]) => f === 'index.html');
  event.respondWith((async () => (await (await caches.open(CACHE)).match(keyOf(wanted))) ?? fetch(event.request))());
});
