import { describe, expect, test } from 'vitest';
import { defaultSettings } from '../../src/data/defaults';
import { demoGarments } from '../../src/data/demo';
import { addDays, dayOf, daysBetween, mondayOf } from '../../src/logic/dates';
import { houseOn, planBag, stayLength } from '../../src/logic/houses';
import { shortages, shortageText, snap, unwear, wash, wearOnce } from '../../src/logic/laundry';
import { fetchWeather, manualWeather, summarize, weatherFor } from '../../src/logic/weather';
import type { HouseId, Settings, Worn } from '../../src/types';

const G = demoGarments();
const cal = [...Array(7).fill('a'), ...Array(7).fill('b')] as HouseId[];
const S = (o: Partial<Settings> = {}): Settings => ({ ...defaultSettings('2030-01-07'), calendar: cal, calendarStart: '2030-01-07', ...o });

describe('calendrier', () => {
  test('juste au changement d’heure, toute l’année, minuit compris', () => {
    // 31 mars et 27 octobre 2030 : changements d'heure en Europe.
    for (const [from, to] of [['2030-03-30', '2030-04-01'], ['2030-10-26', '2030-10-28']] as const) expect(daysBetween(from, to)).toBe(2);
    let d = '2030-01-07';
    for (let i = 0; i < 800; i++) { expect(houseOn(S(), d)).toBe(cal[i % 14]); d = addDays(d, 1); }
    for (const h of [0, 2, 3, 23]) expect(dayOf(new Date(2030, 2, 31, h, 30))).toBe('2030-03-31');
    for (const h of [0, 2, 3, 23]) expect(dayOf(new Date(2030, 9, 27, h, 30))).toBe('2030-10-27');
  });
  test('avant le début aussi, et le lundi est bien trouvé', () => {
    expect(houseOn(S(), '2030-01-06')).toBe('b'); expect(mondayOf('2030-01-13')).toBe('2030-01-07'); expect(mondayOf('2030-01-07')).toBe('2030-01-07');
  });
  test('un changement d’un jour ne casse pas la suite', () => {
    const s = S({ overrides: { '2030-01-09': 'b' } });
    expect(['08', '09', '10'].map((d) => houseOn(s, `2030-01-${d}`))).toEqual(['a', 'b', 'a']);
    expect(stayLength(S(), '2030-01-14')).toBe(7); expect(stayLength(s, '2030-01-09')).toBe(1);
  });
  test('sans calendrier : la dernière maison choisie', () => expect(houseOn(S({ calendar: null, currentHouse: 'b' }), '2030-02-02')).toBe('b'));
});

describe('linge', () => {
  const by = (t: string) => G.find((g) => g.type === t)!;
  test('passe au sale au bon moment', () => {
    for (const [t, n] of [['tshirt', 1], ['chemise', 1], ['polo', 1], ['maillot', 1], ['jogging', 2], ['short', 2], ['sweat', 3], ['pantalon', 3], ['jean', 4], ['pull', 4], ['echarpe', 5]] as const) {
      let g = by(t);
      for (let i = 1; i <= n; i++) { expect(g.dirty).toBe(false); g = wearOnce(g); }
      expect(g.dirty).toBe(true); expect(wash(g)).toEqual(by(t));
    }
    for (const t of ['veste', 'manteau', 'baskets', 'casquette']) { let g = by(t); for (let i = 0; i < 50; i++) g = wearOnce(g); expect(g.dirty).toBe(false); }
  });
  const wear = (ids: string[], g = G) => {
    const before = ids.map((id) => snap(g.find((x) => x.id === id)!));
    const next = g.map((x) => (ids.includes(x.id) ? wearOnce(x) : x));
    const w: Worn = { date: '2030-01-08', style: 'chic', ids, at: 1, before, after: ids.map((id) => snap(next.find((x) => x.id === id)!)) };
    return { next, w };
  };
  test('annulation exacte d’une tenue portée', () => {
    const start = G.map((g, i) => ({ ...g, wears: i % 3 === 2 ? 1 : 0 }));
    const { next, w } = wear(['ex01', 'ex27', 'ex15', 'ex35'], start);
    expect(next.find((g) => g.id === 'ex01')!.dirty).toBe(true);
    const back = unwear(next, w);
    expect(next.map((g) => back.find((b) => b.id === g.id) ?? g)).toEqual(start);
  });
  test('annuler ne resalit pas un vêtement lavé entre-temps', () => {
    const { next, w } = wear(['ex01', 'ex27']);
    const washed = next.map((g) => (g.id === 'ex01' ? wash(g) : g));
    expect(unwear(washed, w).map((g) => g.id)).toEqual(['ex27']);
  });
  test('alerte avant la panne', () => {
    let left = 0; const g = G.map((x) => (['tshirt', 'polo', 'chemise', 'maillot'].includes(x.type) && x.house === 'b' && ++left > 2 ? { ...x, dirty: true } : x));
    expect(shortages(g, 'b').map(shortageText)).toEqual(['Plus que 2 hauts propres ici']); expect(shortages(G, 'b')).toEqual([]);
  });
});

test('la veille : ce qui manque là-bas et le sac', () => {
  const s = S({ styles: ['chic'] });
  expect(planBag(G, s, '2030-01-10', null)).toBeNull();
  const p = planBag(G, s, '2030-01-13', manualWeather('froid', false))!;
  expect(p.to).toBe('b'); expect(p.nights).toBe(7);
  expect(p.lacks.find((l) => l.label === 'hauts')).toEqual({ label: 'hauts', have: 5, need: 7 });
  expect(p.suggested.every((g) => g.house === 'a' && !g.dirty)).toBe(true); expect(p.suggested.length).toBeGreaterThan(0);
});

describe('météo', () => {
  const hours = Array.from({ length: 48 }, (_, i) => `${i < 24 ? '2030-01-08' : '2030-01-09'}T${String(i % 24).padStart(2, '0')}:00`);
  const hourly = { time: hours, apparent_temperature: hours.map((_, i) => i % 24), precipitation: hours.map((_, i) => (i === 12 ? 2 : 0)), precipitation_probability: hours.map(() => 80), wind_speed_10m: hours.map((_, i) => (i === 3 ? 99 : 20)) };
  test('résume matin, après-midi, pluie et vent de la journée', () => {
    expect(summarize(hourly, '2030-01-08')).toEqual({ am: 9, pm: 16, rain: true, wind: 20, source: 'auto' });
    expect(summarize(hourly, '2030-01-09')?.rain).toBe(false); expect(summarize(hourly, '2030-02-01')).toBeNull();
  });
  test('sans ville, sans réseau ou périmée : une réponse quand même', async () => {
    expect(weatherFor(S(), '2030-01-08').source).toBe('manuel');
    const city = { name: 'x', lat: 1, lon: 2 }; const w = manualWeather('chaud', true);
    const s = S({ city, weatherCache: { date: '2030-01-07', at: 0, cityKey: '1,2', today: manualWeather('froid', false), tomorrow: w } });
    expect(weatherFor(s, '2030-01-08')).toEqual(w); expect(weatherFor(s, '2030-01-20').source).toBe('manuel');
    expect(weatherFor({ ...s, manualWeather: { date: '2030-01-08', level: 'froid', rain: false } }, '2030-01-08').am).toBe(3);
    const f = globalThis.fetch; globalThis.fetch = () => Promise.reject(new Error('hors réseau'));
    await expect(fetchWeather(city, '2030-01-08')).rejects.toThrow(); globalThis.fetch = f;
  });
});
