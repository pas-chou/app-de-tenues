// Outils partagés par les tests des règles de style.
import { expect } from 'vitest';
import { materialOf, PATTERNS, TYPES } from '../../src/data/catalog';
import { defaultSettings } from '../../src/data/defaults';
import { demoGarments, makeGarment } from '../../src/data/demo';
import { STYLE_IDS } from '../../src/data/styles';
import { colorInfo, isNeutral } from '../../src/engine/color';
import { asOutfit, isAllowed,  propose, slotOf, type Request } from '../../src/engine/propose';
import {  MAX_ASTUCES, MAX_TENDANCE,  readRules, reglesFor, } from '../../src/engine/regles';
import { isHidden, itemFit } from '../../src/engine/score';
import { STYLES } from '../../src/data/styles';
import { manualWeather, type Level } from '../../src/logic/weather';
import type { Garment, HouseId, StyleId, TypeId } from '../../src/types';

export const date = '2026-12-28', C = { noir: '#17181b', blanc: '#f5f4f0', gris: '#8d9095', fonce: '#474a50', ecru: '#ebe1cc', beige: '#cdb796', camel: '#b58550', marron: '#6a4631', marine: '#1f2a44', rouge: '#c3292d', violet: '#6b4a95', turquoise: '#2e9a9b', bordeaux: '#6b1f2f', denim: '#4c6b92' };
let n = 0;
export const g = (type: TypeId, color: string, more: Partial<Garment> = {}) => makeGarment({ id: `t${++n}`, type, color, ...more });
export const req = (o: Partial<Request> = {}): Request => ({ garments: demoGarments(), style: 'decontracte', house: 'a', weather: manualWeather('froid', false), settings: defaultSettings(date), worn: [], votes: [], date, round: 0, ...o });
export const read = (list: Garment[], style: StyleId, o: Partial<Request> = {}) => { const r = req({ garments: list, style, ...o }); return readRules(asOutfit(list)!, reglesFor(r)); };
export const ids = (r: ReturnType<typeof read>) => [...r.astuces, ...r.tendances].map((h) => h.id);

/** Garde-robe d'essai où chaque tendance a ses pièces. */
export const LOOKS: Record<string, { style: StyleId; list: Garment[] }> = {
  rando: { style: 'preppy', list: [g('polo', C.marine, { detail: 'rugby' }), g('pantalon', C.beige, { dress: 3 }), g('bottines', C.marron, { detail: 'marche' })] },
  carreaux: { style: 'vintage', list: [g('chemise', C.bordeaux, { pattern: 'carreaux', dress: 2 }), g('jean', C.denim), g('bottines', C.marron)] },
  'rouge-violet': { style: 'streetwear', list: [g('sweat', C.violet), g('jean', C.noir), g('baskets', C.rouge)] },
  franches: { style: 'streetwear', list: [g('sweat', C.turquoise), g('jean', C.noir), g('baskets', C.rouge)] },
  'col-zippe': { style: 'minimaliste', list: [g('tshirt', C.blanc), g('pull', C.gris, { detail: 'demizip' }), g('pantalon', C.noir), g('baskets', C.blanc)] },
  toile: { style: 'decontracte', list: [g('tshirt', C.blanc), g('jean', C.denim), g('baskets', C.blanc, { detail: 'toile' })] },
  'marron-creme': { style: 'minimaliste', list: [g('pull', C.ecru), g('pantalon', C.marron), g('manteau', C.camel), g('bottines', C.marron)] },
  bordeaux: { style: 'chic', list: [g('pull', C.bordeaux), g('pantalon', C.fonce), g('manteau', C.fonce), g('habillees', C.noir)] },
  noir: { style: 'sombre', list: [g('pull', C.noir, { material: 'laine' }), g('jean', C.noir), g('bottines', C.noir, { material: 'cuir' })] },
  tailleur: { style: 'chic', list: [g('chemise', C.blanc, { fit: 'pres' }), g('pantalon', C.fonce, { fit: 'ample' }), g('blazer', C.fonce, { detail: 'souple' }), g('habillees', C.noir, { detail: 'mocassin' })] },
  'sport-retro': { style: 'sportif', list: [g('tshirt', C.blanc), g('jogging', C.noir), g('veste', C.marine, { detail: 'survetement' }), g('baskets', C.blanc)] },
  cuir: { style: 'streetwear', list: [g('sweat', C.gris, { detail: 'capuche' }), g('jean', C.noir), g('veste', C.noir, { material: 'cuir' }), g('baskets', C.blanc)] },
  motifs: { style: 'vintage', list: [g('chemise', C.bordeaux, { pattern: 'raye' }), g('pull', C.bordeaux, { pattern: 'jacquard' }), g('jean', C.denim), g('bottines', C.marron)] },
};

