import type { Photo } from '../types';
import { newId } from '../store/store';
import { bounds, mainColor } from './mask';
import type { Done, Job } from './worker';

const MAX = 1600, WORK = 1000, THUMB = 360;
export class PhotoError extends Error {}

const canvas = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
const ctx = (c: HTMLCanvasElement) => c.getContext('2d', { willReadFrequently: true })!;
const toBuf = (c: HTMLCanvasElement, type: string, q?: number) => new Promise<{ buf: ArrayBuffer; type: string }>((ok, no) =>
  c.toBlob((b) => { if (b) void b.arrayBuffer().then((buf) => ok({ buf, type: b.type })); else no(new PhotoError('Pas assez de mémoire pour cette photo. Ferme d’autres apps et réessaie.')); }, type, q));

export async function isHeic(f: Blob & { name?: string }): Promise<boolean> {
  if (/hei[cf]/i.test(f.type) || /\.hei[cf]$/i.test(f.name ?? '')) return true;
  const b = new Uint8Array(await f.slice(4, 12).arrayBuffer());
  return /^ftyp(heic|heix|hevc|mif1|msf1|heim|heis)/.test(String.fromCharCode(...b));
}
/** Ouvre une photo dans le bon sens et la réduit. La recréer enlève aussi le lieu de prise de vue. */
export async function openPhoto(f: File | Blob): Promise<HTMLCanvasElement> {
  const url = URL.createObjectURL(f);
  let src: HTMLImageElement | ImageBitmap;
  try {
    const i = new Image(); i.src = url; await i.decode(); src = i;
  } catch {
    try { src = await createImageBitmap(f, { imageOrientation: 'from-image' }); } catch {
      URL.revokeObjectURL(url);
      throw new PhotoError(await isHeic(f)
        ? 'Ce navigateur ne sait pas ouvrir les photos HEIC de l’iPhone. Ajoute-la depuis l’iPhone, ou envoie-la d’abord au format JPEG.'
        : 'Ce fichier n’est pas une photo lisible. Essaie avec une photo JPEG ou PNG.');
    }
  }
  const w = 'naturalWidth' in src ? src.naturalWidth : src.width, h = 'naturalHeight' in src ? src.naturalHeight : src.height;
  if (w < 40 || h < 40) { URL.revokeObjectURL(url); throw new PhotoError('Cette image est trop petite.'); }
  const k = Math.min(1, MAX / Math.max(w, h)), c = canvas(w * k, h * k), x = ctx(c);
  x.fillStyle = '#ffffff'; x.fillRect(0, 0, c.width, c.height);
  x.imageSmoothingQuality = 'high'; x.drawImage(src, 0, 0, c.width, c.height);
  if ('close' in src) src.close();
  URL.revokeObjectURL(url);
  return c;
}
export function workCanvas(original: HTMLCanvasElement): HTMLCanvasElement {
  const k = Math.min(1, WORK / Math.max(original.width, original.height)), c = canvas(original.width * k, original.height * k), x = ctx(c);
  x.imageSmoothingQuality = 'high'; x.drawImage(original, 0, 0, c.width, c.height);
  return c;
}

let worker: Worker | null = null, jobId = 0;
const waiting = new Map<number, { ok: (d: Done) => void; no: (e: Error) => void }>();
function getWorker(): Worker {
  if (worker) return worker;
  worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
  worker.onmessage = (e: MessageEvent<Done>) => { waiting.get(e.data.id)?.ok(e.data); waiting.delete(e.data.id); };
  worker.onerror = (e) => { e.preventDefault(); for (const w of waiting.values()) w.no(new Error(e.message || 'Détourage arrêté')); waiting.clear(); worker?.terminate(); worker = null; };
  return worker;
}
export async function findMask(work: HTMLCanvasElement, noModel = false): Promise<Done> {
  const s = canvas(320, 320), sx = ctx(s);
  sx.imageSmoothingQuality = 'high'; sx.drawImage(work, 0, 0, 320, 320);
  const job: Job = { id: ++jobId, small: sx.getImageData(0, 0, 320, 320).data, work: ctx(work).getImageData(0, 0, work.width, work.height).data, w: work.width, h: work.height, noModel };
  return new Promise<Done>((ok, no) => {
    const t = setTimeout(() => { waiting.delete(job.id); worker?.terminate(); worker = null; no(new Error('Détourage trop long')); }, 60_000);
    waiting.set(job.id, { ok: (d) => { clearTimeout(t); ok(d); }, no: (e) => { clearTimeout(t); no(e); } });
    getWorker().postMessage(job);
  });
}

