import type { Fit, Garment, HouseId, Pattern, TypeId } from '../types';
import { TYPES } from './catalog';

export function makeGarment(p: Partial<Garment> & Pick<Garment, 'id' | 'type' | 'color'>): Garment {
  const t = TYPES[p.type];
  return {
    name: '', pattern: 'uni', fit: 'normale', warmth: t.warmth, dress: t.dress, house: 'a', wears: 0, dirty: false,
    washAfter: t.washAfter, scale: 1, photoId: null, aspect: null, createdAt: 0, ...p,
  };
}

type Row = [TypeId, string, HouseId, Pattern?, Fit?, Partial<Garment>?];
/** Garde-robe d'exemple inventée : 40 vêtements, 26 dans une maison et 14 dans l'autre. */
const ROWS: Row[] = [
  ['tshirt', '#f5f4f0', 'a'], ['tshirt', '#17181b', 'a', 'uni', 'ample'], ['tshirt', '#8d9095', 'b'],
  ['tshirt', '#f5f4f0', 'a', 'raye'], ['tshirt', '#c3292d', 'a', 'imprime', 'ample'], ['tshirt', '#1f2a44', 'b', 'logo'],
  ['polo', '#1f4636', 'a'], ['polo', '#f5f4f0', 'b'],
  ['chemise', '#f5f4f0', 'a', 'uni', 'pres'], ['chemise', '#a8c5e3', 'a'], ['chemise', '#6b1f2f', 'a', 'carreaux', 'ample', { dress: 2 }], ['chemise', '#17181b', 'b', 'uni', 'pres'],
  ['maillot', '#2b5fb8', 'a', 'logo'], ['maillot', '#17181b', 'b', 'logo'],
  ['sweat', '#8d9095', 'a', 'uni', 'ample'], ['sweat', '#17181b', 'a', 'logo', 'ample'], ['sweat', '#dc6b2b', 'b', 'uni', 'ample'],
  ['pull', '#1f2a44', 'a'], ['pull', '#ebe1cc', 'a'], ['pull', '#6b1f2f', 'b'], ['pull', '#be8d2c', 'a', 'uni', 'ample'],
  ['veste', '#4c6b92', 'a', 'uni', 'normale', { name: 'Veste en jean' }], ['veste', '#17181b', 'a', 'uni', 'ample', { name: 'Blouson noir' }], ['blazer', '#1f2a44', 'a'], ['manteau', '#474a50', 'a'], ['manteau', '#b58550', 'b'],
  ['jean', '#4c6b92', 'a'], ['jean', '#17181b', 'a', 'uni', 'ample'], ['jean', '#26344f', 'b', 'uni', 'pres', { name: 'Jean brut' }],
  ['pantalon', '#cdb796', 'a', 'uni', 'normale', { dress: 3, name: 'Chino' }], ['pantalon', '#474a50', 'a', 'uni', 'pres', { dress: 5 }], ['pantalon', '#17181b', 'b'],
  ['jogging', '#474a50', 'a'], ['short', '#1f2a44', 'b'],
  ['baskets', '#f5f4f0', 'a'], ['baskets', '#17181b', 'b'], ['habillees', '#6a4631', 'a'], ['bottines', '#17181b', 'a'],
  ['casquette', '#1f2a44', 'a'], ['echarpe', '#8d9095', 'a'],
];
/** Matières et détails de l'exemple, à part : la forme et les couleurs n'ont pas changé depuis la première version. */
const MORE: Record<number, Pick<Garment, 'material' | 'detail'>> = {
  1: { material: 'coton' }, 2: { material: 'coton' }, 3: { material: 'coton' }, 4: { material: 'coton' }, 7: { material: 'coton', detail: 'classique' }, 9: { material: 'coton' }, 10: { material: 'coton' }, 11: { material: 'coton' },
  13: { material: 'technique' }, 15: { material: 'coton', detail: 'capuche' }, 16: { material: 'coton', detail: 'capuche' }, 17: { material: 'coton', detail: 'colrond' },
  18: { material: 'laine', detail: 'colrond' }, 19: { material: 'laine', detail: 'demizip' }, 20: { material: 'laine', detail: 'colv' }, 22: { material: 'jean', detail: 'blouson' }, 23: { material: 'cuir', detail: 'blouson' },
  24: { material: 'laine', detail: 'souple' }, 25: { material: 'laine' }, 26: { material: 'laine' }, 30: { material: 'coton' }, 31: { material: 'laine' }, 33: { material: 'coton' },
  35: { material: 'coton', detail: 'toile' }, 36: { material: 'cuir', detail: 'cuir' }, 37: { material: 'cuir', detail: 'mocassin' }, 38: { material: 'cuir', detail: 'basse' }, 40: { material: 'laine' },
};
export const demoGarments = (): Garment[] =>
  ROWS.map(([type, color, house, pattern, fit, more], i) =>
    makeGarment({ id: `ex${String(i + 1).padStart(2, '0')}`, type, color, house, pattern: pattern ?? 'uni', fit: fit ?? 'normale', createdAt: i, ...MORE[i + 1], ...more }));
