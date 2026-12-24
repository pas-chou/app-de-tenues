/**
 * LES TENDANCES DU MOMENT. Une fiche par tendance, rien d'autre à toucher : voir notes/TENDANCES.md.
 *
 * Une fiche s'applique quand toutes ses conditions sont vraies avec des informations CONNUES.
 * Après `fin` : moitié de l'effet pendant 3 mois, puis plus rien.
 * Dans `phrase`, {0}, {1}… sont remplacés par les pièces trouvées (« ton pull écru »), dans l'ordre de `pieces`.
 * Les dates de fin sont une estimation, pas une donnée des sources.
 */
import type { ColorFamily, Detail, Fit, Material, Pattern, StyleId, TypeId } from '../types';

export interface Source { nom: string; date: string; url: string }
export interface Piece {
  types?: TypeId[];
  /** Grandes familles de couleur. */
  familles?: ColorFamily[];
  /** Noms précis du nuancier : « turquoise », « gris foncé »… */
  couleurs?: string[];
  motifs?: Pattern[];
  matieres?: Material[];
  details?: Detail[];
  coupes?: Fit[];
}
export interface Tendance {
  id: string;
  nom: string;
  /** Ce que c'est, en une ou deux phrases simples. */
  explication: string;
  phrase: string;
  styles: StyleId[];
  /** Réservée à la tenue osée ? Dans tous les cas, la sûre n'utilise jamais de tendance. */
  osee?: boolean;
  /** Part de l'effet, de 0 à 1. Absent : 1. Une tendance sage compte moins, car seule la tenue osée peut l'utiliser. */
  force?: number;
  /** Absent : toute l'année. 'froid' : d'octobre à mars. 'chaud' : d'avril à septembre. */
  saison?: 'froid' | 'chaud';
  /** Des vêtements tous différents, un par ligne. */
  pieces: Piece[];
  /** Combien de lignes suffisent. Absent : toutes. */
  minimum?: number;
  /** Les pièces trouvées doivent avoir des couleurs différentes, ou au contraire la même famille de couleur. */
  accord?: 'differentes' | 'memes';
  /** Ce que doit être tout le reste de la tenue. */
  reste?: 'neutre' | 'uni';
  /** Toutes les pièces visibles doivent avoir une de ces couleurs. */
  seulement?: string[];
  /** Nombre de matières connues et différentes. */
  matieres?: number;
  /** Niveau d'habillé à ne pas dépasser, pour toutes les pièces. */
  habilleMax?: number;
  /** Pas quand il pleut. */
  sec?: boolean;
  sources: Source[];
  /** AAAA-MM-JJ, dernier jour de plein effet. */
  fin: string;
}

const S = {
  rando: { nom: 'Pinterest Predicts 2027', date: 'décembre 2026', url: 'https://business.pinterest.com/pinterest-predicts/2027/preppy-trekker/' },
  fu: { nom: 'FashionUnited', date: '8 décembre 2026', url: 'https://fashionunited.com/news/fashion/pinterest-predicts-2027-from-extradressed-to-plaidstruck-what-fashion-retailers-should-plan-for/2026120876192' },
  lejma: { nom: 'Lejma', date: '7 octobre 2026', url: 'https://www.lejma.fr/2026/10/07/automne-hiver-2026-2027-les-tendances-mode-a-suivre-entre-grand-retour-du-cuir-couleurs-franches/' },
  violet: { nom: 'Pinterest Predicts 2027', date: 'décembre 2026', url: 'https://business.pinterest.com/pinterest-predicts/2027/royalberry/' },
  www: { nom: 'Who What Wear', date: '18 septembre 2026', url: 'https://www.whowhatwear.com/fashion/trends/gen-z-fall-2026-trends' },
  zip: { nom: 'Wikipédia, mouvement « quarter-zip »', date: 'novembre 2025', url: 'https://en.wikipedia.org/wiki/Quarter-zip_movement' },
  lyst: { nom: 'Index Lyst, par FashionUnited', date: '28 octobre 2026', url: 'https://fashionunited.com/news/fashion/prada-is-back-on-top-dethroning-chanel-in-lysts-q3-2026-index/2026102875415' },
  essembl: { nom: 'Essembl', date: '19 décembre 2026', url: 'https://essembl.com/guides/mens-winter-fashion-trends' },
  hm: { nom: 'H&M, page tendances', date: '2026, sans date précise', url: 'https://www2.hm.com/en_us/editorial/inspiration/men-autumn-trends.html' },
} satisfies Record<string, Source>;

