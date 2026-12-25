// Le guide des couleurs, les petits gestes et la pièce à changer.
import { describe, expect, test } from 'vitest';
import { C, g, req } from './style-outils';
import { amis, duoDe, PRINCIPES, SRC, teinteDe, TEINTE_IDS, TEINTES } from '../../src/data/couleurs';
import { GESTES } from '../../src/data/gestes';
import { demoGarments } from '../../src/data/demo';
import { STYLE_IDS } from '../../src/data/styles';
import { SWATCHES } from '../../src/engine/color';
import { accords, changement, copains, duoOf, gestesPour, teinteOf } from '../../src/engine/conseils';
import { isAllowed, judge, propose, slotOf } from '../../src/engine/propose';
import { manualWeather, type Level } from '../../src/logic/weather';
import type { Garment } from '../../src/types';

describe('le guide', () => {
  test('chaque couleur du nuancier a sa fiche, une seule fois', () => {
    for (const s of SWATCHES) expect(teinteDe(s.name), s.name).toBeTruthy();
    expect(TEINTE_IDS.flatMap((t) => TEINTES[t].noms).length).toBe(SWATCHES.length);
  });
  test('chaque couleur a des valeurs sûres, un conseil et des sources', () => {
    for (const t of TEINTE_IDS) { expect(amis(t, 'sur').length, t).toBeGreaterThan(2); expect(TEINTES[t].conseil).toMatch(/\.$/); expect(TEINTES[t].src.length).toBeGreaterThan(0); }
    for (const s of [...Object.values(SRC), ...PRINCIPES.flatMap((p) => p.src), ...GESTES.flatMap((x) => x.sources)]) { expect(s.url).toMatch(/^https:/); expect(s.date).toBeTruthy(); }
  });
  test('un duo est le même dans les deux sens, avec sa source', () => {
    for (const a of TEINTE_IDS) for (const b of TEINTE_IDS) { const d = duoDe(a, b); expect(d).toBe(duoDe(b, a)); if (a === b) expect(d).toBeNull(); if (d) { expect(d.src.length).toBeGreaterThan(0); expect(d.phrase).toMatch(/\.$/); } }
  });
  test('quelques repères connus', () => {
    expect(duoDe('marine', 'camel')!.niveau).toBe('sur'); expect(duoDe('noir', 'marine')!.niveau).toBe('oser'); expect(duoDe('vert', 'rouge')!.niveau).toBe('delicat'); expect(duoDe('turquoise', 'moutarde')).toBeNull();
  });
  test('« bleu denim » ne veut dire jean que sur une pièce en jean', () => {
    expect(teinteOf(g('jean', C.denim))).toBe('denim'); expect(teinteOf(g('sweat', C.denim))).toBe('bleu'); expect(teinteOf(g('jean', C.noir))).toBe('noir');
  });
});

describe('les gestes', () => {
  const doux = req({ weather: manualWeather('doux', false) }), ids = (l: Garment[], o = doux) => gestesPour(l, o, 20).map((x) => x.id);
  test('les manches : jamais sous une veste, ni par temps froid', () => {
    const l = [g('chemise', C.blanc), g('jean', C.denim), g('baskets', C.blanc)];
    expect(ids(l)).toContain('manches'); expect(ids([...l, g('veste', C.noir)])).not.toContain('manches'); expect(ids(l, req())).not.toContain('manches');
  });
  test('pas de revers sur un jean près du corps, ni sous la pluie', () => {
    const l = (fit: Garment['fit']) => [g('tshirt', C.blanc), g('jean', C.denim, { fit }), g('baskets', C.blanc)];
    expect(ids(l('normale'))).toContain('revers'); expect(ids(l('pres'))).not.toContain('revers'); expect(ids(l('normale'), req({ weather: manualWeather('doux', true) }))).not.toContain('revers');
  });
  test('chaussettes et ceinture suivent les chaussures', () => {
    const l = [g('chemise', C.blanc), g('pantalon', C.fonce), g('habillees', C.noir)], t = gestesPour(l, req({ style: 'chic' }), 20).map((x) => x.phrase).join(' ');
    expect(t).toContain('prends-la noire'); expect(t).toContain('ton pantalon gris foncé');
  });
});

