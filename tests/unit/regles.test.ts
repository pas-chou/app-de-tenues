import { describe, expect, test } from 'vitest';
import { TYPES } from '../../src/data/catalog';
import { defaultSettings } from '../../src/data/defaults';
import { demoGarments, makeGarment } from '../../src/data/demo';
import { STYLE_IDS } from '../../src/data/styles';
import { colorInfo, SWATCHES } from '../../src/engine/color';
import { alternatives, propose, slotOf, type Request } from '../../src/engine/propose';
import { fitsWeather } from '../../src/engine/weatherfit';
import { manualWeather, type Level } from '../../src/logic/weather';
import type { Garment, HouseId, StyleId, Vote, Worn } from '../../src/types';

const date = '2030-01-15';
const G = demoGarments();
const req = (o: Partial<Request> = {}): Request => ({
  garments: G, style: 'decontracte', house: 'a', weather: manualWeather('doux', false), settings: defaultSettings(date),
  worn: [], votes: [], date, round: 0, ...o,
});
const get = (id: string, g = G) => g.find((x) => x.id === id)!;
const LEVELS: Level[] = ['froid', 'doux', 'chaud'];
/** Toutes les situations : 8 styles × 2 maisons × 3 temps × pluie ou non, avec un linge sale qui varie. */
const everyCase = (f: (r: Request) => void) => {
  for (const style of STYLE_IDS) for (const house of ['a', 'b'] as HouseId[]) for (const l of LEVELS) for (const rain of [false, true]) for (const k of [0, 2, 3]) {
    const garments = G.map((g, i) => (k && i % k === 0 ? { ...g, dirty: true } : g));
    f(req({ style, house, weather: manualWeather(l, rain), garments }));
  }
};

test('l’exemple contient 40 vêtements', () => expect(G).toHaveLength(40));

describe('règles qui ne se discutent pas', () => {
  test('jamais sale, jamais dans l’autre maison, toujours adapté au temps', () => {
    let seen = 0;
    everyCase((r) => {
      for (const o of propose(r).outfits) for (const id of o.ids) {
        const g = get(id, r.garments); seen++;
        expect(g.dirty).toBe(false); expect(g.house).toBe(r.house); expect(fitsWeather(g, r.weather)).toBe(true);
      }
    });
    expect(seen).toBeGreaterThan(500);
  });
  test('tenues complètes : haut et bas ou robe, chaussures si possible, une pièce par place', () => {
    everyCase((r) => {
      const shoes = r.garments.some((g) => slotOf(g) === 'chaussures' && !g.dirty && g.house === r.house && fitsWeather(g, r.weather));
      for (const o of propose(r).outfits) {
        const slots = o.ids.map((id) => slotOf(get(id, r.garments)));
        expect(new Set(slots).size).toBe(slots.length);
        expect(slots.includes('robe') || ((slots.includes('haut') || slots.includes('maille')) && slots.includes('bas'))).toBe(true);
        if (shoes) expect(slots).toContain('chaussures');
      }
    });
  });
  test('jamais le même haut avec le même bas, même après « Trois autres »', () => {
    everyCase((r) => {
      const seen = new Set<string>();
      for (const round of [0, 1]) {
        const res = propose({ ...r, round });
        if (res.looped) seen.clear();
        for (const o of res.outfits) {
          const bas = o.ids.find((id) => slotOf(get(id)) === 'bas');
          for (const id of o.ids.filter((i) => ['haut', 'maille'].includes(slotOf(get(i))))) {
            expect(seen.has(`${id}|${bas}`)).toBe(false); seen.add(`${id}|${bas}`);
          }
        }
      }
    });
  });
  test('la liste « jamais » est respectée', () => {
    const settings = { ...defaultSettings(date), neverColors: ['noir' as const], neverTypes: ['jean' as const] };
    for (const style of STYLE_IDS) for (const o of propose(req({ style, settings })).outfits) for (const id of o.ids) {
      expect(get(id).type).not.toBe('jean'); expect(colorInfo(get(id).color).family).not.toBe('noir');
    }
  });
  test('le changement d’une pièce respecte les mêmes règles', () => {
    const garments = G.map((g, i) => (i % 2 ? g : { ...g, dirty: true }));
    const r = req({ garments }); const ids = propose(r).outfits[0]!.ids;
    for (const s of ['haut', 'bas', 'chaussures', 'veste'] as const) for (const a of alternatives(r, ids, s)) {
      expect(a.garment.dirty).toBe(false); expect(a.garment.house).toBe('a');
    }
  });
});

