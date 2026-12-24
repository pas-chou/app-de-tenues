/**
 * LES ASTUCES QUI DURENT. Une fiche par astuce : condition, bonus, styles, phrase, source, date.
 *
 * `voir` renvoie null si l'astuce ne s'applique pas, sinon la phrase, écrite avec les vraies pièces de la tenue.
 * `bonus` : part de la note, 0,05 = 5 %. Le total des astuces est limité à 15 % dans engine/regles.ts.
 * « La troisième pièce » a été essayée puis retirée : le moteur compte déjà les couches, et elle en faisait enlever (notes/COMPARAISON.md).
 * Les seuils et les bonus sont des réglages de départ, pas des chiffres venus des sources.
 */
import { MATERIALS, materialOf, PATTERNS, TYPES } from './catalog';
import { STYLE_IDS } from './styles';
import type { Source } from './tendances';
import { colorInfo, isNeutral } from '../engine/color';
import { listText, mine } from '../engine/words';
import type { Garment, Material, Slot, StyleId } from '../types';
import type { Kind } from '../engine/propose';

/** Une tenue prête à lire : `vues` sont les pièces visibles. */
export interface Vue { list: Garment[]; vues: Garment[]; top: Garment; bottom: Garment; /** Place de ce type dans le style du jour, de 0 à 1. */ place(g: Garment): number; /** Accord de la pièce avec le style, couleur et coupe comprises. */ accord(g: Garment): number; get(s: Slot): Garment | undefined }
export interface Astuce {
  id: string;
  nom: string;
  explication: string;
  styles: StyleId[];
  /** Quelles tenues peuvent l'utiliser. */
  tenues: Kind[];
  bonus: number;
  voir(v: Vue): string | null;
  sources: Source[];
}
const sauf = (...no: StyleId[]) => STYLE_IDS.filter((s) => !no.includes(s));
const slot = (g: Garment) => TYPES[g.type].slot;
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
/** « du noir », « de l’écru » */
const du = (name: string) => (/^[éo]/.test(name) ? `de l’${name}` : `du ${name}`);
const vif = (g: Garment) => !isNeutral(g) && colorInfo(g.color).lch.c > 40;
export const pointsOf = (g: Garment): number => (PATTERNS[g.pattern].strength >= 0.6 || vif(g) || g.material === 'velours' ? 2 : 1);

