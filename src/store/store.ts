import { useWatch } from './watch';
import type { Data, Garment, HouseId, OutfitLayout, Settings, StyleId, Weather } from '../types';
import { defaultSettings, emptyData } from '../data/defaults';
import { demoGarments } from '../data/demo';
import { dayOf } from '../logic/dates';
import { snap, unwear, wash, wearOnce } from '../logic/laundry';
import { houseOn } from '../logic/houses';
import { weatherFor } from '../logic/weather';
import { downsOf, RULE_NAMES, STOP } from '../engine/regles';
import { deletePhotos, deletePics, loadAll, photoIds, picIds, saveChange, type Change } from './db';

export interface Toast { id: number; text: string; undo: (() => void) | null; action?: { label: string; run: () => void } }
export interface State {
  ready: boolean;
  loadError: string | null;
  saveError: string | null;
  demo: boolean;
  today: string;
  data: Data;
  toast: Toast | null;
}

const today0 = dayOf(new Date());
let state: State = { ready: false, loadError: null, saveError: null, demo: false, today: today0, data: emptyData(today0), toast: null };
const subs = new Set<() => void>();
const set = (p: Partial<State>) => { state = { ...state, ...p }; subs.forEach((f) => f()); };
export const getState = () => state;
export const useStore = (): State => useWatch(subs, getState);

const channel = typeof BroadcastChannel === 'undefined' ? null : new BroadcastChannel('tenues');
let queue: Promise<unknown> = Promise.resolve();
let toastId = 0;

function merge(data: Data, c: Change): Data {
  const list = <T,>(rows: T[], ch: Record<string, T | null> | undefined, key: (t: T) => string): T[] => {
    if (!ch) return rows;
    const left = new Map(Object.entries(ch));
    const next = rows.flatMap((r) => { const k = key(r); if (!left.has(k)) return [r]; const v = left.get(k)!; left.delete(k); return v ? [v] : []; });
    for (const v of left.values()) if (v) next.push(v);
    return next;
  };
  return {
    settings: c.settings ? { ...data.settings, ...c.settings } : data.settings,
    garments: list(data.garments, c.garments, (g) => g.id),
    worn: list(data.worn, c.worn, (w) => w.date),
    votes: list(data.votes, c.votes, (v) => v.id),
    layouts: list(data.layouts, c.layouts, (l) => l.key),
    looks: list(data.looks, c.looks, (l) => l.id),
  };
}
/** Le changement contraire, pour « Annuler ». */
function inverse(data: Data, c: Change): Change {
  const inv: Change = {};
  if (c.settings) inv.settings = Object.fromEntries(Object.keys(c.settings).map((k) => [k, data.settings[k as keyof Settings]]));
  const back = <T,>(rows: T[], ch: Record<string, T | null>, key: (t: T) => string) =>
    Object.fromEntries(Object.keys(ch).map((k) => [k, rows.find((r) => key(r) === k) ?? null]));
  if (c.garments) inv.garments = back(data.garments, c.garments, (g) => g.id);
  if (c.worn) inv.worn = back(data.worn, c.worn, (w) => w.date);
  if (c.votes) inv.votes = back(data.votes, c.votes, (v) => v.id);
  if (c.layouts) inv.layouts = back(data.layouts, c.layouts, (l) => l.key);
  if (c.looks) inv.looks = back(data.looks, c.looks, (l) => l.id);
  return inv;
}

