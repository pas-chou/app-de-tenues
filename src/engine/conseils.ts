/**
 * Les conseils sur une tenue ou un vêtement : l'accord des couleurs, les petits gestes, et la pièce à changer.
 * Rien ici ne change la note d'une tenue ni l'ordre des propositions.
 */
import { duoDe, duoPrecis, teinteDe, type Duo, type Niveau, type TeinteId } from '../data/couleurs';
import { PATTERNS, TYPES } from '../data/catalog';
import { GESTES } from '../data/gestes';
import { STYLES } from '../data/styles';
import type { Source } from '../data/tendances';
import type { Garment, Slot } from '../types';
import { colorInfo, isNeutral } from './color';
import { alternatives, judge, slotOf, type Kind, type Request } from './propose';
import { isHidden, itemFit } from './score';
import { mine } from './words';

type Coloured = Pick<Garment, 'type' | 'color' | 'material'>;
/** La teinte d'un vêtement. « Bleu denim » ne veut dire « jean » que sur une pièce en jean. */
export function teinteOf(g: Coloured): TeinteId {
  const c = colorInfo(g.color);
  const jean = g.material === 'jean' || (g.type === 'jean' && !g.material) || (g.type === 'veste' && !g.material && c.name === 'bleu denim');
  if (jean && c.family === 'bleu') return 'denim';
  return c.name === 'bleu denim' ? 'bleu' : teinteDe(c.name);
}
export function duoOf(a: Coloured, b: Coloured): Duo | null {
  const duo = duoDe(teinteOf(a), teinteOf(b));
  // Les sources visent le gris moyen, pas le gris presque noir : là, l'app ne sait pas.
  return duo?.niveau === 'delicat' && [a, b].some((x) => colorInfo(x.color).name === 'gris foncé') ? null : duo;
}

export interface Accord { a: Garment; b: Garment; duo: Duo }
/** Les places qui prennent le plus de surface comptent d'abord. */
const POIDS: Record<Slot, number> = { bas: 5, maille: 5, haut: 5, robe: 6, veste: 4, chaussures: 2, echarpe: 2, chapeau: 1 };
/** Tous les duos connus entre les pièces visibles, le plus utile d'abord : un duo délicat, puis les grandes pièces. */
export function accords(list: Garment[]): Accord[] {
  const vues = list.filter((g) => !isHidden(g, list)), out = new Map<string, Accord & { v: number }>();
  vues.forEach((a, i) => vues.slice(i + 1).forEach((b) => {
    let duo = duoOf(a, b); const k = [teinteOf(a), teinteOf(b)].sort().join();
    if (!duo) return;
    // Un gris délicat passe si un jean ou du blanc fait déjà le lien : le conseil ne demande pas ce qui est là.
    const lien = duo.niveau === 'delicat' && k.includes('gris') ? vues.find((x) => ['denim', 'blanc'].includes(teinteOf(x))) : undefined;
    if (lien) duo = { ...duo, niveau: 'oser', phrase: `Un peu ternes à deux, mais ${mine(lien)} ${TYPES[lien.type].many ? 'font' : 'fait'} le lien.` };
    const v = POIDS[slotOf(a)] + POIDS[slotOf(b)] + (duo.niveau === 'delicat' ? 20 : 0) + (duoPrecis(teinteOf(a), teinteOf(b)) ? 6 : 0);
    if (v > (out.get(k)?.v ?? -1)) out.set(k, { a, b, duo, v });
  }));
  return [...out.values()].sort((x, y) => y.v - x.v).map(({ v: _v, ...x }) => x);
}

export interface Conseil { id: string; nom: string; phrase: string; explication: string; sources: Source[] }
export function gestesPour(list: Garment[], r: Pick<Request, 'style' | 'weather'>, max = 2): Conseil[] {
  const get = (s: Slot) => list.find((g) => slotOf(g) === s);
  const v = { list, style: r.style, froid: r.weather.am < 12, pluie: r.weather.rain, get };
  const hits = GESTES.flatMap((g) => { const phrase = g.voir(v); return phrase ? [{ id: g.id, nom: g.nom, phrase, explication: g.explication, sources: g.sources, force: g.force }] : []; }).sort((a, b) => b.force - a.force);
  // Deux conseils sur la même chose se répètent : un seul sur les chaussettes, un seul sur la ceinture.
  const sujet = (id: string) => (/ceinture/.test(id) ? 'ceinture' : /chaussettes|lacets|revers/.test(id) ? 'pieds' : /rentree|devant|carreaux/.test(id) ? 'haut' : id);
  return hits.filter((h, i) => hits.findIndex((x) => sujet(x.id) === sujet(h.id)) === i).slice(0, max).map(({ force: _f, ...h }) => h);
}

export interface Changement { slot: Slot; avant: Garment | null; apres: Garment; phrase: string; duo: Duo | null }
const vif = (g: Garment) => !isNeutral(g);
const fort = (g: Garment) => PATTERNS[g.pattern].strength >= 0.6;
const NOTE: Record<Niveau, number> = { sur: 1, oser: 0.2, delicat: -2 };

/**
 * La pièce à changer pour que la tenue soit mieux, avec les vêtements propres d'ici. Null s'il n'y a rien d'utile à dire.
 * On cherche d'abord à corriger (couleurs délicates, deux motifs), puis à réveiller une tenue toute calme, puis un meilleur accord, et enfin une variante aussi bonne.
 */
