import type { Data, Garment, Look, Photo } from '../types';
import { TYPE_IDS, tidyGarment } from '../data/catalog';
import { emptyData } from '../data/defaults';
import { deletePhotos, deletePics, getPhoto, getPic, putPhoto, putPic, replaceAll } from './db';
import { newId, reload, saved } from './store';
import { listZip, readEntry, ZipWriter, type Entry } from './zip';

// Format 2 : motifs en plus et looks. Les fichiers au format 1 se lisent toujours.
const APP = 'tenues', FORMAT = 2;
export class BackupError extends Error { override name = 'BackupError'; }
const PARTS = [['original', 'original.jpg'], ['mask', 'masque.png'], ['cutout', 'detoure'], ['thumb', 'petit']] as const;

export async function makeBackup(data: Data, today: string): Promise<{ blob: Blob; name: string }> {
  await saved();
  const z = new ZipWriter(), types: Record<string, string> = {};
  for (const g of data.garments) {
    if (!g.photoId) continue;
    const p = await getPhoto(g.photoId);
    if (!p) continue;
    types[p.id] = p.cutoutType;
    for (const [k, file] of PARTS) z.add(`photos/${p.id}/${file}`, new Uint8Array(p[k]));
  }
  for (const l of data.looks) {
    const p = l.pic ? await getPic(l.id) : undefined;
    if (p) z.add(`looks/${l.id}.jpg`, new Uint8Array(p.jpeg));
  }
  // La météo en mémoire ne sert à rien dans une sauvegarde.
  const settings = { ...data.settings, weatherCache: null, manualWeather: null };
  z.add('donnees.json', new TextEncoder().encode(JSON.stringify({ app: APP, format: FORMAT, at: Date.now(), types, data: { ...data, settings } })));
  return { blob: z.finish(), name: `sauvegarde-tenues-${today}.zip` };
}

export interface BackupInfo { at: number; data: Data; photos: number; file: Blob; entries: Map<string, Entry>; types: Record<string, string> }

/** Lit et vérifie sans rien changer. */
export async function readBackup(file: Blob): Promise<BackupInfo> {
  let entries: Map<string, Entry>;
  try { entries = await listZip(file); } catch { throw new BackupError('Ce fichier n’est pas une sauvegarde de cette app, ou il est abîmé.'); }
  const e = entries.get('donnees.json');
  if (!e) throw new BackupError('Ce fichier ZIP ne contient pas de sauvegarde de cette app.');
  let j: { app: string; format: number; at: number; types: Record<string, string>; data: Data };
  try { j = JSON.parse(new TextDecoder().decode(await readEntry(file, e))); } catch { throw new BackupError('La sauvegarde est abîmée. Essaie avec un autre fichier.'); }
  if (j.app !== APP || !Array.isArray(j.data?.garments)) throw new BackupError('Ce fichier ne vient pas de cette app.');
  if (j.format > FORMAT) throw new BackupError('Cette sauvegarde vient d’une version plus récente. Mets d’abord l’app à jour.');
  const base = emptyData('2000-01-03');
  const list = <T>(v: T[] | undefined): T[] => (Array.isArray(v) ? v : []);
  const garments = j.data.garments.filter((g) => typeof g?.id === 'string' && TYPE_IDS.includes(g.type) && /^#[0-9a-f]{6}$/i.test(g.color)).map(tidyGarment);
  const looks = list(j.data.looks).filter((l) => typeof l?.id === 'string' && Array.isArray(l.pieces) && l.pieces.every((p) => TYPE_IDS.includes(p?.type) && /^#[0-9a-f]{6}$/i.test(p.color)));
  const data: Data = { settings: { ...base.settings, ...j.data.settings }, garments, worn: list(j.data.worn), votes: list(j.data.votes), layouts: list(j.data.layouts), looks };
  return { at: j.at, data, photos: garments.filter((g) => g.photoId && entries.has(`photos/${g.photoId}/detoure`)).length, file, entries, types: j.types ?? {} };
}

/** Écrit d'abord les photos sous un nouveau nom, puis remplace tout d'un coup. En cas d'échec, rien n'a changé. */
export async function restoreBackup(b: BackupInfo, current: Data): Promise<void> {
  await saved();
  const added: string[] = [], pics: string[] = [];
  try {
    const garments: Garment[] = [];
    for (const g of b.data.garments) {
      if (!g.photoId || !b.entries.has(`photos/${g.photoId}/detoure`)) { garments.push({ ...g, photoId: null, aspect: null }); continue; }
      const id = newId(), p = { id, cutoutType: b.types[g.photoId] ?? 'image/png' } as Photo;
      for (const [k, file] of PARTS) p[k] = await readEntry(b.file, b.entries.get(`photos/${g.photoId}/${file}`)!);
      added.push(id); await putPhoto(p);
      garments.push({ ...g, photoId: id });
    }
    const looks: Look[] = [];
    for (const l of b.data.looks) {
      const e = l.pic ? b.entries.get(`looks/${l.id}.jpg`) : undefined, id = newId();
      if (e) { const jpeg = await readEntry(b.file, e); pics.push(id); await putPic({ id, jpeg }); }
      looks.push({ ...l, id, pic: !!e });
    }
    await replaceAll({ ...b.data, garments, looks, settings: { ...b.data.settings, onboarded: true, lastBackupAt: b.at } });
  } catch (e) { await deletePhotos(added).catch(() => {}); await deletePics(pics).catch(() => {}); throw e; }
  await deletePhotos(current.garments.flatMap((g) => (g.photoId ? [g.photoId] : []))).catch(() => {});
  await deletePics(current.looks.map((l) => l.id)).catch(() => {});
  await reload();
}
