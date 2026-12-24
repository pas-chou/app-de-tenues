/**
 * LES FICHES DE STYLE. C'est le seul fichier à modifier pour changer les goûts de l'app.
 *
 * types    : de 0 (jamais dans ce style) à 1 (typique). Un type absent vaut 0,3.
 * aime / evite : familles de couleurs.
 * motifs   : motifs bienvenus. L'uni est toujours accepté.
 * coupe    : note de chaque coupe, de 0 à 1.
 * habille  : niveau d'habillé conseillé, de 1 (sport) à 5 (très habillé).
 * cles     : pièces clés. S'il en manque, l'app le dit.
 * vif      : place des couleurs vives, de 0 (aucune) à 1 (bienvenues).
 */
import type { ColorFamily, Fit, Pattern, StyleId, TypeId } from '../types';

export interface StyleSheet {
  label: string;
  phrase: string;
  types: Partial<Record<TypeId, number>>;
  aime: ColorFamily[];
  evite: ColorFamily[];
  motifs: Pattern[];
  coupe: Record<Fit, number>;
  habille: [number, number];
  /** fonce : la pièce doit aussi être de couleur sombre. */
  cles: { nom: string; types: TypeId[]; fonce?: boolean }[];
  vif: number;
}

export const STYLES: Record<StyleId, StyleSheet> = {
  decontracte: {
    label: 'Décontracté',
    phrase: 'Simple et à l’aise, sans avoir l’air d’avoir cherché.',
    types: { tshirt: 1, polo: 0.7, chemise: 0.65, sweat: 0.9, pull: 0.8, veste: 0.9, manteau: 0.55, blazer: 0.25, jean: 1, pantalon: 0.6, jogging: 0.45, short: 0.85, jupe: 0.7, robe: 0.7, baskets: 1, bottines: 0.65, sandales: 0.7, habillees: 0.15, casquette: 0.6, bonnet: 0.75, echarpe: 0.6, maillot: 0.35 },
    aime: ['blanc', 'gris', 'bleu', 'marine', 'beige', 'kaki', 'vert'], evite: [],
    motifs: ['raye', 'rayelarge', 'jacquard', 'logo', 'carreaux'], coupe: { ample: 0.8, normale: 1, pres: 0.6 }, habille: [1, 3],
    cles: [{ nom: 'un jean', types: ['jean', 'short', 'jupe'] }, { nom: 'des baskets', types: ['baskets', 'sandales'] }],
    vif: 0.6,
  },
  streetwear: {
    label: 'Streetwear',
    phrase: 'Des volumes larges, des baskets et une pièce qui se remarque.',
    types: { tshirt: 0.95, maillot: 0.85, polo: 0.35, chemise: 0.3, sweat: 1, pull: 0.45, veste: 0.95, blazer: 0.05, manteau: 0.35, jean: 0.95, jogging: 0.85, pantalon: 0.35, short: 0.8, jupe: 0.45, robe: 0.25, baskets: 1, bottines: 0.5, habillees: 0, sandales: 0.3, casquette: 1, bonnet: 0.95, echarpe: 0.25 },
    aime: ['noir', 'gris', 'blanc', 'kaki', 'rouge', 'orange', 'violet', 'vert'], evite: ['beige'],
    motifs: ['imprime', 'logo', 'camouflage'], coupe: { ample: 1, normale: 0.6, pres: 0.2 }, habille: [1, 2],
    cles: [{ nom: 'un sweat', types: ['sweat', 'maillot'] }, { nom: 'des baskets', types: ['baskets'] }, { nom: 'un jean ou un jogging', types: ['jean', 'jogging', 'short'] }],
    vif: 0.9,
  },
  chic: {
    label: 'Chic',
    phrase: 'Des lignes nettes, des matières habillées et peu de couleurs.',
    types: { chemise: 1, polo: 0.4, tshirt: 0.3, maillot: 0, sweat: 0.05, pull: 0.8, blazer: 1, veste: 0.3, manteau: 1, pantalon: 1, jean: 0.3, jogging: 0, short: 0.05, jupe: 0.85, robe: 1, habillees: 1, bottines: 0.75, baskets: 0.15, sandales: 0.2, casquette: 0, bonnet: 0.15, echarpe: 0.85 },
    aime: ['noir', 'blanc', 'marine', 'gris', 'beige', 'bordeaux'], evite: ['orange', 'jaune', 'violet'],
    motifs: ['raye'], coupe: { ample: 0.4, normale: 0.95, pres: 1 }, habille: [4, 5],
    cles: [{ nom: 'un pantalon', types: ['pantalon', 'jupe', 'robe'] }, { nom: 'des chaussures habillées', types: ['habillees', 'bottines'] }, { nom: 'une chemise', types: ['chemise', 'robe'] }],
    vif: 0.2,
  },
  minimaliste: {
    label: 'Minimaliste',
    phrase: 'Peu de pièces, des couleurs calmes et aucun motif.',
    types: { tshirt: 0.95, chemise: 0.85, polo: 0.6, maillot: 0, sweat: 0.45, pull: 1, blazer: 0.75, veste: 0.55, manteau: 0.95, pantalon: 1, jean: 0.6, jogging: 0.1, short: 0.4, jupe: 0.8, robe: 0.85, baskets: 0.8, habillees: 0.8, bottines: 0.8, sandales: 0.45, casquette: 0.1, bonnet: 0.4, echarpe: 0.6 },
    aime: ['noir', 'blanc', 'gris', 'beige', 'marine'], evite: ['rouge', 'orange', 'jaune', 'violet', 'rose'],
    motifs: [], coupe: { ample: 0.75, normale: 1, pres: 0.7 }, habille: [2, 4],
    cles: [{ nom: 'un haut uni', types: ['tshirt', 'pull', 'chemise', 'robe'] }, { nom: 'un pantalon', types: ['pantalon', 'jean', 'jupe', 'robe'] }],
    vif: 0.05,
  },
  preppy: {
    label: 'Preppy',
    phrase: 'L’esprit campus : chemise, maille et couleurs franches.',
    types: { chemise: 1, polo: 1, tshirt: 0.3, maillot: 0.05, pull: 1, sweat: 0.4, blazer: 0.95, veste: 0.45, manteau: 0.75, pantalon: 1, jean: 0.4, jogging: 0, short: 0.6, jupe: 0.9, robe: 0.6, habillees: 1, baskets: 0.5, bottines: 0.5, sandales: 0.15, casquette: 0.35, bonnet: 0.2, echarpe: 0.85 },
    aime: ['marine', 'blanc', 'vert', 'bordeaux', 'beige', 'bleu', 'jaune', 'rose'], evite: ['noir', 'violet'],
    motifs: ['raye', 'rayelarge', 'jacquard', 'carreaux'], coupe: { ample: 0.4, normale: 1, pres: 0.8 }, habille: [3, 5],
    cles: [{ nom: 'une chemise ou un polo', types: ['chemise', 'polo'] }, { nom: 'un pantalon', types: ['pantalon', 'jupe'] }, { nom: 'des chaussures habillées', types: ['habillees'] }],
    vif: 0.55,
  },
  vintage: {
    label: 'Vintage',
    phrase: 'Des tons chauds, du denim et un air de fripes bien choisies.',
    types: { chemise: 0.95, tshirt: 0.6, polo: 0.7, maillot: 0.45, pull: 0.95, sweat: 0.45, veste: 1, blazer: 0.65, manteau: 0.8, jean: 1, pantalon: 0.8, jogging: 0.1, short: 0.4, jupe: 0.9, robe: 0.85, bottines: 1, habillees: 0.75, baskets: 0.55, sandales: 0.45, casquette: 0.35, bonnet: 0.45, echarpe: 0.75 },
    aime: ['marron', 'beige', 'jaune', 'bordeaux', 'kaki', 'orange', 'vert', 'bleu'], evite: ['noir', 'violet'],
    motifs: ['carreaux', 'raye', 'rayelarge', 'jacquard', 'fleuri', 'pois'], coupe: { ample: 0.9, normale: 0.9, pres: 0.5 }, habille: [2, 4],
    cles: [{ nom: 'un jean', types: ['jean', 'jupe', 'robe'] }, { nom: 'une veste ou un pull', types: ['veste', 'pull', 'blazer'] }, { nom: 'des bottines', types: ['bottines', 'habillees'] }],
    vif: 0.5,
  },
  sportif: {
    label: 'Sportif',
    phrase: 'Prêt à bouger : léger, souple, avec de vraies baskets.',
    types: { maillot: 1, tshirt: 0.9, polo: 0.45, chemise: 0, sweat: 1, pull: 0.1, veste: 0.7, blazer: 0, manteau: 0.15, jogging: 1, short: 1, jean: 0.2, pantalon: 0.05, jupe: 0.15, robe: 0.05, baskets: 1, bottines: 0.05, habillees: 0, sandales: 0.1, casquette: 0.9, bonnet: 0.75, echarpe: 0.1 },
    aime: ['noir', 'gris', 'blanc', 'bleu', 'rouge', 'marine', 'vert', 'orange'], evite: ['marron', 'beige'],
    motifs: ['logo', 'raye', 'rayelarge'], coupe: { ample: 0.8, normale: 1, pres: 0.8 }, habille: [1, 1],
    cles: [{ nom: 'un jogging ou un short', types: ['jogging', 'short'] }, { nom: 'des baskets', types: ['baskets'] }, { nom: 'un t-shirt ou un maillot', types: ['tshirt', 'maillot'] }],
    vif: 0.8,
  },
  sombre: {
    label: 'Tout sombre',
    phrase: 'Du noir, du gris et du marine, de la tête aux pieds.',
    types: { tshirt: 0.9, chemise: 0.8, polo: 0.6, maillot: 0.2, sweat: 0.8, pull: 1, veste: 1, blazer: 0.8, manteau: 1, jean: 0.95, pantalon: 0.95, jogging: 0.4, short: 0.4, jupe: 0.8, robe: 0.85, bottines: 1, habillees: 0.8, baskets: 0.75, sandales: 0.3, casquette: 0.5, bonnet: 0.8, echarpe: 0.8 },
    aime: ['noir', 'gris', 'marine'], evite: ['blanc', 'beige', 'jaune', 'orange', 'rose', 'rouge', 'vert', 'bleu', 'kaki', 'violet', 'marron'],
    motifs: [], coupe: { ample: 0.9, normale: 1, pres: 0.9 }, habille: [1, 5],
    cles: [{ nom: 'un haut sombre', types: ['tshirt', 'chemise', 'pull', 'sweat', 'polo', 'robe'], fonce: true }, { nom: 'un bas sombre', types: ['jean', 'pantalon', 'jupe', 'jogging', 'robe'], fonce: true }, { nom: 'des chaussures sombres', types: ['bottines', 'baskets', 'habillees'], fonce: true }],
    vif: 0,
  },
};

export const STYLE_IDS = Object.keys(STYLES) as StyleId[];