export const ASTUCES: Astuce[] = [
  {
    id: 'sandwich', nom: 'Le sandwich', styles: sauf('sombre'), tenues: ['sure', 'travaillee', 'osee'], bonus: 0.05,
    explication: 'Les chaussures reprennent la couleur du haut ou de la veste, et le bas est d’une autre couleur. Les deux bouts se répondent.',
    voir({ vues, top, bottom, get, place }) {
      const shoes = get('chaussures');
      // Pas de bottines en streetwear juste pour la couleur : les chaussures doivent d'abord aller avec le style.
      if (!shoes || top === bottom || place(shoes) < 0.6) return null;
      const name = colorInfo(shoes.color).name, low = colorInfo(bottom.color);
      const same = [get('veste'), top].find((g) => g && vues.includes(g) && colorInfo(g.color).name === name);
      // Le bas doit vraiment trancher : entre du noir et du bleu marine, personne ne voit le sandwich.
      if (!same || low.name === name || Math.abs(low.lch.l - colorInfo(shoes.color).lch.l) < 14) return null;
      return `${cap(mine(shoes))} reprennent la couleur de ${mine(same)} : la tenue se tient.`;
    },
    sources: [{ nom: 'Marie Claire UK', date: '10 août 2023', url: 'https://marieclaire.co.uk/fashion/shopping/outfit-sandwiching-styling-hack' }],
  },
  {
    id: 'contre-emploi', nom: 'La chaussure à contre-emploi', styles: sauf('chic'), tenues: ['travaillee', 'osee'], bonus: 0.04,
    explication: 'Des chaussures un peu plus simples, ou un peu plus habillées, que le reste : la tenue paraît moins sage. Jamais plus de deux crans d’écart.',
    voir({ list, bottom, get, place }) {
      const shoes = get('chaussures');
      if (!shoes || place(shoes) < 0.55 || !['baskets', 'habillees'].includes(shoes.type)) return null;
      const rest = list.filter((g) => ['haut', 'maille', 'veste', 'bas', 'robe'].includes(slot(g)));
      const gap = shoes.dress - rest.reduce((s, g) => s + g.dress, 0) / rest.length;
      if (Math.abs(gap) < 1.5 || Math.abs(gap) > 2.5) return null;
      // La phrase doit rester vraie : un pantalon soigné sous les baskets, rien d'habillé au-dessus des mocassins.
      if (gap < 0 ? bottom.dress < 3 || rest.some((g) => g.dress < 2) || rest.filter((g) => g.dress >= 3).length < 2 : rest.some((g) => g.dress > 3)) return null;
      return gap < 0 ? `${cap(mine(shoes))} détendent des vêtements plus habillés.` : `${cap(mine(shoes))} relèvent des vêtements tout simples.`;
    },
    sources: [{ nom: 'Who What Wear, idée d’Allison Bornstein', date: '2023', url: 'https://www.whowhatwear.com/wrong-shoe-theory' }],
  },
  {
    id: 'rouge', nom: 'La touche de rouge', styles: sauf('sombre'), tenues: ['sure', 'travaillee', 'osee'], bonus: 0.06,
    explication: 'Une seule petite pièce rouge vif dans une tenue neutre. Une deuxième pièce rouge casse l’effet.',
    voir({ vues }) {
      const loud = vues.filter((g) => !isNeutral(g));
      const g = loud[0];
      if (loud.length !== 1 || !g || !['chapeau', 'echarpe', 'chaussures'].includes(slot(g)) || colorInfo(g.color).name !== 'rouge' || !vif(g)) return null;
      return `${cap(mine(g))} : une seule touche vive, sur des couleurs calmes.`;
    },
    sources: [{ nom: 'Who What Wear, idée de Taylor Migliazzo Simon', date: '30 août 2024', url: 'https://www.whowhatwear.com/fashion/trends/unexpected-red-theory-fashion' }],
  },
  {
    id: 'volumes', nom: 'Large avec près du corps', styles: STYLE_IDS, tenues: ['sure', 'travaillee', 'osee'], bonus: 0.04,
    explication: 'Une pièce ample et une pièce ajustée : chacune met l’autre en valeur.',
    voir({ top, bottom, accord }) {
      if (top === bottom || accord(top) < 0.6 || accord(bottom) < 0.6) return null;
      const big = [top, bottom].find((g) => g.fit === 'ample'), slim = [top, bottom].find((g) => g.fit === 'pres');
      return big && slim ? `${cap(mine(big))} : du volume ${big === top ? 'en haut' : 'en bas'}, et ${mine(slim)} près du corps pour l’équilibrer.` : null;
    },
    sources: [{ nom: 'AOL, d’après Amy Smilovic', date: 'sans date', url: 'https://www.aol.com/big-slim-skin-principle-key-143639924.html' }],
  },
  {
    id: 'ton-sur-ton', nom: 'Ton sur ton, matières différentes', styles: ['minimaliste', 'chic', 'sombre'], tenues: ['travaillee', 'osee'], bonus: 0.05,
    explication: 'Une seule famille de couleur, avec au moins deux matières différentes pour garder du relief.',
    voir({ vues }) {
      const fam = new Set(vues.map((g) => colorInfo(g.color).family));
      const mat = [...new Set(vues.map(materialOf).filter((m): m is Material => !!m))];
      if (fam.size !== 1 || vues.length < 3 || mat.length < 2) return null;
      const names = [...new Set(vues.map((g) => colorInfo(g.color).name))];
      return `${cap(listText(names.map(du)))} partout, en ${listText(mat.slice(0, 3).map((m) => MATERIALS[m].phrase))} : ce sont les matières qui font la différence.`;
    },
    sources: [{ nom: 'Lejma', date: '7 octobre 2026', url: 'https://www.lejma.fr/2026/10/07/automne-hiver-2026-2027-les-tendances-mode-a-suivre-entre-grand-retour-du-cuir-couleurs-franches/' }],
  },
];

/** « Pas trop de choses » : la seule astuce qui enlève des points. Elle ne donne jamais de phrase. */
export const TROP = {
  id: 'trop', nom: 'Pas trop de choses', styles: STYLE_IDS,
  explication: 'Chaque pièce compte un point, deux si elle se remarque (motif, couleur vive, velours). Au-dessus de 8, la tenue descend dans les propositions. Une tenue simple n’est jamais pénalisée.',
  max: 8, malus: 0.05,
  sources: [{ nom: 'Blavity', date: '2 juin 2025', url: 'https://blavity.com/women/7-point-outfit-rule' }] as Source[],
};
