import type { StyleId } from '../types';
import chic from '../assets/styles/chic.webp';
import decontracte from '../assets/styles/decontracte.webp';
import minimaliste from '../assets/styles/minimaliste.webp';
import preppy from '../assets/styles/preppy.webp';
import sombre from '../assets/styles/sombre.webp';
import sportif from '../assets/styles/sportif.webp';
import streetwear from '../assets/styles/streetwear.webp';
import vintage from '../assets/styles/vintage.webp';

/** Une vraie photo par style, du domaine public (CC0) : voir notes/LICENCES.md. La couleur se voit le temps du chargement. */
const ART: Record<StyleId, [photo: string, bg: string]> = {
  decontracte: [decontracte, '#8d8a7e'], streetwear: [streetwear, '#7fc4c4'], chic: [chic, '#c9cbd3'], minimaliste: [minimaliste, '#e8e4e0'],
  preppy: [preppy, '#e4e3e1'], vintage: [vintage, '#2b2320'], sportif: [sportif, '#8f8674'], sombre: [sombre, '#0e2423'],
};
export const StyleArt = ({ id }: { id: StyleId }) => <span class="art" style={{ background: ART[id][1] }} aria-hidden="true"><img src={ART[id][0]} alt="" draggable={false} /></span>;
