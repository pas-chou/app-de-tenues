import type { Garment, OutfitLayout } from '../types';
import { imageUrl } from './images';
import { arrange, H, W } from './layout';

const load = (src: string) => new Promise<HTMLImageElement>((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('Image illisible')); i.src = src; });

/** Dessine la tenue dans une image, comme à l'écran. */
export async function outfitImage(list: Garment[], layout: OutfitLayout): Promise<Blob> {
  const k = 8, c = document.createElement('canvas');
  c.width = W * k; c.height = H * k;
  const x = c.getContext('2d')!;
  x.fillStyle = '#e8e9e7'; x.fillRect(0, 0, c.width, c.height);
  for (const p of arrange(list, layout)) {
    const img = await load(await imageUrl(p.g, 'cut'));
    x.save();
    x.translate(p.x * k, p.y * k); x.rotate((p.rot * Math.PI) / 180);
    const draw = () => x.drawImage(img, (-p.w * k) / 2, (-p.h * k) / 2, p.w * k, p.h * k);
    x.shadowColor = 'rgba(20,22,26,.22)'; x.shadowBlur = 22; x.shadowOffsetY = 13; draw();
    x.shadowColor = 'rgba(20,22,26,.32)'; x.shadowBlur = 3; x.shadowOffsetY = 2; draw();
    x.restore();
  }
  return new Promise((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error('Image vide'))), 'image/png'));
}
/** Sur téléphone : la feuille de partage (« Enregistrer l'image »). Sur PC : un téléchargement. */
export async function giveFile(blob: Blob, name: string): Promise<'partage' | 'telecharge' | 'annule'> {
  const file = new File([blob], name, { type: blob.type });
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file] }); return 'partage'; } catch (e) { if (e instanceof DOMException && e.name === 'AbortError') return 'annule'; }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = name;
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 60_000);
  return 'telecharge';
}