export const TENDANCES: Tendance[] = [
  {
    id: 'rando', nom: 'Preppy de randonnée', styles: ['preppy', 'vintage', 'decontracte'], fin: '2027-12-31', sources: [S.rando],
    explication: 'Le campus part en montagne : on mélange une pièce sage et une pièce de marche. Deux suffisent.',
    phrase: 'Avec {0} et {1}, la tenue mélange le campus et la montagne.',
    pieces: [{ types: ['polo'], details: ['rugby'] }, { types: ['tshirt', 'polo', 'sweat', 'pull'], motifs: ['rayelarge'] }, { types: ['pull'], motifs: ['jacquard'] }, { types: ['bottines', 'baskets'], details: ['marche'] }, { types: ['veste'], matieres: ['technique'] }], minimum: 2,
  },
  {
    id: 'carreaux', nom: 'Une pièce à carreaux', styles: ['preppy', 'vintage', 'chic', 'streetwear'], fin: '2027-12-31', sources: [S.fu, S.lejma],
    explication: 'Les carreaux reviennent partout. Une seule pièce suffit, le reste est uni ou presque.',
    phrase: '{0} porte le motif, et le reste est assez calme pour le laisser parler.',
    pieces: [{ types: ['chemise', 'echarpe', 'veste', 'blazer', 'pantalon'], motifs: ['carreaux'] }], reste: 'uni',
  },
  {
    id: 'rouge-violet', nom: 'Rouge et violet ensemble', styles: ['streetwear', 'vintage'], osee: true, fin: '2027-12-31', sources: [S.violet],
    explication: 'Deux couleurs fortes qu’on n’ose pas marier d’habitude. Tout le reste est neutre.',
    phrase: '{0} avec {1} : le mélange surprend, et le reste neutre le calme.',
    pieces: [{ familles: ['rouge'] }, { familles: ['violet'] }], reste: 'neutre',
  },
  {
    id: 'franches', nom: 'Deux couleurs franches', styles: ['streetwear', 'sportif'], osee: true, fin: '2027-06-30', sources: [S.www],
    explication: 'Deux couleurs vives dans la même tenue, sur une base neutre.',
    phrase: '{0} avec {1} : deux couleurs vives, posées sur du neutre.',
    pieces: [{ couleurs: ['rouge', 'violet', 'turquoise', 'bleu'] }, { couleurs: ['rouge', 'violet', 'turquoise', 'bleu'] }], accord: 'differentes', reste: 'neutre',
  },
  {
    id: 'col-zippe', force: 0.5, nom: 'Pull à col zippé', styles: ['minimaliste', 'preppy', 'chic', 'decontracte'], saison: 'froid', fin: '2027-06-30', sources: [S.www, S.zip],
    explication: 'Un pull à demi-zip de couleur calme, sur un t-shirt, avec un jean ou un pantalon.',
    phrase: '{0} sur un t-shirt : plus net qu’un sweat, plus simple qu’une chemise.',
    pieces: [{ types: ['pull'], details: ['demizip'], familles: ['noir', 'gris', 'blanc', 'beige', 'marron', 'marine', 'kaki'] }, { types: ['tshirt'] }, { types: ['jean', 'pantalon'] }],
  },
  {
    id: 'toile', force: 0.5, nom: 'Baskets en toile', styles: ['decontracte', 'streetwear', 'vintage'], fin: '2027-09-30', sources: [S.www, S.lyst],
    explication: 'Des baskets simples en toile, avec une tenue sans effort. Pas sous la pluie.',
    phrase: '{0} en toile gardent la tenue simple et légère.',
    pieces: [{ types: ['baskets'], details: ['toile'] }], habilleMax: 3, sec: true,
  },
  {
    id: 'marron-creme', force: 0.5, nom: 'Marron, crème et gris', styles: ['minimaliste', 'chic', 'vintage', 'preppy'], saison: 'froid', fin: '2027-03-31', sources: [S.essembl, S.hm],
    explication: 'Du marron ou du camel avec de l’écru, du beige, du gris foncé ou du bleu marine, et aucune autre couleur.',
    phrase: '{0} avec {1} : des tons chauds et calmes, sans aucune autre couleur.',
    pieces: [{ couleurs: ['marron', 'camel'], types: ['tshirt', 'polo', 'chemise', 'sweat', 'pull', 'veste', 'blazer', 'manteau', 'pantalon', 'jupe'] }, { couleurs: ['écru', 'beige', 'gris foncé'], types: ['tshirt', 'polo', 'chemise', 'sweat', 'pull', 'veste', 'blazer', 'manteau', 'pantalon', 'jupe'] }],
    seulement: ['marron', 'camel', 'écru', 'beige', 'gris foncé', 'bleu marine'],
  },
  {
    id: 'bordeaux', force: 0.5, nom: 'Bordeaux sous un manteau', styles: ['chic', 'preppy'], saison: 'froid', fin: '2027-03-31', sources: [S.essembl],
    explication: 'Une pièce bordeaux sous un manteau gris, marine ou camel.',
    phrase: '{0} se voit sous {1} : la couleur reste discrète.',
    pieces: [{ types: ['tshirt', 'polo', 'chemise', 'pull'], familles: ['bordeaux'] }, { types: ['manteau'], couleurs: ['gris', 'gris foncé', 'gris clair', 'bleu marine', 'camel'] }],
  },
  {
    id: 'noir', force: 0.5, nom: 'Noir de la tête aux pieds', styles: ['sombre', 'minimaliste', 'chic'], saison: 'froid', fin: '2027-03-31', sources: [S.lejma],
    explication: 'Du noir partout, avec au moins deux matières différentes pour ne pas faire un bloc.',
    phrase: 'Tout est noir, et les matières différentes évitent l’effet bloc.',
    pieces: [{ familles: ['noir'] }], seulement: ['noir'], matieres: 2,
  },
  {
    id: 'tailleur', force: 0.5, nom: 'Tailleur souple', styles: ['chic', 'minimaliste'], fin: '2027-06-30', sources: [S.hm],
    explication: 'Une veste souple et un pantalon large, avec un haut près du corps et des mocassins ou des baskets en cuir.',
    phrase: '{0} souple et {1} large : habillé, mais à l’aise.',
    pieces: [{ types: ['blazer'], details: ['souple'] }, { types: ['pantalon'], coupes: ['ample'] }, { types: ['tshirt', 'polo', 'chemise', 'pull'], coupes: ['pres'] }, { types: ['habillees', 'baskets'], details: ['mocassin', 'cuir'] }],
  },
  {
    id: 'sport-retro', nom: 'Sport rétro', styles: ['sportif', 'streetwear', 'vintage'], fin: '2027-06-30', sources: [S.lejma, S.hm],
    explication: 'Une veste de survêtement ou un coupe-vent, avec un jogging qui n’est pas serré.',
    phrase: '{0} et {1} rappellent les survêtements d’avant.',
    pieces: [{ types: ['veste'], details: ['survetement', 'coupevent'] }, { types: ['jogging'], coupes: ['normale', 'ample'] }],
  },
  {
    // La source parle d'un jean ample. L'app ne le demande pas : les sources se contredisent sur la largeur des jeans.
    id: 'cuir', nom: 'Cuir et capuche', styles: ['streetwear', 'vintage', 'sombre'], saison: 'froid', fin: '2027-03-31', sources: [S.lejma, S.hm],
    explication: 'Une veste en cuir ou similicuir, noire ou marron, sur un sweat à capuche, avec un jean. La largeur du jean ne compte pas.',
    phrase: 'La capuche adoucit {0} : le cuir paraît moins strict.',
    pieces: [{ types: ['veste'], matieres: ['cuir'], familles: ['noir', 'marron'] }, { types: ['sweat'], details: ['capuche'] }, { types: ['jean'] }],
  },
  {
    id: 'motifs', nom: 'Deux motifs ensemble', styles: ['vintage', 'streetwear'], osee: true, fin: '2027-12-31', sources: [S.fu],
    explication: 'Un grand motif et un petit, dans la même famille de couleur. C’est la seule exception à « un seul motif fort ».',
    phrase: '{0} avec {1} : deux motifs qui vont ensemble grâce à leur couleur commune.',
    pieces: [{ motifs: ['rayelarge', 'carreaux', 'imprime', 'jacquard', 'camouflage'] }, { motifs: ['raye', 'pois', 'fleuri'] }], accord: 'memes', reste: 'uni',
  },
];
