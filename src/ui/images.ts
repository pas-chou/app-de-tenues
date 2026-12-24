import { useEffect, useState } from 'preact/hooks';
import type { Garment } from '../types';
import { getPhoto } from '../store/db';
import { drawingUrl } from './drawings';

type Size = 'thumb' | 'cut';
const urls = new Map<string, string>();
const loading = new Map<string, Promise<string | null>>();
const MAX_CUT = 30;

export function photoUrl(photoId: string, size: Size): Promise<string | null> {
  const k = `${size}|${photoId}`;
  const known = urls.get(k);
  if (known) return Promise.resolve(known);
  let p = loading.get(k);
  if (!p) {
    p = getPhoto(photoId).then((ph) => {
      if (!ph) return null;
      const u = URL.createObjectURL(new Blob([size === 'thumb' ? ph.thumb : ph.cutout], { type: ph.cutoutType }));
      urls.set(k, u);
      if (size === 'cut') {
        const cuts = [...urls.keys()].filter((x) => x.startsWith('cut|'));
        for (const old of cuts.slice(0, Math.max(0, cuts.length - MAX_CUT))) { URL.revokeObjectURL(urls.get(old)!); urls.delete(old); }
      }
      return u;
    }).catch((e: unknown) => { console.error(e); return null; }).finally(() => loading.delete(k));
    loading.set(k, p);
  }
  return p;
}
export async function imageUrl(g: Garment, size: Size): Promise<string> {
  return (g.photoId && (await photoUrl(g.photoId, size))) || drawingUrl(g);
}
/** Adresse de l'image d'un vêtement, ou null le temps de la lire. */
export function useImage(g: Garment, size: Size, wait = false): string | null {
  const ready = g.photoId ? urls.get(`${size}|${g.photoId}`) ?? null : drawingUrl(g);
  const [url, set] = useState<string | null>(ready);
  useEffect(() => {
    if (!g.photoId) { set(drawingUrl(g)); return; }
    if (wait) return;
    let live = true;
    void imageUrl(g, size).then((u) => { if (live) set(u); });
    return () => { live = false; };
  }, [g.photoId, g.type, g.color, g.pattern, g.fit, size, wait]);
  return g.photoId ? url ?? ready : drawingUrl(g);
}
