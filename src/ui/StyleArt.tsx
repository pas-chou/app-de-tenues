import type { Fit, Pattern, StyleId, TypeId } from '../types';
import { TYPES } from '../data/catalog';
import { drawingAspect, drawingUrl } from './drawings';

/** Une petite composition par style. x, y : centre en % ; s : taille ; r : rotation. */
type Bit = [type: TypeId, color: string, x: number, y: number, r?: number, pattern?: Pattern, fit?: Fit];
const ART: Record<StyleId, { bg: string; ink: string; k: number; bits: Bit[] }> = {
  decontracte: { bg: '#bccad3', ink: '#16181b', k: 0.72, bits: [['jean', '#4c6b92', 66, 66, 7], ['tshirt', '#f5f4f0', 38, 36, -6, 'raye'], ['baskets', '#f5f4f0', 28, 78, -14]] },
  streetwear: { bg: '#cfc95f', ink: '#16181b', k: 0.76, bits: [['jean', '#17181b', 30, 72, -10, 'uni', 'ample'], ['sweat', '#474a50', 56, 37, 5, 'uni', 'ample'], ['baskets', '#dc6b2b', 76, 80, 18], ['casquette', '#17181b', 20, 16, -16]] },
  chic: { bg: '#d8cec0', ink: '#16181b', k: 0.68, bits: [['pantalon', '#474a50', 34, 70, 0], ['chemise', '#f5f4f0', 34, 34, 0], ['blazer', '#1f2a44', 66, 42, 0], ['habillees', '#6a4631', 73, 82, 0]] },
  minimaliste: { bg: '#e2e3e1', ink: '#16181b', k: 0.8, bits: [['pull', '#cdb796', 50, 40, 0], ['baskets', '#f5f4f0', 50, 82, 0]] },
  preppy: { bg: '#8fae95', ink: '#16181b', k: 0.72, bits: [['short', '#cdb796', 64, 70, 6], ['chemise', '#a8c5e3', 34, 40, -7, 'raye'], ['pull', '#1f2a44', 66, 35, 6], ['habillees', '#6a4631', 27, 80, -8]] },
  vintage: { bg: '#d39a5e', ink: '#16181b', k: 0.72, bits: [['jean', '#4c6b92', 32, 68, 8, 'uni', 'ample'], ['chemise', '#6b1f2f', 60, 38, 7, 'carreaux'], ['bottines', '#6a4631', 76, 80, -10]] },
  sportif: { bg: '#e2785a', ink: '#16181b', k: 0.74, bits: [['jogging', '#17181b', 68, 66, -9], ['maillot', '#f5f4f0', 40, 36, 7], ['baskets', '#2b5fb8', 27, 80, 22]] },
  sombre: { bg: '#4a4e56', ink: '#f2f2f0', k: 0.72, bits: [['pantalon', '#26282d', 36, 70, 0], ['pull', '#17181b', 36, 36, 0], ['manteau', '#24262b', 70, 46, 0], ['bottines', '#17181b', 74, 86, 0]] },
};
export function StyleArt({ id }: { id: StyleId }) {
  const a = ART[id];
  return (
    <span class="art" style={{ background: a.bg, color: a.ink }} aria-hidden="true">
      {a.bits.map(([type, color, x, y, r = 0, pattern = 'uni', fit = 'normale'], i) => {
        const l = { type, color, pattern, fit }, s = TYPES[type].size, w = ('w' in s ? s.w * 1.15 : s.h * drawingAspect(l)) * a.k;
        return <img key={i} src={drawingUrl(l)} alt="" draggable={false} style={{ left: `${x}%`, top: `${y}%`, width: `${w}%`, transform: `translate(-50%,-50%) rotate(${r}deg)` }} />;
      })}
    </span>
  );
}
export const artInk = (id: StyleId) => ART[id].ink;