export interface Draft { photo: Photo; aspect: number; color: string }
/** Fabrique la photo détourée à partir de l'original et du masque. */
export async function buildDraft(original: HTMLCanvasElement, work: HTMLCanvasElement, mask: Uint8Array, id = newId()): Promise<Draft> {
  const { width: w, height: h } = work, img = ctx(work).getImageData(0, 0, w, h);
  const box = bounds(mask, w, h, 30);
  if (!box || box.w < 8 || box.h < 8) throw new PhotoError('Il ne reste rien du vêtement. Reprends le détourage avec le pinceau.');
  const color = mainColor(img.data, Float32Array.from(mask, (v) => v / 255));
  const m = ctx(work).createImageData(w, h);
  for (let p = 0; p < mask.length; p++) { img.data[p * 4 + 3] = mask[p]!; m.data[p * 4] = m.data[p * 4 + 1] = m.data[p * 4 + 2] = mask[p]!; m.data[p * 4 + 3] = 255; }
  const full = canvas(w, h); ctx(full).putImageData(img, 0, 0);
  const cut = canvas(box.w, box.h); ctx(cut).drawImage(full, -box.x, -box.y);
  const k = Math.min(1, THUMB / Math.max(box.w, box.h)), th = canvas(box.w * k, box.h * k), tx = ctx(th);
  tx.imageSmoothingQuality = 'high'; tx.drawImage(cut, 0, 0, th.width, th.height);
  const mc = canvas(w, h); ctx(mc).putImageData(m, 0, 0);
  // WebP si le navigateur sait l'écrire, sinon PNG : les deux gardent la transparence.
  const [o, ms, c] = await Promise.all([toBuf(original, 'image/jpeg', 0.86), toBuf(mc, 'image/png'), toBuf(cut, 'image/webp', 0.9)]);
  const t = await toBuf(th, c.type === 'image/webp' ? 'image/webp' : 'image/png', 0.88);
  return { photo: { id, original: o.buf, mask: ms.buf, cutout: c.buf, cutoutType: c.type, thumb: t.buf }, aspect: box.w / box.h, color };
}

export async function processFile(f: File): Promise<Draft> {
  const original = await openPhoto(f), work = workCanvas(original);
  let mask: Uint8Array;
  try { mask = (await findMask(work)).mask; } catch (e) {
    console.warn('Détourage', e);
    // Le calcul a échoué : on garde la photo entière, à corriger avec la gomme.
    try { mask = (await findMask(work, true)).mask; } catch { mask = new Uint8Array(work.width * work.height).fill(255); }
  }
  return buildDraft(original, work, mask);
}
/** Relit une photo enregistrée pour la corriger. */
export async function reopen(p: Photo): Promise<{ original: HTMLCanvasElement; work: HTMLCanvasElement; mask: Uint8Array }> {
  const original = await openPhoto(new Blob([p.original], { type: 'image/jpeg' })), work = workCanvas(original);
  const img = await createImageBitmap(new Blob([p.mask], { type: 'image/png' })), c = canvas(work.width, work.height);
  ctx(c).drawImage(img, 0, 0, c.width, c.height);
  const d = ctx(c).getImageData(0, 0, c.width, c.height).data, mask = new Uint8Array(c.width * c.height);
  for (let i = 0; i < mask.length; i++) mask[i] = d[i * 4]!;
  return { original, work, mask };
}
