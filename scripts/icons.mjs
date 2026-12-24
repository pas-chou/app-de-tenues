import { chromium } from 'playwright'; import { readFileSync } from 'node:fs';
const svg = readFileSync('public/icons/icon.svg', 'utf8'); const b = await chromium.launch({ channel: 'msedge' });
for (const [n, s] of [['icon-192', 192], ['icon-512', 512], ['apple-touch-icon', 180]]) { const p = await b.newPage({ viewport: { width: s, height: s } }); await p.setContent(`<style>*{margin:0}svg{display:block;width:${s}px;height:${s}px}</style>${svg}`); await p.screenshot({ path: `public/icons/${n}.png` }); await p.close(); }
await b.close();
