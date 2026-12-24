/** Les photos choisies d'un coup attendent ici, et sont détourées l'une après l'autre. */
import { useEffect, useState } from 'preact/hooks';
import { PhotoError, processFile, type Draft } from './process';

export interface Item { id: number; file: File; state: 'attente' | 'calcul' | 'pret' | 'erreur'; draft: Draft | null; url: string | null; error: string | null }
let items: Item[] = [], n = 0, busy = false;
const subs = new Set<() => void>();
const set = (l: Item[]) => { items = l; subs.forEach((f) => f()); };
const patch = (id: number, p: Partial<Item>) => set(items.map((i) => (i.id === id ? { ...i, ...p } : i)));
const urlOf = (d: Draft) => URL.createObjectURL(new Blob([d.photo.cutout], { type: d.photo.cutoutType }));

async function work(): Promise<void> {
  if (busy) return;
  busy = true;
  // Trois photos d'avance au plus, pour ménager la mémoire du téléphone.
  for (;;) {
    const next = items.find((i) => i.state === 'attente');
    if (!next || items.filter((i) => i.state === 'pret').length >= 3) break;
    patch(next.id, { state: 'calcul' });
    try { const draft = await processFile(next.file); patch(next.id, { state: 'pret', draft, url: urlOf(draft) }); }
    catch (e) { console.error(e); patch(next.id, { state: 'erreur', error: e instanceof PhotoError ? e.message : 'Cette photo n’a pas pu être préparée. Réessaie ou choisis-en une autre.' }); }
  }
  busy = false;
}
export function addFiles(files: Iterable<File>): void { set([...items, ...[...files].map((file): Item => ({ id: ++n, file, state: 'attente', draft: null, url: null, error: null }))]); void work(); }
export function drop(id: number): void { const i = items.find((x) => x.id === id); if (i?.url) URL.revokeObjectURL(i.url); set(items.filter((x) => x.id !== id)); void work(); }
export function replaceDraft(id: number, draft: Draft): void { const i = items.find((x) => x.id === id); if (i?.url) URL.revokeObjectURL(i.url); patch(id, { draft, url: urlOf(draft), state: 'pret' }); }
export const setColor = (id: number, color: string) => { const i = items.find((x) => x.id === id); if (i?.draft) patch(id, { draft: { ...i.draft, color } }); };
export function useQueue(): Item[] {
  const [, tick] = useState(0);
  useEffect(() => { const f = () => tick((x) => x + 1); subs.add(f); return () => { subs.delete(f); }; }, []);
  return items;
}