describe('propositions', () => {
  test('mêmes données, mêmes propositions, quel que soit l’ordre', () => {
    for (const style of STYLE_IDS) expect(propose(req({ style, garments: [...G].reverse() }))).toEqual(propose(req({ style })));
  });
  test('« Trois autres » change les tenues', () => {
    expect(propose(req({ round: 1 })).outfits.map((o) => o.ids)).not.toEqual(propose(req()).outfits.map((o) => o.ids));
  });
  test('trois tenues pour les 8 styles dans la maison principale', () => {
    for (const style of STYLE_IDS) for (const l of ['froid', 'doux'] as Level[]) expect(propose(req({ style, weather: manualWeather(l, false) })).outfits).toHaveLength(3);
  });
  test('garde-robe vide ou incomplète : aucun plantage, un message', () => {
    expect(propose(req({ garments: [] })).notice).toContain('Ajoute');
    const r = propose(req({ garments: G.filter((g) => slotOf(g) !== 'bas') }));
    expect(r.outfits).toHaveLength(0); expect(r.notice).toContain('un bas');
    const two = propose(req({ garments: [get('ex01'), get('ex27')] }));
    expect(two.outfits).toHaveLength(1); expect(two.notice).toContain('Une seule');
  });
  test('ce qui manque pour le style est dit', () => {
    const g = G.filter((x) => !['pantalon', 'jupe', 'robe', 'habillees', 'bottines'].includes(x.type));
    expect(propose(req({ style: 'chic', garments: g })).missing).toContain('il te manque surtout un pantalon et des chaussures habillées');
    const dirty = G.map((x) => (['pantalon'].includes(x.type) ? { ...x, dirty: true } : x));
    expect(propose(req({ style: 'chic', garments: dirty })).missing).toContain('au sale');
  });
  test('un pouce haut fait monter une association, un pouce bas la fait descendre', () => {
    const rank = (votes: Vote[], ids: string[]) => propose(req({ votes })).outfits.findIndex((o) => ids.every((i) => o.ids.includes(i)));
    const first = propose(req()).outfits[0]!;
    const main = first.ids.filter((i) => ['haut', 'bas', 'maille'].includes(slotOf(get(i))));
    const v = (value: 1 | -1, ids: string[], n: string): Vote => ({ id: n, date, style: 'decontracte', ids, value });
    expect(rank([v(-1, first.ids, '1'), v(-1, first.ids, '2')], main)).not.toBe(0);
    expect(rank([v(1, first.ids, '1')], main)).toBe(0);
  });
  test('une tenue portée hier n’est pas reproposée aujourd’hui', () => {
    const first = propose(req()).outfits[0]!;
    const w: Worn = { date: '2030-01-14', style: 'decontracte', ids: first.ids, at: 0, before: [], after: [] };
    const main = first.ids.filter((i) => ['haut', 'maille', 'bas'].includes(slotOf(get(i))));
    for (const o of propose(req({ worn: [w] })).outfits) expect(main.every((i) => o.ids.includes(i))).toBe(false);
  });
  test('l’osée reste dans le style', () => {
    for (const style of ['sombre', 'minimaliste', 'chic'] as StyleId[]) for (const l of ['froid', 'doux'] as Level[]) {
      for (const o of propose(req({ style, weather: manualWeather(l, false) })).outfits) {
        for (const id of o.ids) expect(['imprime', 'camouflage', 'fleuri']).not.toContain(get(id).pattern);
        expect(o.score.style).toBeGreaterThan(0.7);
      }
    }
  });
  test('200 vêtements : moins de 400 ms', () => {
    const big: Garment[] = Array.from({ length: 200 }, (_, i) => {
      const b = G[i % 40]!; return makeGarment({ ...b, id: `x${i}`, house: 'a', color: i < 40 ? b.color : SWATCHES[(i * 7) % SWATCHES.length]!.hex });
    });
    const t = performance.now(); propose(req({ garments: big })); expect(performance.now() - t).toBeLessThan(400);
  });
});

test('chaque couleur du nuancier est reconnue, et les tailles de départ sont celles demandées', () => {
  for (const s of SWATCHES) expect(colorInfo(s.hex).name).toBe(s.name);
  expect(TYPES.tshirt.size).toEqual({ h: 70 }); expect(TYPES.manteau.size).toEqual({ h: 105 }); expect(TYPES.casquette.size).toEqual({ w: 26 });
});

describe('règles ajoutées à la relecture', () => {
  test('jamais casquette et écharpe ensemble, et trois phrases différentes', () => {
    everyCase((r) => {
      const { outfits } = propose(r);
      for (const o of outfits) { const t = o.ids.map((id) => get(id, r.garments).type); expect(t.includes('casquette') && t.includes('echarpe')).toBe(false); expect(o.pitch.length).toBeGreaterThan(10); }
    });
    for (const style of STYLE_IDS) for (const l of LEVELS) expect(new Set(propose(req({ style, weather: manualWeather(l, false) })).outfits.map((o) => o.pitch)).size).toBe(3);
  });
  test('pas de chemise sous un sweat en streetwear ou en sportif quand un t-shirt est là', () => {
    for (const style of ['streetwear', 'sportif'] as StyleId[]) for (const l of LEVELS) for (const o of propose(req({ style, weather: manualWeather(l, false) })).outfits) {
      const t = o.ids.map((id) => get(id).type); expect(t.includes('chemise') && t.includes('sweat')).toBe(false);
    }
  });
});