describe('la pièce à changer', () => {
  test('corrige un duo délicat', () => {
    const rouge = g('pull', C.rouge), l = [rouge, g('pantalon', '#2f7f4f'), g('baskets', C.blanc)], gris = g('pull', C.ecru);
    const c = changement(req({ garments: [...l, gris] }), l.map((x) => x.id));
    expect(c?.apres.id).toBe(gris.id); expect(c!.phrase).toContain('ne se mettent pas en valeur');
  });
  test('réveille une tenue toute calme avec une petite pièce', () => {
    const l = [g('pull', C.gris), g('jean', C.noir), g('manteau', C.noir), g('baskets', C.blanc)], b = g('echarpe', C.bordeaux);
    const c = changement(req({ garments: [...l, b] }), l.map((x) => x.id));
    expect(c?.apres.id).toBe(b.id); expect(c!.avant).toBeNull(); expect(c!.phrase).toContain('réveille');
  });
  test('ne propose que du propre, d’ici et adapté au temps ; ne crée jamais de duo délicat', () => {
    let seen = 0;
    for (const style of STYLE_IDS) for (const level of ['froid', 'doux', 'chaud'] as Level[]) for (const round of [0, 1]) {
      const garments = demoGarments(), r = req({ garments, style, weather: manualWeather(level, round === 1), round });
      for (const o of propose(r).outfits) {
        const c = changement(r, o.ids, o.kind), list = o.ids.map((i) => garments.find((x) => x.id === i)!);
        expect(gestesPour(list, r).length).toBeLessThanOrEqual(2);
        for (const x of gestesPour(list, r, 20)) expect(x.phrase).not.toMatch(/undefined|[{}]/);
        if (!c) continue;
        seen++;
        expect(isAllowed(c.apres, r)).toBe(true); expect(o.ids).not.toContain(c.apres.id); expect(c.avant ? slotOf(c.avant) : c.slot).toBe(slotOf(c.apres));
        if (/^Pour changer/.test(c.phrase)) expect(teinteOf(c.apres)).not.toBe(teinteOf(c.avant!));
        const next = [...list.filter((x) => x !== c.avant), c.apres], bad = (l: Garment[]) => accords(l).filter((a) => a.duo.niveau === 'delicat').length;
        expect(bad(next)).toBeLessThanOrEqual(bad(list));
        expect(judge(r, next.map((x) => x.id), o.kind)!.score.total).toBeGreaterThan(o.score.total - 0.07);
      }
    }
    console.log('changements proposés :', seen); expect(seen).toBeGreaterThan(20);
  });
  test('les copains d’un vêtement : autre place, jamais délicat', () => {
    const all = demoGarments();
    for (const x of all) for (const c of copains(x, all)) { expect(slotOf(c.g)).not.toBe(slotOf(x)); expect(duoOf(x, c.g)!.niveau).not.toBe('delicat'); }
  });
});

test('beige et gris : délicat seuls, à oser quand un jean ou du blanc fait le lien', () => {
  const l = [g('pull', C.gris), g('pantalon', C.beige), g('bottines', C.noir)], of = (x: Garment[]) => accords(x).find((a) => a.a === x[0] && a.b === x[1]);
  expect(of(l)!.duo.niveau).toBe('delicat');
  const m = [l[0]!, l[1]!, g('baskets', C.blanc)]; expect(of(m)!.duo.niveau).toBe('oser'); expect(of(m)!.duo.phrase).toContain('tes baskets blanches font le lien');
  expect(duoOf(g('manteau', C.fonce), g('pantalon', C.beige))).toBeNull();
});
