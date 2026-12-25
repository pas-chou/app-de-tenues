// Fait marcher l'app sans réseau. Écrit automatiquement à la construction.
const VERSION = '047d2edb62ba';
const FILES = [["a/fg-ext-Cvgdx4cy.woff2","c53f18ecf4be"],["a/fg-latin-CfZa4wxB.woff2","414d5dfe5f3d"],["a/index-C8YpoPQH.js","b284e26d6df7"],["a/index-DlU1HWY-.css","b0b53c36817f"],["a/ort-wasm-simd-threaded-qh98TCA_.wasm","4b884c203b0f"],["a/u2netp-DLqaPuCM.onnx","309c8469258d"],["a/worker-CXUZhij_.js","8bc6a41ba2f3"],["icons/apple-touch-icon.png","5b283904f27a"],["icons/icon-192.png","616fffa82276"],["icons/icon-512.png","6a6143a38dba"],["icons/icon.svg","8fa8abe662f5"],["index.html","0772f16e9cbc"],["manifest.webmanifest","8a9746f95ae6"]];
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
