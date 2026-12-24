// Fait marcher l'app sans réseau. Écrit automatiquement à la construction.
const VERSION = 'f5465c096809';
const FILES = [["a/fg-ext-Cvgdx4cy.woff2","c53f18ecf4be"],["a/fg-latin-CfZa4wxB.woff2","414d5dfe5f3d"],["a/index-1RWNs2zY.js","7c1cd2182197"],["a/index-DeNwoCkS.css","a16b7aece13d"],["a/ort-wasm-simd-threaded-qh98TCA_.wasm","4b884c203b0f"],["a/u2netp-DLqaPuCM.onnx","309c8469258d"],["a/worker-CXUZhij_.js","8bc6a41ba2f3"],["icons/apple-touch-icon.png","ad6e594905ae"],["icons/icon-192.png","5b9a19cab534"],["icons/icon-512.png","38f915f9e207"],["icons/icon.svg","1604784ebe8c"],["index.html","aa4bbe2e9c77"],["manifest.webmanifest","e78586b2735f"]];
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