export function changement(r: Request, ids: string[], kind?: Kind): Changement | null {
  const list = ids.map((id) => r.garments.find((g) => g.id === id)).filter((g): g is Garment => !!g);
  const now = judge(r, ids, kind);
  if (!now) return null;
  const sheet = STYLES[r.style], vues = (l: Garment[]) => l.filter((g) => !isHidden(g, l));
  const soucis = (l: Garment[]) => accords(l).filter((a) => a.duo.niveau === 'delicat');
  const motifs = (l: Garment[]) => vues(l).filter(fort);
  const note = (l: Garment[]) => { const d = accords(l); return d.length ? d.reduce((s, x) => s + NOTE[x.duo.niveau], 0) / d.length : 0; };
  const souci = soucis(list)[0], deux = motifs(list), calme = !vues(list).some(vif), base = note(list);
  const reveil = calme && sheet.vif >= 0.2 && r.style !== 'sombre';
  let best: (Changement & { v: number }) | null = null;
  const slots: Slot[] = ['chaussures', 'echarpe', 'chapeau', 'haut', 'maille', 'veste', 'bas'];
  for (const slot of slots) {
    const avant = list.find((g) => slotOf(g) === slot) ?? null;
    // On n'ajoute qu'un accessoire ; ajouter une couche changerait la chaleur.
    if (!avant && slot !== 'echarpe' && slot !== 'chapeau') continue;
    if (avant && isHidden(avant, list)) continue;
    const rest = list.filter((g) => g !== avant);
    for (const { garment: apres, score } of alternatives(r, ids, slot).slice(0, 8)) {
      const next = [...rest, apres], gain = score - now.score.total;
      const corrige = !!souci && !!avant && (souci.a === avant || souci.b === avant);
      if (gain < (corrige ? -0.06 : -0.03) || itemFit(apres, sheet) < 0.5 || isHidden(apres, next)) continue;
      const reste = soucis(next), moins = motifs(next);
      if (reste.length > soucis(list).length || moins.length > Math.max(1, deux.length)) continue;
      const liens = vues(rest).map((g) => ({ g, duo: duoOf(apres, g) })).filter((x): x is { g: Garment; duo: Duo } => x.duo?.niveau === 'sur').sort((a, b) => POIDS[slotOf(b.g)] - POIDS[slotOf(a.g)]);
      const lien = liens.find((x) => duoPrecis(teinteOf(apres), teinteOf(x.g))) ?? liens[0];
      // « Encore mieux » doit être vrai : la pièce d'avant n'avait pas déjà un aussi bon accord.
      const aussiBien = (x: Garment, l: { g: Garment }) => duoOf(x, l.g)?.niveau === 'sur' && (duoPrecis(teinteOf(x), teinteOf(l.g)) || !duoPrecis(teinteOf(apres), teinteOf(l.g)));
      const petit = ['chaussures', 'echarpe', 'chapeau'].includes(slot);
      let v = gain + (note(next) - base) * 0.05, phrase = '';
      if (corrige && souci && avant && !reste.some((x) => x.a === apres || x.b === apres)) {
        const autre = souci.a === avant ? souci.b : souci.a;
        v += 0.4; phrase = `${cap(mine(avant))} et ${mine(autre)} ne se mettent pas en valeur. Avec ${mine(apres)}, c’est plus net.`;
      } else if (deux.length > 1 && avant && deux.includes(avant) && moins.length < deux.length) {
        v += 0.3; phrase = `Deux motifs se disputent l’attention. Avec ${mine(apres)}, un seul se remarque.`;
      } else if (reveil && petit && vif(apres) && lien) {
        v += 0.15; phrase = `Tout est en couleurs calmes : ${mine(apres)} ${TYPES[apres.type].many ? 'réveillent' : 'réveille'} la tenue.`;
      } else if (avant && lien && gain > 0.015 && note(next) >= base && !aussiBien(avant, lien)) {
        phrase = `${cap(mine(apres))} ${TYPES[apres.type].many ? 'iraient' : 'irait'} encore mieux avec ${mine(lien.g)}.`;
      } else if (avant && lien && !petit && duoPrecis(teinteOf(apres), teinteOf(lien.g)) && teinteOf(apres) !== teinteOf(avant) && note(next) >= base - 0.2) {
        // Rien à corriger : une autre idée, aussi bonne, pour ne pas mettre toujours la même chose.
        v -= 0.5; phrase = `Pour changer : ${mine(apres)} avec ${mine(lien.g)}. ${lien.duo.phrase}`;
      } else continue;
      if (!best || v > best.v) best = { slot, avant, apres, phrase, duo: lien?.duo ?? null, v };
    }
  }
  if (!best) return null;
  const { v: _v, ...out } = best;
  return out;
}
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export interface Copain { g: Garment; duo: Duo; precis: boolean }
/** Les vêtements qui vont avec celui-ci, par couleur : d'abord les valeurs sûres, une place à la fois. */
export function copains(g: Garment, garments: Garment[]): Copain[] {
  const here = slotOf(g), t = teinteOf(g);
  const exclus: Partial<Record<Slot, Slot[]>> = { robe: ['haut', 'bas'], haut: ['robe'], bas: ['robe'] };
  return garments.filter((x) => x.id !== g.id && slotOf(x) !== here && !exclus[here]?.includes(slotOf(x)) && !(fort(g) && fort(x)))
    .flatMap((x) => { const duo = duoOf(g, x); return duo && duo.niveau !== 'delicat' ? [{ g: x, duo, precis: duoPrecis(t, teinteOf(x)) }] : []; })
    .sort((a, b) => NOTE[b.duo.niveau] - NOTE[a.duo.niveau] || Number(b.precis) - Number(a.precis) || b.duo.src.length - a.duo.src.length || POIDS[slotOf(b.g)] - POIDS[slotOf(a.g)] || Math.abs(a.g.dress - g.dress) - Math.abs(b.g.dress - g.dress));
}