/** Vérificateurs écrits à part, sans réutiliser le moteur : la phrase affichée est-elle vraie ? */
export function lies(phrase: string, id: string, list: Garment[]): string | null {
  const seen = list.filter((x) => !isHidden(x, list)), at = (s: string) => list.find((x) => slotOf(x) === s), name = (x?: Garment) => x && colorInfo(x.color).name;
  const top = at('robe') ?? at('maille') ?? at('haut'), low = at('robe') ?? at('bas'), shoes = at('chaussures');
  const words = [...phrase.toLowerCase().matchAll(/\b(?:ton|ta|tes) ([a-zéèêûâ-]+)/g)].map((m) => m[1]!);
  if (words.some((w) => !list.some((x) => TYPES[x.type].label.toLowerCase().startsWith(w)))) return 'parle d’une pièce absente';
  if (id === 'sandwich') return shoes && [name(at('veste')), name(top)].includes(name(shoes)) && name(low) !== name(shoes) ? null : 'couleurs non reprises';
  if (id === 'rouge') return seen.filter((x) => !isNeutral(x)).length === 1 && seen.filter((x) => name(x) === 'rouge').length === 1 ? null : 'pas une seule touche';
  if (id === 'volumes') return new Set([top!.fit, low!.fit]).size === 2 && top!.fit !== 'normale' && low!.fit !== 'normale' ? null : 'volumes';
  if (id === 'ton-sur-ton') return new Set(seen.map((x) => colorInfo(x.color).family)).size === 1 && new Set(seen.map(materialOf).filter(Boolean)).size > 1 ? null : 'tons ou matières';
  if (id === 'contre-emploi') { const o = list.filter((x) => ['haut', 'maille', 'veste', 'bas', 'robe'].includes(slotOf(x))); return /détendent/.test(phrase) ? (o.every((x) => x.dress > shoes!.dress) ? null : 'pas plus habillés') : o.every((x) => x.dress <= 3) ? null : 'pas si simples'; }
  if (id === 'carreaux') return seen.filter((x) => PATTERNS[x.pattern].strength > 0.3).length === 1 ? null : 'plusieurs motifs';
  if (id === 'noir') return seen.every((x) => name(x) === 'noir') ? null : 'pas tout noir';
  if (id === 'cuir') return at('veste')?.material === 'cuir' && at('maille')?.detail === 'capuche' ? null : 'cuir ou capuche';
  if (id === 'toile') return shoes?.detail === 'toile' ? null : 'toile';
  if (id === 'bordeaux') return at('manteau') || at('veste') ? null : 'manteau';
  if (id === 'col-zippe') return at('maille')?.detail === 'demizip' && at('haut')?.type === 'tshirt' ? null : 'zip';
  return null;
}

/** Un quart des 1 152 matins : règles fixes, maximums, tenue sûre et vérité des phrases. */
export function mornings(part: number): void {
  // Garde-robes tirées au hasard, avec un hasard fixe : informations présentes ou absentes, sale, autre maison.
  let seed = 7 + 1000 * part; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, pick = <T,>(l: readonly T[]) => l[Math.floor(rnd() * l.length)]!;
  const wardrobe = () => Object.values(LOOKS).flatMap((l) => l.list).concat(demoGarments()).map((x, i) => {
    const y = { ...x, id: `w${i}`, dirty: rnd() < 0.2, house: (rnd() < 0.75 ? 'a' : 'b') as HouseId, fit: pick(['ample', 'normale', 'pres'] as const) };
    if (rnd() < 0.3) { delete y.material; delete y.detail; } return y;
  }).concat([g('bonnet', C.rouge), g('echarpe', C.rouge), g('casquette', C.rouge)]);
    const used = new Set<string>(); let outfits = 0;
    for (let k = part * 6; k < part * 6 + 6; k++) {
      const garments = wardrobe();
      for (const style of STYLE_IDS) for (const level of ['froid', 'doux', 'chaud'] as Level[]) for (const trends of ['peu', 'plus'] as const) {
        const r = req({ garments, style, weather: manualWeather(level, k % 3 === 0), date: pick(['2026-12-28', '2027-02-10', '2027-05-10', '2027-08-10']), round: k % 2, settings: { ...defaultSettings(date), trends, neverTypes: k % 4 === 0 ? ['bonnet', 'veste'] : [], neverColors: k % 5 === 0 ? ['rouge', 'bordeaux'] : [] } });
        for (const o of propose(r).outfits) {
          outfits++;
          const list = o.ids.map((i) => garments.find((x) => x.id === i)!), t = o.boost.hits.filter((h) => h.tendance), a = o.boost.hits.filter((h) => !h.tendance);
          expect(list.every((x) => isAllowed(x, r) && !x.dirty && x.house === 'a' && !r.settings.neverTypes.includes(x.type) && !r.settings.neverColors.includes(colorInfo(x.color).family))).toBe(true);
          expect(Math.abs(o.boost.astuces)).toBeLessThanOrEqual(MAX_ASTUCES); expect(o.boost.tendance).toBeLessThanOrEqual(MAX_TENDANCE[trends]);
          expect(a.length).toBeLessThanOrEqual({ sure: 1, travaillee: 2, osee: 1 }[o.kind]); expect(t.length).toBeLessThanOrEqual(o.kind === 'osee' ? 1 : 0);
          if (o.kind === 'sure') { expect(o.boost.tendance).toBe(0); expect(o.boost.astuces).toBeLessThanOrEqual(0); }
          for (const h of o.boost.hits) { used.add(h.id); expect(lies(h.phrase, h.id, list), `${h.phrase} | ${list.map((x) => `${x.type} ${x.color}`).join()}`).toBeNull(); }
          if (o.boost.hits.length) for (const x of list.filter((q) => !isHidden(q, list))) expect(itemFit(x, STYLES[style])).toBeGreaterThanOrEqual(0.55);
          expect(o.pitch).not.toMatch(/undefined|[{}]/);
        }
      }
    }
    expect(outfits).toBeGreaterThan(600); console.log('règles vues :', [...used].sort().join(', ')); expect(used.size).toBeGreaterThan(9);
}
