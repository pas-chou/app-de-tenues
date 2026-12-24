import { openDB, type DBSchema, type IDBPDatabase, type IDBPTransaction, type StoreNames } from 'idb';
import type { Data, Garment, Look, LookPic, OutfitLayout, Photo, Settings, Vote, Worn } from '../types';
import { tidyGarment } from '../data/catalog';
import { emptyData } from '../data/defaults';

interface Schema extends DBSchema {
  garments: { key: string; value: Garment };
  photos: { key: string; value: Photo };
  worn: { key: string; value: Worn };
  votes: { key: string; value: Vote };
  layouts: { key: string; value: OutfitLayout };
  looks: { key: string; value: Look };
  lookpics: { key: string; value: LookPic };
  kv: { key: string; value: Settings };
}
type DB = IDBPDatabase<Schema>;
type Upgrade = (db: DB, tx: IDBPTransaction<Schema, StoreNames<Schema>[], 'versionchange'>) => void | Promise<void>;

/**
 * Une étape par version de la base. Pour changer la forme des données : ajouter une fonction à la fin,
 * ne jamais modifier une étape déjà publiée.
 */
export const MIGRATIONS: Upgrade[] = [
  (db) => {
    db.createObjectStore('garments', { keyPath: 'id' });
    db.createObjectStore('photos', { keyPath: 'id' });
    db.createObjectStore('worn', { keyPath: 'date' });
    db.createObjectStore('votes', { keyPath: 'id' });
    db.createObjectStore('layouts', { keyPath: 'key' });
    db.createObjectStore('kv');
  },
  // 2. Motif, matière et détail facultatifs, plus « Refaire un look ». Les vêtements gardent tout ce qu'ils avaient.
  async (db, tx) => {
    db.createObjectStore('looks', { keyPath: 'id' });
    db.createObjectStore('lookpics', { keyPath: 'id' });
    const st = tx.objectStore('garments') as unknown as { getAll(): Promise<Garment[]>; put(g: Garment): Promise<unknown> };
    for (const g of await st.getAll()) await st.put(tidyGarment(g));
  },
];
export const DB_VERSION = MIGRATIONS.length;

let opened: Promise<DB> | null = null;
export function db(name = 'tenues'): Promise<DB> {
  opened ??= openDB<Schema>(name, DB_VERSION, {
    async upgrade(d, from, _to, tx) { for (let i = from; i < MIGRATIONS.length; i++) await MIGRATIONS[i]!(d, tx); },
    blocking(_c, _b, event) { (event.target as IDBDatabase).close(); opened = null; },
    terminated() { opened = null; },
  }).catch((e: unknown) => { opened = null; throw e; });
  return opened;
}

export async function loadAll(today: string): Promise<Data> {
  const d = await db();
  const tx = d.transaction(['garments', 'worn', 'votes', 'layouts', 'looks', 'kv']);
  const [settings, garments, worn, votes, layouts, looks] = await Promise.all([
    tx.objectStore('kv').get('settings'), tx.objectStore('garments').getAll(), tx.objectStore('worn').getAll(),
    tx.objectStore('votes').getAll(), tx.objectStore('layouts').getAll(), tx.objectStore('looks').getAll(),
  ]);
  const base = emptyData(today);
  return { settings: { ...base.settings, ...settings }, garments, worn, votes, layouts, looks };
}

/** Un changement : null veut dire « enlever ». */
export interface Change {
  settings?: Partial<Settings>;
  garments?: Record<string, Garment | null>;
  worn?: Record<string, Worn | null>;
  votes?: Record<string, Vote | null>;
  layouts?: Record<string, OutfitLayout | null>;
  looks?: Record<string, Look | null>;
}
const STORES = ['garments', 'worn', 'votes', 'layouts', 'looks'] as const;

export async function saveChange(c: Change, settings: Settings): Promise<void> {
  const d = await db();
  const tx = d.transaction([...STORES, 'kv'], 'readwrite');
  const jobs: Promise<unknown>[] = [];
  for (const s of STORES) for (const [k, v] of Object.entries(c[s] ?? {})) {
    const st = tx.objectStore(s) as unknown as { put(v: unknown): Promise<unknown>; delete(k: string): Promise<unknown> };
    jobs.push(v ? st.put(v) : st.delete(k));
  }
  if (c.settings) jobs.push(tx.objectStore('kv').put(settings, 'settings'));
  await Promise.all([...jobs, tx.done]);
}

export const putPhoto = async (p: Photo) => { await (await db()).put('photos', p); };
export const getPhoto = async (id: string) => (await db()).get('photos', id);
export const photoIds = async () => (await db()).getAllKeys('photos');
export const deletePhotos = async (ids: string[]) => {
  const tx = (await db()).transaction('photos', 'readwrite');
  await Promise.all([...ids.map((i) => tx.store.delete(i)), tx.done]);
};

export const putPic = async (p: LookPic) => { await (await db()).put('lookpics', p); };
export const getPic = async (id: string) => (await db()).get('lookpics', id);
export const picIds = async () => (await db()).getAllKeys('lookpics');
export const deletePics = async (ids: string[]) => {
  const tx = (await db()).transaction('lookpics', 'readwrite');
  await Promise.all([...ids.map((i) => tx.store.delete(i)), tx.done]);
};

/** Remplace tout d'un seul coup : soit tout passe, soit rien ne change. Les photos sont déjà écrites. */
export async function replaceAll(data: Data): Promise<void> {
  const d = await db();
  const tx = d.transaction([...STORES, 'kv'], 'readwrite');
  const jobs: Promise<unknown>[] = [];
  for (const s of STORES) {
    const st = tx.objectStore(s) as unknown as { clear(): Promise<void>; put(v: unknown): Promise<unknown> };
    jobs.push(st.clear(), ...data[s].map((v) => st.put(v)));
  }
  jobs.push(tx.objectStore('kv').put(data.settings, 'settings'));
  await Promise.all([...jobs, tx.done]);
}
