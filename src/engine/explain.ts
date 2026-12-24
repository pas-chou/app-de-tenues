import { PATTERNS, TYPES } from '../data/catalog';
import { STYLES } from '../data/styles';
import type { Garment } from '../types';
import { colorInfo } from './color';
import type { Request } from './propose';
import { isHidden, itemFit, readColors, type Context, type Outfit } from './score';
import { need, warmthGap, warmthOf, coldest } from './weatherfit';

/** « bleu marine », « blanche », « noires » */
export function colorWord(g: Garment): string {
  const c = colorInfo(g.color), t = TYPES[g.type];
  const w = t.gender === 'f' ? c.f : c.name;
  const fixed = w.includes(' ') || ['camel', 'marron', 'kaki', 'turquoise', 'moutarde', 'orange', 'bordeaux', 'lilas'].includes(w);
  return t.many && !fixed && !w.endsWith('s') ? `${w}s` : w;
}
export function describe(g: Garment): string {
  if (g.name) return g.name;
  const p = PATTERNS[g.pattern].phrase;
  return `${TYPES[g.type].label} ${colorWord(g)}${p ? ` ${p}` : ''}`;
}
const the = (g: Garment) => `${TYPES[g.type].the} ${colorWord(g)}`;
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
export function listText(a: string[]): string {
  return a.length < 2 ? (a[0] ?? '') : `${a.slice(0, -1).join(', ')} et ${a[a.length - 1]}`;
}

export function explain(o: Outfit, x: Context): string[] {
  const out: string[] = [];
  const s1 = x.sheet;
  const name = s1.label.toLowerCase();
  const visible = o.list.filter((g) => !isHidden(g, o.list));
  const ranked = visible.map((g) => ({ g, f: itemFit(g, s1), t: s1.types[g.type] ?? 0.3 })).sort((a, b) => b.f - a.f || (a.g.id < b.g.id ? -1 : 1));
  const stars = ranked.filter((e) => e.f >= 0.78 && !isHidden(e.g, o.list) && e.t >= 0.8).slice(0, 2).map((e) => the(e.g));
  if (stars.length) out.push(`${cap(listText(stars))} ${stars.length > 1 || TYPES[ranked[0]!.g.type].many ? 'donnent' : 'donne'} le côté ${name}.`);
  else out.push(`Rien ici n’est typiquement ${name} : c’est ce qui s’en rapproche le plus.`);

  const c = readColors(o.list);
  const neutrals = [...new Set(visible.filter((g) => g !== c.strong).map((g) => colorInfo(g.color).name))];
  if (c.kind === 'neutres') out.push(`${cap(listText(neutrals.slice(0, 3)))} : des couleurs calmes, qui vont toujours ensemble.`);
  if (c.kind === 'tonsurton') out.push(`Tout reste dans les mêmes tons, ce qui allonge la silhouette.`);
  if (c.kind === 'forte') out.push(`Une seule couleur ressort : ${the(c.strong!)}.`);
  if (c.kind === 'proches') out.push(c.pair && colorInfo(c.pair[0].color).name === colorInfo(c.pair[1].color).name
    ? `Le ${colorInfo(c.pair[0].color).name} revient deux fois, ce qui relie la tenue.`
    : `${cap(listText(c.pair!.map((g) => colorInfo(g.color).name)))} sont des couleurs voisines : elles se répondent.`);
  if (c.kind === 'opposees') out.push(`${cap(listText(c.pair!.map((g) => colorInfo(g.color).name)))} s’opposent : le contraste est voulu.`);
  if (c.kind === 'melange') out.push(`Le mélange ${listText(c.pair!.map((g) => colorInfo(g.color).name))} est moins évident : c’est le risque de cette tenue.`);

  const gap = warmthGap(o.list, x.weather);
  const weak = ranked[ranked.length - 1]!;
  if (gap > 1.2) out.push('Un peu léger pour ce matin : prévois une couche en plus.');
  else if (gap < -1.2) out.push('Tu risques d’avoir un peu chaud l’après-midi.');
  else if (weak.f < 0.6) out.push(`${cap(the(weak.g))} ${TYPES[weak.g.type].many ? 'sont' : 'est'} un peu moins dans le ton.`);
  else if (warmthOf(o.list) >= need(coldest(x.weather)) && coldest(x.weather) < 10) out.push('Assez chaud pour ce matin.');
  else if (o.top !== o.bottom && o.top.fit === 'ample' && o.bottom.fit !== 'ample') out.push('Le volume est en haut, le bas reste simple : c’est équilibré.');
  else if (o.top !== o.bottom && o.bottom.fit === 'ample' && o.top.fit !== 'ample') out.push('Le bas large demande un haut net, et c’est le cas.');
  else if (o.top !== o.bottom && Math.abs(colorInfo(o.top.color).lch.l - colorInfo(o.bottom.color).lch.l) >= 22) out.push(colorInfo(o.top.color).lch.l > colorInfo(o.bottom.color).lch.l ? 'Haut clair, bas foncé : simple et net.' : 'Haut foncé, bas clair : le regard va vers le bas.');
  return out;
}

/** Ce qui rend une tenue osée, quand ce n'est pas une couleur vive. */
export function boldText(o: Outfit): string | null {
  if (o.top === o.bottom || readColors(o.list).strong) return null;
  const a = colorInfo(o.top.color).lch.l, b = colorInfo(o.bottom.color).lch.l;
  if (Math.abs(a - b) >= 40) return `L’audace vient du contraste : ${the(o.top)} contre ${the(o.bottom)}.`;
  if (o.list.some((g) => TYPES[g.type].slot === 'veste' && g.fit === 'ample') || o.top.fit !== o.bottom.fit) return 'L’audace vient des volumes, pas des couleurs.';
  return null;
}

/** « Il te manque surtout un pantalon et des chaussures habillées. » */
export function missingText(r: Request, allowed: Garment[]): string | null {
  const sheet = STYLES[r.style];
  const never: string[] = [], away: string[] = [];
  for (const k of sheet.cles) {
    const match = (g: Garment) => k.types.includes(g.type) && (!k.fonce || colorInfo(g.color).lch.l < 38);
    if (allowed.some(match)) continue;
    const owned = r.garments.filter(match);
    if (!owned.length) { never.push(k.nom); continue; }
    const g = owned.find((q) => q.house === r.house) ?? owned[0]!;
    if (g.house !== r.house) away.push(`${describe(g)} : dans ${r.settings.houseNames[g.house]}`);
    else if (g.dirty) away.push(`${describe(g)} : au sale`);
  }
  if (!never.length && !away.length) return null;
  const a = never.length ? `Pour un vrai look ${sheet.label.toLowerCase()}, il te manque surtout ${listText(never)}.` : '';
  const b = away.length ? `${never.length ? 'Pas disponible' : `Pour ce style, pas disponible`} aujourd’hui : ${away.join(' ; ')}.` : '';
  return [a, b].filter(Boolean).join(' ');
}
