import type { Fit, Pattern, Slot, TypeId } from '../types';

export interface TypeInfo {
  label: string;
  plural: string;
  /** Article + nom, pour les phrases : « un jean ». */
  one: string;
  /** « le jean » */
  the: string;
  gender: 'm' | 'f';
  many: boolean;
  slot: Slot;
  /** Taille réelle en cm : hauteur, ou largeur pour les petites pièces. */
  size: { h: number } | { w: number };
  washAfter: number | null;
  warmth: number;
  dress: number;
  /** Limites de ressenti : la pièce n'est pas proposée en dehors. */
  minTemp?: number;
  maxTemp?: number;
  noRain?: boolean;
}

export const TYPES: Record<TypeId, TypeInfo> = {
  tshirt:    { label: 'T-shirt', plural: 'T-shirts', one: 'un t-shirt', the: 'le t-shirt', gender: 'm', many: false, slot: 'haut', size: { h: 70 }, washAfter: 1, warmth: 1, dress: 2 },
  polo:      { label: 'Polo', plural: 'Polos', one: 'un polo', the: 'le polo', gender: 'm', many: false, slot: 'haut', size: { h: 70 }, washAfter: 1, warmth: 1, dress: 3 },
  chemise:   { label: 'Chemise', plural: 'Chemises', one: 'une chemise', the: 'la chemise', gender: 'f', many: false, slot: 'haut', size: { h: 76 }, washAfter: 1, warmth: 2, dress: 4 },
  maillot:   { label: 'Maillot', plural: 'Maillots', one: 'un maillot', the: 'le maillot', gender: 'm', many: false, slot: 'haut', size: { h: 70 }, washAfter: 1, warmth: 1, dress: 1 },
  sweat:     { label: 'Sweat', plural: 'Sweats', one: 'un sweat', the: 'le sweat', gender: 'm', many: false, slot: 'maille', size: { h: 68 }, washAfter: 3, warmth: 3, dress: 1, maxTemp: 22 },
  pull:      { label: 'Pull', plural: 'Pulls', one: 'un pull', the: 'le pull', gender: 'm', many: false, slot: 'maille', size: { h: 68 }, washAfter: 4, warmth: 3, dress: 3, maxTemp: 21 },
  veste:     { label: 'Veste', plural: 'Vestes', one: 'une veste', the: 'la veste', gender: 'f', many: false, slot: 'veste', size: { h: 72 }, washAfter: null, warmth: 3, dress: 2, maxTemp: 22 },
  blazer:    { label: 'Blazer', plural: 'Blazers', one: 'un blazer', the: 'le blazer', gender: 'm', many: false, slot: 'veste', size: { h: 74 }, washAfter: null, warmth: 2, dress: 5, maxTemp: 24 },
  manteau:   { label: 'Manteau', plural: 'Manteaux', one: 'un manteau', the: 'le manteau', gender: 'm', many: false, slot: 'veste', size: { h: 105 }, washAfter: null, warmth: 5, dress: 4, maxTemp: 14 },
  pantalon:  { label: 'Pantalon', plural: 'Pantalons', one: 'un pantalon', the: 'le pantalon', gender: 'm', many: false, slot: 'bas', size: { h: 102 }, washAfter: 3, warmth: 2, dress: 4 },
  jean:      { label: 'Jean', plural: 'Jeans', one: 'un jean', the: 'le jean', gender: 'm', many: false, slot: 'bas', size: { h: 102 }, washAfter: 4, warmth: 3, dress: 2, maxTemp: 30 },
  jogging:   { label: 'Jogging', plural: 'Joggings', one: 'un jogging', the: 'le jogging', gender: 'm', many: false, slot: 'bas', size: { h: 102 }, washAfter: 2, warmth: 3, dress: 1, maxTemp: 26 },
  short:     { label: 'Short', plural: 'Shorts', one: 'un short', the: 'le short', gender: 'm', many: false, slot: 'bas', size: { h: 48 }, washAfter: 2, warmth: 1, dress: 1, minTemp: 18 },
  jupe:      { label: 'Jupe', plural: 'Jupes', one: 'une jupe', the: 'la jupe', gender: 'f', many: false, slot: 'bas', size: { h: 60 }, washAfter: 2, warmth: 1, dress: 3, minTemp: 12 },
  robe:      { label: 'Robe', plural: 'Robes', one: 'une robe', the: 'la robe', gender: 'f', many: false, slot: 'robe', size: { h: 100 }, washAfter: 1, warmth: 1, dress: 4, minTemp: 12 },
  baskets:   { label: 'Baskets', plural: 'Baskets', one: 'des baskets', the: 'les baskets', gender: 'f', many: true, slot: 'chaussures', size: { w: 28 }, washAfter: null, warmth: 2, dress: 1 },
  habillees: { label: 'Chaussures habillées', plural: 'Chaussures habillées', one: 'des chaussures habillées', the: 'les chaussures habillées', gender: 'f', many: true, slot: 'chaussures', size: { w: 28 }, washAfter: null, warmth: 2, dress: 5 },
  bottines:  { label: 'Bottines', plural: 'Bottines', one: 'des bottines', the: 'les bottines', gender: 'f', many: true, slot: 'chaussures', size: { w: 28 }, washAfter: null, warmth: 4, dress: 3, maxTemp: 23 },
  sandales:  { label: 'Sandales', plural: 'Sandales', one: 'des sandales', the: 'les sandales', gender: 'f', many: true, slot: 'chaussures', size: { w: 28 }, washAfter: null, warmth: 1, dress: 2, minTemp: 20, noRain: true },
  casquette: { label: 'Casquette', plural: 'Casquettes', one: 'une casquette', the: 'la casquette', gender: 'f', many: false, slot: 'chapeau', size: { w: 26 }, washAfter: null, warmth: 1, dress: 1 },
  bonnet:    { label: 'Bonnet', plural: 'Bonnets', one: 'un bonnet', the: 'le bonnet', gender: 'm', many: false, slot: 'chapeau', size: { w: 22 }, washAfter: null, warmth: 3, dress: 2, maxTemp: 9 },
  echarpe:   { label: 'Écharpe', plural: 'Écharpes', one: 'une écharpe', the: 'l’écharpe', gender: 'f', many: false, slot: 'echarpe', size: { h: 80 }, washAfter: 5, warmth: 3, dress: 3, maxTemp: 11 },
};