/** Applique et enregistre. Avec un texte, propose « Annuler ». */
export function apply(c: Change, text?: string, action?: Toast['action']): void {
  const inv = inverse(state.data, c);
  const data = merge(state.data, c);
  set({ data, ...(text ? { toast: { id: ++toastId, text, undo: () => { apply(inv); set({ toast: null }); }, ...(action ? { action } : {}) } } : {}) });
  if (state.demo) return;
  const settings = data.settings;
  queue = queue.then(() => saveChange(c, settings)).then(
    () => { if (state.saveError) set({ saveError: null }); channel?.postMessage('change'); },
    (e: unknown) => {
      console.error(e);
      set({ saveError: e instanceof DOMException && e.name === 'QuotaExceededError'
        ? 'La mémoire de l’appareil est pleine : le dernier changement n’est pas enregistré. Libère de la place, puis recommence.'
        : 'Le dernier changement n’a pas pu être enregistré. Ferme puis rouvre l’app.' });
    });
}
export const saved = () => queue;
export const say = (text: string, action?: Toast['action']) => set({ toast: { id: ++toastId, text, undo: null, ...(action ? { action } : {}) } });
export const closeToast = (id: number) => { if (state.toast?.id === id) set({ toast: null }); };
export const setSettings = (s: Partial<Settings>, text?: string) => apply({ settings: s }, text);

export async function start(): Promise<void> {
  try {
    const data = await loadAll(state.today);
    set({ ready: true, loadError: null, data });
    void cleanPhotos();
    if (data.garments.length) void askPersist();
  } catch (e) {
    console.error(e);
    set({ loadError: 'Impossible d’ouvrir tes données. Si tu es en navigation privée, ouvre l’app normalement. Sinon, ferme les autres onglets de l’app et réessaie.' });
  }
}
export async function reload(): Promise<void> { set({ data: await loadAll(state.today) }); }
/** Enlève les photos qui n'appartiennent plus à aucun vêtement (supprimé lors d'une visite précédente). */
async function cleanPhotos(): Promise<void> {
  const used = new Set(state.data.garments.map((g) => g.photoId));
  const lost = (await photoIds()).filter((id) => !used.has(id));
  if (lost.length) await deletePhotos(lost);
  const kept = new Set(state.data.looks.filter((l) => l.pic).map((l) => l.id));
  const gone = (await picIds()).filter((id) => !kept.has(id));
  if (gone.length) await deletePics(gone);
}
export async function askPersist(): Promise<boolean> {
  try { return (await navigator.storage?.persisted?.()) || (await navigator.storage?.persist?.()) || false; } catch { return false; }
}

export function listen(): void {
  if (channel) channel.onmessage = () => { if (!state.demo && state.ready) void queue.then(reload); };
  const refresh = () => { const t = dayOf(new Date()); if (t !== state.today) set({ today: t }); };
  document.addEventListener('visibilitychange', refresh);
  setInterval(refresh, 60_000);
}

/** L'exemple vit en mémoire : rien n'est écrit, et les vraies données ne bougent pas. */
export function openDemo(): void {
  const mine = state.data.settings;
  const s = defaultSettings(state.today);
  const garments = demoGarments().map((g) => ({ ...g, ...(['ex04', 'ex10', 'ex26'].includes(g.id) ? { dirty: g.id !== 'ex26', wears: 1 } : {}) }));
  set({
    demo: true, toast: null,
    data: {
      settings: { ...s, onboarded: true, styles: mine.styles.length ? mine.styles : ['decontracte', 'chic', 'streetwear'], neverColors: mine.neverColors, neverTypes: mine.neverTypes, houseNames: mine.houseNames, city: mine.city, weatherCache: mine.weatherCache, photoTipSeen: true, trends: mine.trends, rulesOff: mine.rulesOff },
      garments, worn: [], votes: [], layouts: [], looks: [],
    },
  });
}
export async function closeDemo(): Promise<void> { set({ demo: false, ready: false, toast: null }); await start(); }

// ——— Actions du quotidien ———
export const garment = (id: string) => state.data.garments.find((g) => g.id === id);
export const houseToday = (s: State = state): HouseId => houseOn(s.data.settings, s.today);
export const weatherToday = (s: State = state): Weather => weatherFor(s.data.settings, s.today);
const asMap = (l: Garment[]) => Object.fromEntries(l.map((g) => [g.id, g]));

