// Astuces et tendances : maximums, vieillissement, vérité des phrases, et priorité aux règles fixes.
import { describe, expect, test } from 'vitest';
import { C, date, g, ids, LOOKS, read, req } from './style-outils';
import { ASTUCES, TROP } from '../../src/data/astuces';
import { materialOf, PATTERNS, TYPES } from '../../src/data/catalog';
import { defaultSettings } from '../../src/data/defaults';
import { TENDANCES } from '../../src/data/tendances';
import {  judge, propose, } from '../../src/engine/propose';
import { addMonths, ageOf, downsOf, inSeason,  matchTrend,  weightOf } from '../../src/engine/regles';
import { manualWeather, } from '../../src/logic/weather';
import type { Garment, Vote } from '../../src/types';

describe('fiches', () => {
  test('chaque fiche est complète et a un exemple', () => {
    const all = [...TENDANCES.map((t) => t.id), ...ASTUCES.map((a) => a.id), TROP.id];
    expect(new Set(all).size).toBe(all.length);
    for (const t of TENDANCES) { expect(t.fin).toMatch(/^\d{4}-\d\d-\d\d$/); expect(t.sources.length).toBeGreaterThan(0); expect(LOOKS[t.id], t.id).toBeTruthy(); for (const s of t.sources) expect(s.url).toMatch(/^https:/); }
    for (const a of ASTUCES) { expect(a.sources[0]!.date).toBeTruthy(); expect(a.bonus).toBeLessThanOrEqual(0.15); }
  });
  test('chaque tendance se reconnaît, et sa phrase est entière', () => {
    for (const t of TENDANCES) { const { style, list } = LOOKS[t.id]!, h = read(list, style).tendances.find((x) => x.id === t.id); expect(h, t.id).toBeTruthy(); expect(h!.phrase).not.toMatch(/[{}]|undefined/); expect(t.styles).toContain(style); }
  });
  test('sans motif, matière ni détail connus, une tendance qui en a besoin ne s’applique pas', () => {
    for (const t of TENDANCES) {
      if (!t.matieres && !t.pieces.some((p) => p.motifs || p.matieres || p.details)) continue;
      const bare = LOOKS[t.id]!.list.map(({ material: _m, detail: _d, ...x }) => ({ ...x, pattern: 'uni' as const }));
      // Un jean est en jean par définition : une seule matière connue ne suffit pas pour « noir ».
      expect(read(bare, LOOKS[t.id]!.style).tendances.map((h) => h.id), t.id).not.toContain(t.id);
    }
  });
  test('la largeur du jean ne donne aucun bonus de tendance', () => {
    for (const t of TENDANCES) for (const p of t.pieces) if (p.types?.includes('jean')) expect(p.coupes).toBeUndefined();
  });
});

describe('le temps qui passe', () => {
  const t = TENDANCES.find((x) => x.id === 'marron-creme')!; // fin 31/03/2027
  test('plein effet, moitié pendant 3 mois, puis rien', () => {
    expect(addMonths('2027-03-31', 3)).toBe('2027-06-30'); expect(addMonths('2027-12-31', 2)).toBe('2028-02-29');
    expect([ageOf(t, '2027-03-31'), ageOf(t, '2027-04-01'), ageOf(t, '2027-06-30'), ageOf(t, '2027-07-01')]).toEqual([1, 0.5, 0.5, 0]);
  });
  test('l’effet réel suit, avec de fausses dates', () => {
    const { list, style } = LOOKS.carreaux!, at = (d: string) => judge(req({ garments: list, style, date: d }), list.map((x) => x.id), 'osee')!.boost.tendance;
    expect(at('2027-12-31')).toBeCloseTo(0.08); expect(at('2028-01-01')).toBeCloseTo(0.04); expect(at('2028-03-31')).toBeCloseTo(0.04); expect(at('2028-04-01')).toBe(0);
  });
  test('une tendance d’hiver ne compte pas en été, et l’inverse', () => {
    expect(inSeason({ saison: 'froid' }, '2027-07-10')).toBe(false); expect(inSeason({ saison: 'froid' }, '2027-01-10')).toBe(true);
    expect(inSeason({ saison: 'chaud' }, '2027-01-10')).toBe(false); expect(inSeason({ saison: 'chaud' }, '2027-07-10')).toBe(true); expect(inSeason({}, '2027-01-10')).toBe(true);
  });
  test('toutes les tendances passées : l’app marche toujours', () => { const r = propose(req({ date: '2035-01-10' })); expect(r.outfits.length).toBe(3); expect(r.outfits.every((o) => !o.boost.tendance)).toBe(true); });
});

