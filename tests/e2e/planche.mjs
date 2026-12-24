// Assemble des captures côte à côte : node planche.mjs sortie.png hauteur a.png b.png ...
import { chromium } from 'playwright'; import { readFileSync } from 'node:fs';
const [, , out, h, ...f] = process.argv; const b = await chromium.launch({ channel: 'msedge' }); const p = await b.newPage({ viewport: { width: 1600, height: 500 } });
await p.setContent(`<body style="margin:8px;background:#777;display:flex;gap:8px;align-items:flex-start;width:max-content">${f.map((x) => `<img style="height:${h}px" src="data:image/png;base64,${readFileSync(x).toString('base64')}">`).join('')}`);
const w = await p.evaluate(() => document.body.scrollWidth + 16); await p.setViewportSize({ width: w, height: +h + 16 }); await p.screenshot({ path: out }); await b.close();
