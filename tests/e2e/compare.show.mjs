// Dessine côte à côte les tenues changées : captures/compare.png. Lancer d'abord tests/apres.show.ts.
import { readFileSync } from 'node:fs'; import { serve, browser, page, goto, demo, DESK } from './lib.mjs';
const s = await serve(), b = await browser(), l = JSON.parse(readFileSync('captures/paires.json', 'utf8')).filter((x) => !x.eq), p = await page(b, { ...DESK, reducedMotion: 'reduce' }, s.url); await demo(p);
const shot = async (style, ids) => { await goto(p, `tenue/${style}/${ids.join('.')}`); return (await p.locator('.stage').screenshot()).toString('base64'); }; let h = '';
for (const x of l) h += `<div><b>${x.style} ${x.kind}</b><br><img src="data:image/png;base64,${await shot(x.style, x.avant)}"><img src="data:image/png;base64,${await shot(x.style, x.apres)}"></div>`;
const q = await b.newPage({ viewport: { width: 1640, height: 900 } }); await q.setContent(`<body style="display:grid;grid-template-columns:repeat(4,1fr);gap:16px;font:16px sans-serif"><style>img{width:48%;margin:1%}</style>${h}`); await q.screenshot({ path: 'captures/compare.png', fullPage: true }); await b.close(); s.close();