describe('astuces', () => {
  const base = () => [g('tshirt', C.blanc), g('jean', C.denim), g('manteau', C.fonce)];
  test('une touche de rouge oui, deux non', () => {
    expect(ids(read([...base(), g('baskets', C.blanc), g('bonnet', C.rouge)], 'decontracte'))).toContain('rouge');
    expect(ids(read([...base(), g('baskets', C.rouge), g('bonnet', C.rouge)], 'decontracte'))).not.toContain('rouge');
    expect(ids(read([g('tshirt', C.rouge), g('jean', C.denim), g('baskets', C.blanc), g('bonnet', C.rouge)], 'decontracte'))).not.toContain('rouge');
    expect(ids(read([...base(), g('baskets', C.blanc), g('bonnet', C.bordeaux)], 'decontracte'))).not.toContain('rouge');
  });
  test('jamais de sandales, ni de grand écart, pour la chaussure à contre-emploi', () => {
    expect(ids(read([g('chemise', C.blanc), g('pantalon', C.noir), g('sandales', C.noir)], 'minimaliste', { weather: manualWeather('chaud', true) }))).not.toContain('contre-emploi');
    expect(ids(read([g('chemise', C.blanc, { dress: 5 }), g('pantalon', C.noir, { dress: 5 }), g('baskets', C.blanc)], 'minimaliste'))).not.toContain('contre-emploi');
    expect(ids(read([g('chemise', C.blanc), g('pantalon', C.noir), g('baskets', C.blanc, { dress: 2 })], 'minimaliste'))).toContain('contre-emploi');
  });
  test('trop de pièces fortes fait descendre, une tenue simple jamais', () => {
    const loud = [g('chemise', C.rouge, { pattern: 'carreaux' }), g('pull', C.turquoise), g('jean', C.denim), g('veste', C.violet, { pattern: 'imprime' }), g('baskets', C.rouge), g('bonnet', C.rouge)];
    expect(read(loud, 'streetwear').malus).toBeLessThan(0); expect(read(base(), 'decontracte').malus).toBe(0); expect(read([g('tshirt', C.blanc), g('jean', C.denim)], 'decontracte').malus).toBe(0);
  });
  test('trois pouces bas arrêtent une règle, et baissent son poids avant', () => {
    const v = (i: number): Vote => ({ id: `v${i}`, date, style: 'decontracte', ids: ['x', `y${i}`], value: -1, rules: ['rouge'] }), votes = [v(1), v(2), v(3)];
    expect([0, 1, 2, 3].map((k) => weightOf(votes.slice(0, k), 'rouge'))).toEqual([1, 0.7, 0.4, 0]); expect(downsOf(votes, 'sandwich')).toBe(0);
    expect(ids(read([...base(), g('baskets', C.blanc), g('bonnet', C.rouge)], 'decontracte', { votes }))).not.toContain('rouge');
  });
  test('tes goûts passent avant : une association refusée ne reçoit aucun bonus', () => {
    const list = [...base(), g('baskets', C.blanc), g('bonnet', C.rouge)], one = list.map((x) => x.id);
    expect(judge(req({ garments: list }), one, 'osee')!.boost.astuces).toBeGreaterThan(0);
    expect(judge(req({ garments: list, votes: [{ id: 'z', date, style: 'chic', ids: one, value: -1 }] }), one, 'osee')!.boost.part).toBe(0);
  });
});

describe('dans les tenues proposées', () => {
  test('même très tendance, un vêtement sale, ailleurs ou refusé n’est jamais proposé', () => {
    const { list } = LOOKS.carreaux!, star = list[0]!, rest = [...list.slice(1), g('tshirt', C.blanc), g('pull', C.ecru), g('pantalon', C.beige), g('manteau', C.camel)];
    const has = (x: Garment, settings = {}) => propose(req({ style: 'vintage', garments: [x, ...rest], settings: { ...defaultSettings(date), trends: 'plus', ...settings } })).outfits.some((o) => o.ids.includes(x.id));
    expect(has(star)).toBe(true); expect(has({ ...star, dirty: true })).toBe(false); expect(has({ ...star, house: 'b' })).toBe(false); expect(has(star, { neverColors: ['bordeaux'] })).toBe(false); expect(has(star, { neverTypes: ['chemise'] })).toBe(false);
  });
  test('tendance non reconnue sous un pull : ce qui est caché ne compte pas', () => {
    const list = [g('tshirt', C.bordeaux), g('pull', C.gris), g('pantalon', C.noir), g('manteau', C.fonce)];
    expect(matchTrend(TENDANCES.find((t) => t.id === 'bordeaux')!, list, false)).toBeNull();
  });
});
