// Six looks fabriqués : deux faisables, deux approchants, deux impossibles.
import { describe, expect, test } from 'vitest';
import { remake, withPiece } from '../../src/engine/look';
import { LOOKS_MIN, looksTaste, summarize, summaryLines } from '../../src/engine/gouts';
import { defaultSettings } from '../../src/data/defaults';
import { demoGarments } from '../../src/data/demo';
import { manualWeather } from '../../src/logic/weather';
import type { Garment, Look, LookPiece } from '../../src/types';
const G = demoGarments(), run = (p: LookPiece[], garments: Garment[] = G, settings = {}) => remake(p, { garments, house: 'a', weather: manualWeather('froid', false), settings: { ...defaultSettings('2026-12-28'), ...settings } });
const P = (type: LookPiece['type'], color: string, more: Partial<LookPiece> = {}): LookPiece => ({ type, color, ...more });
const campus = [P('chemise', '#aac8e6'), P('pull', '#202b46'), P('pantalon', '#cbb591'), P('habillees', '#6b4530')];
describe('six looks', () => {
  test('1. campus : très proche', () => { const r = run(campus); expect(r.verdict).toBe('proche'); expect(r.ids).toEqual(['ex10', 'ex18', 'ex30', 'ex37']); expect(r.notes).toEqual([]); });
  test('2. sweat gris, jean noir ample : très proche', () => { const r = run([P('sweat', '#909397', { fit: 'ample' }), P('jean', '#18191c', { fit: 'ample' }), P('veste', '#18191c'), P('baskets', '#f4f3ef')]); expect(r.verdict).toBe('proche'); expect(r.ids).toEqual(['ex15', 'ex28', 'ex23', 'ex35']); });
  test('3. sweat crème et pantalon marron : même idée, remplacements nommés', () => { const r = run([P('sweat', '#ebe1cc'), P('pantalon', '#6a4631'), P('baskets', '#f5f4f0')]); expect(r.verdict).toBe('idee'); expect(r.notes.some((n) => /^Ton sweat .* remplace le sweat écru/.test(n))).toBe(true); expect(r.notes.some((n) => /pantalon marron/.test(n))).toBe(true); });
  test('4. pull violet et jean clair : même idée', () => { const r = run([P('pull', '#6b4a95'), P('jean', '#8fb0d6'), P('bottines', '#6a4631')]); expect(r.verdict).toBe('idee'); expect(r.ids).toHaveLength(3); });
  test('5. robe à fleurs : il manque l’essentiel', () => { const r = run([P('robe', '#c83a7b', { pattern: 'fleuri' }), P('sandales', '#cdb796')]); expect(r.verdict).toBe('manque'); expect(r.notes[0]).toMatch(/Rien chez toi ne remplace la robe/); });
  test('6. jupe à carreaux et polo : il manque l’essentiel', () => { const r = run([P('polo', '#f5f4f0'), P('jupe', '#c3292d', { pattern: 'carreaux' }), P('sandales', '#17181b')]); expect(r.verdict).toBe('manque'); });
});
test('la bonne pièce au sale, ailleurs ou refusée : dite, et jamais proposée', () => {
  const dirty = run(campus, G.map((g) => (g.id === 'ex18' ? { ...g, dirty: true } : g)));
  expect(dirty.ids).not.toContain('ex18'); expect(dirty.notes[0]).toBe('Ton pull bleu marine irait mieux, mais il est au sale.'); expect(dirty.notes[1]).toMatch(/^Ton pull .* remplace le pull bleu marine/); expect(dirty.verdict).toBe('idee');
  const away = run(campus, G.map((g) => (g.id === 'ex37' ? { ...g, house: 'b' as const } : g))); expect(away.notes.join(' ')).toMatch(/Tes chaussures habillées marron iraient mieux, mais elles sont dans Maison 2/);
  const never = run(campus, G, { neverTypes: ['pull'] }); expect(never.ids).not.toContain('ex18'); expect(never.notes.join(' ')).not.toMatch(/ton pull/i);
});
test('le même type passe avant la bonne couleur', () => { const r = run([P('pull', '#17181b'), P('jean', '#17181b')]); expect(r.found[0]!.garment!.type).toBe('pull'); });
test('une pièce par place', () => { const l = withPiece(withPiece(withPiece([], P('tshirt', '#ffffff')), P('jean', '#000000')), P('robe', '#000000')); expect(l.map((p) => p.type)).toEqual(['robe']); expect(withPiece(l, P('pull', '#000000')).map((p) => p.type)).toEqual(['robe', 'pull']); });
test('résumé des goûts à partir de 5 looks seulement', () => {
  const look = (i: number, pieces: LookPiece[]): Look => ({ id: `${i}`, at: i, style: null, pieces, pic: false }), l = [1, 2, 3, 4, 5].map((i) => look(i, [P('pull', '#ebe1cc', { fit: 'ample' }), P(i % 2 ? 'jean' : 'pantalon', '#17181b')]));
  expect(summarize(l.slice(0, LOOKS_MIN - 1))).toBeNull(); expect(summaryLines(summarize(l)!).map((x) => x.replace(/\u00a0/g, ' '))).toEqual(['Couleurs : beige, noir', 'Pièces : pulls, jeans, pantalons', 'Coupe : ample']);
  const t = looksTaste(l)!; expect(t([G[18]!])).toBeGreaterThan(t([G[4]!])); expect(t(G)).toBeLessThanOrEqual(0.04);
});
