import { chromium } from 'playwright';
const [, , url, out, w = '1440', h = '900'] = process.argv;
const b = await chromium.launch({ channel: 'msedge' }); const p = await b.newPage({ viewport: { width: +w, height: +h } });
await p.goto(url); await p.waitForTimeout(400); await p.screenshot({ path: out, fullPage: true }); await b.close();
