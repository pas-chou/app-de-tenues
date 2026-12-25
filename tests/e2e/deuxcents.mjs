// 200 vêtements avec photo : ouverture, défilement, propositions.
import { serve, browser, page, goto, check, PHONE } from './lib.mjs';
const s = await serve(process.env.SITE ?? 'docs'), b = await browser(), errors = [], p = await page(b, PHONE, s.url, errors);
await p.locator('.onb').waitFor();
await p.evaluate(async () => {
  const T = { tshirt: [1, 1], chemise: [2, 4], polo: [1, 3], sweat: [3, 1], pull: [3, 3], veste: [3, 2], manteau: [5, 4], pantalon: [2, 4], jean: [2, 2], jogging: [2, 1], baskets: [2, 1], habillees: [2, 5], bottines: [3, 3], casquette: [1, 1], echarpe: [3, 3] };
  const types = Object.keys(T), colors = ['#17181b', '#474a50', '#f5f4f0', '#1f2a44', '#cdb796', '#2b5fb8', '#6b1f2f', '#2f7f4f', '#be8d2c'];
  const img = async (c, w, h) => { const k = Object.assign(document.createElement('canvas'), { width: w, height: h }), x = k.getContext('2d'); x.fillStyle = c; x.beginPath(); x.ellipse(w / 2, h / 2, w / 2, h / 2, 0, 0, 7); x.fill(); for (let i = 0; i < 400; i++) { x.fillStyle = `rgb(255 255 255 / ${Math.random() * 0.12})`; x.fillRect(Math.random() * w, Math.random() * h, 30, 12); } x.globalCompositeOperation = 'destination-in'; x.beginPath(); x.ellipse(w / 2, h / 2, w / 2, h / 2, 0, 0, 7); x.fill(); return (await new Promise((ok) => k.toBlob(ok, 'image/png'))).arrayBuffer(); };
  const g = [], ph = [];
  for (let i = 0; i < 200; i++) { const type = types[i % types.length], color = colors[i % colors.length]; ph.push({ id: `p${i}`, original: new ArrayBuffer(8), mask: new ArrayBuffer(8), cutout: await img(color, 750, 1000), cutoutType: 'image/png', thumb: await img(color, 270, 360) });
    g.push({ id: `g${i}`, type, name: '', color, pattern: 'uni', fit: 'normale', warmth: T[type][0], dress: T[type][1], house: i % 3 ? 'a' : 'b', wears: 0, dirty: false, washAfter: 3, scale: 1, photoId: `p${i}`, aspect: 0.75, createdAt: i }); }
  await new Promise((ok, ko) => { const q = indexedDB.open('tenues'); q.onsuccess = () => { const t = q.result.transaction(['garments', 'photos', 'kv'], 'readwrite'); g.forEach((x) => t.objectStore('garments').put(x)); ph.forEach((x) => t.objectStore('photos').put(x)); const k = t.objectStore('kv'); k.get('settings').onsuccess = (e) => k.put({ ...(e.target.result ?? {}), onboarded: true, styles: ['chic', 'decontracte'] }, 'settings'); t.oncomplete = () => { q.result.close(); ok(); }; t.onerror = () => ko(t.error); }; });
});
const cdp = process.env.NAV === 'webkit' ? null : await p.context().newCDPSession(p); if (cdp) await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
let t = Date.now(); await p.reload(); await p.locator('.ask').waitFor(); const open = Date.now() - t; check(open < 2500, 'ouverture avec 200 vêtements', `${open} ms${cdp ? ', processeur ralenti 4 fois' : ''}`);
t = Date.now(); await p.locator('.style-card').first().click(); await p.locator('.outfit img').first().waitFor(); const prop = Date.now() - t; check(prop < 1500, 'trois tenues proposées', `${prop} ms`);
await goto(p, 'vetements'); await p.locator('.tile img').first().waitFor();
const r = await p.evaluate(() => new Promise((ok) => { const gaps = []; let last = performance.now(), end = document.documentElement.scrollHeight; const step = (n) => { gaps.push(n - last); last = n; scrollBy(0, 45); end = document.documentElement.scrollHeight; if (scrollY + innerHeight >= end - 2 || gaps.length > 900) ok({ gaps, end }); else requestAnimationFrame(step); }; requestAnimationFrame(step); }));
r.gaps.sort((a, b2) => a - b2); const q = (x) => Math.round(r.gaps[Math.floor((r.gaps.length - 1) * x)]); const slow = r.gaps.filter((x) => x > 50).length;
check(q(0.95) <= 34 && slow <= 5, 'défilement de toute la garde-robe', `${r.gaps.length} images, médiane ${q(0.5)} ms, 95 % sous ${q(0.95)} ms, pire ${q(1)} ms, ${slow} au-dessus de 50 ms`);
await p.waitForTimeout(500); check(await p.evaluate(() => [...document.querySelectorAll('.tile')].filter((x) => { const y = x.getBoundingClientRect(); return y.bottom > 0 && y.top < innerHeight && !x.querySelector('img')?.complete; }).length) === 0, 'toutes les images visibles sont là');
check(!errors.length, 'aucune erreur', errors.join(' | ')); await b.close(); s.close();
