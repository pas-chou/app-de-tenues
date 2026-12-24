import { chromium } from 'playwright'; import { readFileSync, readdirSync } from 'node:fs';
const f = readdirSync('captures').filter((x) => x.startsWith('decoupe-')), b = await chromium.launch({ channel: 'msedge' }), p = await b.newPage({ viewport: { width: 1500, height: 900 } });
const u = (x, t) => `data:image/${t};base64,${readFileSync(x).toString('base64')}`;
await p.setContent(`<body style="margin:8px;background:#e6e8e6;display:grid;grid-template-columns:repeat(9,1fr);gap:8px">${f.map((x) => `<img style="width:100%" src="${u(`captures/photos/${x.slice(8, -5)}.jpg`, 'jpeg')}">`).join('')}${f.map((x) => `<img style="width:100%" src="${u(`captures/${x}`, 'webp')}">`).join('')}`);
await p.waitForTimeout(300); await p.screenshot({ path: 'captures/decoupes.png' }); await b.close();
