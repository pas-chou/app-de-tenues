// Fabrique de fausses photos de vêtements à partir des dessins de l'app. Rien de téléchargé.
import { chromium } from 'playwright'; import { mkdirSync, writeFileSync, existsSync } from 'node:fs'; import { createServer } from 'vite';
const CASES = [
  ['tshirt-blanc-bois', 'tshirt', '#f5f4f0', 'uni', 'bois'], ['jean-drap', 'jean', '#4c6b92', 'uni', 'drap'], ['chemise-uni', 'chemise', '#6b1f2f', 'carreaux', 'uni'],
  ['pull-bois', 'pull', '#1f2a44', 'uni', 'bois'], ['baskets-drap', 'baskets', '#17181b', 'uni', 'drap'], ['manteau-uni', 'manteau', '#474a50', 'uni', 'uni'],
  ['casquette-bois', 'casquette', '#c3292d', 'uni', 'bois'], ['tshirt-blanc-drap', 'tshirt', '#f5f4f0', 'uni', 'drap'], ['veste-drap', 'veste', '#17181b', 'uni', 'drap'],
];
/** Ajoute à un JPEG une orientation et une position GPS inventée, comme un iPhone. */
export function withExif(jpg, orientation) {
  const t = Buffer.alloc(26 + 12 * 2 + 6 + 2 + 12 * 2 + 4 + 24); let o = 0; const w16 = (v) => { t.writeUInt16LE(v, o); o += 2; }, w32 = (v) => { t.writeUInt32LE(v, o); o += 4; };
  t.write('II', 0); o = 2; w16(42); w32(8); w16(2); w16(0x0112); w16(3); w32(1); w16(orientation); w16(0); w16(0x8825); w16(4); w32(1); w32(38); w32(0);
  o = 38; w16(2); w16(1); w16(2); w32(2); t.write('N\0', o); o += 4; w16(2); w16(5); w32(3); w32(68); w32(0); o = 68; for (const v of [12, 34, 56]) { w32(v); w32(1); }
  const body = Buffer.concat([Buffer.from('Exif\0\0'), t]), head = Buffer.from([0xff, 0xe1, 0, 0]); head.writeUInt16BE(body.length + 2, 2);
  return Buffer.concat([jpg.subarray(0, 2), head, body, jpg.subarray(2)]);
}
if (process.argv[1].endsWith('fausses-photos.mjs')) {
  mkdirSync('captures/photos', { recursive: true });
  const v = await createServer({ logLevel: 'error', server: { port: 5199 } }); await v.listen();
  const b = await chromium.launch({ channel: 'msedge' }), p = await b.newPage(); await p.goto('http://localhost:5199/manifest.webmanifest');
  for (const [name, type, color, pattern, bg] of CASES) {
    const r = await p.evaluate(async ([type, color, pattern, bg]) => {
      const { drawingUrl } = await import('/src/ui/drawings.ts'); const W = 1500, H = 2000, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
      let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
      if (bg === 'uni') { x.fillStyle = '#d9d5cc'; x.fillRect(0, 0, W, H); }
      if (bg === 'bois') for (let i = 0; i < 7; i++) { const y = i * 215 + 0, l = 48 + rnd() * 12; x.fillStyle = `hsl(28 38% ${l}%)`; x.fillRect(y, 0, 212, H); x.fillStyle = 'rgba(40,20,8,.75)'; x.fillRect(y + 211, 0, 4, H); for (let k = 0; k < 46; k++) { x.strokeStyle = `rgba(70,38,16,${0.05 + rnd() * 0.16})`; x.lineWidth = 1 + rnd() * 3; const a = y + rnd() * 210; x.beginPath(); x.moveTo(a, 0); x.bezierCurveTo(a + rnd() * 30 - 15, H * 0.3, a + rnd() * 30 - 15, H * 0.6, a + rnd() * 16 - 8, H); x.stroke(); } }
      if (bg === 'drap') { x.fillStyle = '#c9d2da'; x.fillRect(0, 0, W, H); for (let k = 0; k < 60; k++) { const a = rnd() * W, y = rnd() * H, len = 300 + rnd() * 700, an = rnd() * 3.1; for (const [col, off] of [['rgba(60,75,95,.10)', 0], ['rgba(255,255,255,.22)', 16]]) { x.strokeStyle = col; x.lineWidth = 14 + rnd() * 40; x.lineCap = 'round'; x.filter = 'blur(9px)'; x.beginPath(); x.moveTo(a + off, y + off); x.quadraticCurveTo(a + Math.cos(an) * len * 0.5 + 60, y + Math.sin(an) * len * 0.5, a + Math.cos(an) * len, y + Math.sin(an) * len); x.stroke(); } } x.filter = 'none'; }
      const img = new Image(); img.src = drawingUrl({ type, color, pattern, fit: 'normale' }); await img.decode();
      const k = Math.min((W * 0.78) / img.width, (H * 0.8) / img.height), w = img.width * k, h = img.height * k, rot = (rnd() - 0.5) * 0.14;
      const put = (y, sh) => { y.save(); y.translate(W / 2 + 20, H / 2 - 15); y.rotate(rot); if (sh) { y.shadowColor = 'rgba(15,15,20,.5)'; y.shadowBlur = 34; y.shadowOffsetX = 14; y.shadowOffsetY = 18; } y.drawImage(img, -w / 2, -h / 2, w, h); y.restore(); };
      put(x, true);
      const li = x.createRadialGradient(W * 0.25, H * 0.2, 100, W * 0.5, H * 0.5, 1500); li.addColorStop(0, 'rgba(255,248,232,.16)'); li.addColorStop(1, 'rgba(10,14,30,.24)'); x.fillStyle = li; x.fillRect(0, 0, W, H);
      const d = x.getImageData(0, 0, W, H); for (let i = 0; i < d.data.length; i += 4) { const n = (rnd() - 0.5) * 18; d.data[i] += n; d.data[i + 1] += n; d.data[i + 2] += n; } x.putImageData(d, 0, 0);
      const m = document.createElement('canvas'); m.width = 375; m.height = 500; const mx = m.getContext('2d'); mx.scale(0.25, 0.25); put(mx, false);
      const a = mx.getImageData(0, 0, 375, 500).data; return { jpg: c.toDataURL('image/jpeg', 0.9).split(',')[1], truth: Array.from({ length: 375 * 500 }, (_, i) => (a[i * 4 + 3] > 127 ? 1 : 0)).join('') };
    }, [type, color, pattern, bg]);
    writeFileSync(`captures/photos/${name}.jpg`, Buffer.from(r.jpg, 'base64')); writeFileSync(`captures/photos/${name}.txt`, r.truth);
  }
  await b.close(); await v.close(); console.log(CASES.length, 'photos', existsSync('captures/photos'));
}