export function wear(ids: string[], style: StyleId): void {
  const { data, today } = state;
  const c: Change = { garments: {}, worn: {} };
  let list = data.garments;
  // Une seule tenue par jour : la nouvelle remplace celle déjà notée.
  const old = data.worn.find((w) => w.date === today);
  if (old) {
    const back = asMap(unwear(list, old));
    list = list.map((g) => back[g.id] ?? g);
    Object.assign(c.garments!, back);
  }
  const mine = list.filter((g) => ids.includes(g.id));
  const next = mine.map(wearOnce);
  Object.assign(c.garments!, asMap(next));
  c.worn![today] = { date: today, style, ids, at: Date.now(), before: mine.map(snap), after: next.map(snap) };
  apply(c, old ? 'Tenue du jour remplacée' : 'Bonne journée. C’est noté.');
}
export function cancelWorn(date: string): void {
  const w = state.data.worn.find((x) => x.date === date);
  if (w) apply({ garments: asMap(unwear(state.data.garments, w)), worn: { [date]: null } }, 'Tenue retirée, utilisations remises comme avant');
}
export const updateGarments = (l: Garment[], text?: string) => apply({ garments: asMap(l) }, text);
export function machineDone(house: HouseId): void {
  const l = state.data.garments.filter((g) => g.dirty && g.house === house);
  updateGarments(l.map(wash), `${l.length} ${l.length > 1 ? 'vêtements propres' : 'vêtement propre'}`);
}
export function removeGarment(id: string): void { apply({ garments: { [id]: null } }, 'Vêtement supprimé'); }
export function vote(ids: string[], style: StyleId, value: 1 | -1, rules: string[] = []): void {
  const id = `${state.today}|${[...ids].sort().join('+')}`;
  const had = state.data.votes.find((v) => v.id === id);
  if (had?.value === value) apply({ votes: { [id]: null } });
  else {
    const v = { id, date: state.today, style, ids, value, ...(rules.length ? { rules } : {}) };
    const next = [...state.data.votes.filter((x) => x.id !== id), v];
    const stopped = value < 0 ? rules.map((r) => (downsOf(next, r) === STOP ? RULE_NAMES.get(r) : null)).find(Boolean) : null;
    apply({ votes: { [id]: v } }, value > 0 ? 'Noté : ces associations reviendront plus souvent' : stopped ? `Noté. L’app n’utilisera plus « ${stopped} ». Tu peux la reprendre dans les réglages.` : 'Noté : ces associations reviendront moins');
  }
}
export function setHouseToday(h: HouseId): void {
  const s = state.data.settings;
  const past = Object.fromEntries(Object.entries(s.overrides).filter(([d]) => d >= state.today));
  delete past[state.today];
  if (houseOn({ ...s, overrides: past }, state.today) !== h || !s.calendar) past[state.today] = h;
  apply({ settings: { overrides: past } }, `Aujourd’hui : ${s.houseNames[h]}`);
}
/** Arrivée dans une maison : les vêtements emportés changent de place. */
export function arrive(h: HouseId, carried: string[]): void {
  const l = state.data.garments.filter((g) => carried.includes(g.id) && g.house !== h).map((g) => ({ ...g, house: h }));
  apply({ garments: asMap(l), settings: { currentHouse: h, bag: [] } }, l.length ? `${l.length} ${l.length > 1 ? 'vêtements rangés' : 'vêtement rangé'} ici` : 'C’est noté');
}
export const outfitKey = (ids: string[]) => [...ids].sort().join('+');
export const layoutOf = (ids: string[]): OutfitLayout =>
  state.data.layouts.find((l) => l.key === outfitKey(ids)) ?? { key: outfitKey(ids), pos: {}, order: null, outer: 'cote' };
export const newId = () => (crypto.randomUUID?.() ?? `${Date.now().toString(36)}${Math.random().toString(36).slice(2)}`);
