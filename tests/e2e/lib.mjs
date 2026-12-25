import { createServer } from 'node:http'; import { readFile } from 'node:fs/promises'; import { mkdirSync } from 'node:fs'; import { extname, join, normalize } from 'node:path';
import { chromium, webkit } from 'playwright';
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.wasm': 'application/wasm', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json', '.onnx': 'application/octet-stream' };
/** Imite GitHub Pages : site dans un sous-dossier, sans en-têtes spéciaux. */
export function serve(dir = 'docs', port = 0) {
  return new Promise((ok) => { const state = { dir }; const s = createServer(async (q, r) => {
    const p = decodeURIComponent(new URL(q.url, 'http://x').pathname);
    if (!p.startsWith('/depot/')) { r.writeHead(404).end(); return; }
    const f = normalize(p.slice(7) || 'index.html'); if (f.startsWith('..')) { r.writeHead(403).end(); return; }
    try { const b = await readFile(join(state.dir, f)); r.writeHead(200, { 'content-type': TYPES[extname(f)] ?? 'application/octet-stream', 'cache-control': 'max-age=600' }).end(b); } catch { r.writeHead(404).end(); }
  }); s.listen(port, '127.0.0.1', () => ok({ url: `http://localhost:${s.address().port}/depot/`, close: () => { s.closeAllConnections(); s.close(); }, state })); });
}
export const PHONE = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'fr-FR', ...(process.env.SOMBRE ? { colorScheme: 'dark' } : {}) };
export const DESK = { viewport: { width: 1440, height: 900 }, locale: 'fr-FR' };
export const browser = (name = process.env.NAV) => (name === 'webkit' ? webkit.launch() : chromium.launch({ channel: 'msedge' }));
export async function page(b, opts, url, errors = []) {
  const c = await b.newContext(opts); if (opts.colorScheme) await c.addInitScript(() => { try { localStorage.setItem('apparence', 'auto'); } catch { /* page vide */ } }); const p = await c.newPage(); p.setDefaultTimeout(8000);
  p.on('pageerror', (e) => errors.push(`page: ${e.message}`)); p.on('console', (m) => { if (m.type() === 'error') errors.push(`console: ${m.text()}`); });
  p.on('request', (r) => { const h = new URL(r.url()); if (/^http/.test(h.protocol) && h.hostname !== 'localhost' && !h.hostname.endsWith('open-meteo.com')) errors.push(`adresse extérieure : ${r.url()}`); });
  await p.goto(url); return p;
}
export async function demo(p) {
  await p.getByRole('button', { name: 'Décontracté' }).click(); await p.getByRole('button', { name: 'Chic' }).click(); await p.getByRole('button', { name: 'Streetwear' }).click();
  for (let i = 0; i < 4; i++) await p.locator('.dock .btn').click();
  await p.getByRole('button', { name: 'Voir un exemple rempli' }).click(); await p.locator('.ask').waitFor();
}
export const goto = async (p, h) => { await p.evaluate((x) => { location.hash = '/' + x; }, h); await p.waitForTimeout(250); };
export const OUT = 'captures'; mkdirSync(OUT, { recursive: true });
let fails = 0; export const check = (ok, name, more = '') => { console.log(`${ok ? '✓' : '✗ ÉCHEC'} ${name}${more ? ` — ${more}` : ''}`); if (!ok) { fails++; process.exitCode = 1; } };