export const TYPE_IDS = Object.keys(TYPES) as TypeId[];

export const SLOTS: { id: Slot; label: string; types: TypeId[] }[] = (
  [
    ['haut', 'Hauts'], ['maille', 'Sweats et pulls'], ['veste', 'Vestes et manteaux'], ['bas', 'Bas'],
    ['robe', 'Robes'], ['chaussures', 'Chaussures'], ['chapeau', 'Chapeaux'], ['echarpe', 'Écharpes'],
  ] as [Slot, string][]
).map(([id, label]) => ({ id, label, types: TYPE_IDS.filter((t) => TYPES[t].slot === id) }));

export const PATTERNS: Record<Pattern, { label: string; phrase: string; strength: number }> = {
  uni:        { label: 'Uni', phrase: '', strength: 0 },
  logo:       { label: 'Petit logo', phrase: 'à logo', strength: 0.25 },
  raye:       { label: 'Rayures', phrase: 'à rayures', strength: 0.6 },
  carreaux:   { label: 'Carreaux', phrase: 'à carreaux', strength: 0.9 },
  pois:       { label: 'Pois', phrase: 'à pois', strength: 0.7 },
  imprime:    { label: 'Grand dessin', phrase: 'imprimé', strength: 0.9 },
  fleuri:     { label: 'Fleurs', phrase: 'à fleurs', strength: 1 },
  camouflage: { label: 'Camouflage', phrase: 'camouflage', strength: 1 },
};
export const PATTERN_IDS = Object.keys(PATTERNS) as Pattern[];

export const FITS: Record<Fit, string> = { ample: 'Ample', normale: 'Normale', pres: 'Près du corps' };
export const FIT_IDS = Object.keys(FITS) as Fit[];

export const WARMTH_LABELS = ['Très léger', 'Léger', 'Moyen', 'Chaud', 'Très chaud'];
export const DRESS_LABELS = ['Sport', 'Tous les jours', 'Soigné', 'Habillé', 'Très habillé'];
