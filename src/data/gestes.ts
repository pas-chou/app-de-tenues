/**
 * LES PETITS GESTES. Ce qu'on peut faire avec la tenue déjà choisie, sans rien changer : manches, revers, chaussettes, ceinture…
 *
 * `voir` renvoie null si le geste ne va pas avec la tenue, sinon la phrase. Ils ne changent jamais la note d'une tenue.
 * `force` : le plus fort passe devant quand plusieurs gestes sont possibles.
 */
import { PATTERNS } from './catalog';
import type { Source } from './tendances';
import { colorInfo, isNeutral } from '../engine/color';
import { mine } from '../engine/words';
import type { Garment, Slot, StyleId } from '../types';

const APE: Source = { nom: 'Ape to Gentleman', date: 'sans date', url: 'https://www.apetogentleman.com/mens-style-tips-should-know/' };
const RENTRER: Source = { nom: 'Gent Within', date: '3 juillet 2025', url: 'https://www.gentlemanwithin.com/how-to-tuck-in-your-shirt/' };
const OURLETS: Source = { nom: 'Comme un camion', date: '14 décembre 2026', url: 'https://www.commeuncamion.com/2022/11/18/5-types-dourlets-a-connaitre-sur-un-jean-pour-homme-video/' };
const CHAUSSETTES: Source = { nom: 'Comme un camion', date: '12 décembre 2026', url: 'https://www.commeuncamion.com/2022/01/05/comment-assortir-ses-chaussettes-a-sa-tenue/' };
const MANLY: Source = { nom: 'Art of Manliness', date: 'sans date', url: 'https://www.artofmanliness.com/style/101-style-tips-men/' };
const MODEST: Source = { nom: 'The Modest Man', date: 'sans date', url: 'https://www.themodestman.com/how-to-make-outfits-look-polished/' };
const LARGE: Source = { nom: 'Vans', date: '20 février 2026', url: 'https://www.vans.com/fr-fr/vans-stories/comment-porter-un-jean-large' };
const MARRON: Source = { nom: 'Permanent Style', date: '23 mai 2022', url: 'https://www.permanentstyle.com/2022/05/what-shoes-should-i-wear-with-brown-trousers.html' };

export interface Scene { list: Garment[]; style: StyleId; froid: boolean; pluie: boolean; get(s: Slot): Garment | undefined }
export interface Geste { id: string; nom: string; explication: string; force: number; voir(v: Scene): string | null; sources: Source[] }
const couleur = (g: Garment) => colorInfo(g.color).name;
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const cuir = (g: Garment) => g.type === 'habillees' || g.type === 'bottines';

export const GESTES: Geste[] = [
  {
    id: 'chemise-ouverte', nom: 'La chemise ouverte', force: 9,
    explication: 'Le t-shirt visible au milieu coupe la tenue en longueur et l’allège.',
    // Une seule pièce par place : la surchemise est une veste, donc elle peut être ouverte sur un t-shirt.
    voir: ({ get }) => { const v = get('veste'), h = get('haut'); return v?.detail === 'surchemise' && h?.type === 'tshirt' && !get('maille') ? `Laisse ${mine(v)} ouverte sur ${mine(h)}.` : null; },
    sources: [APE],
  },
  {
    id: 'poignets', nom: 'Un peu de poignet', force: 8,
    explication: 'Un centimètre de chemise qui dépasse de la manche du blazer finit la tenue.',
    voir: ({ get }) => (get('veste')?.type === 'blazer' && get('haut')?.type === 'chemise' && !get('maille') ? 'Laisse dépasser un centimètre de chemise au bout des manches du blazer.' : null),
    sources: [MANLY],
  },
  {
    id: 'manches', nom: 'Les manches roulées', force: 8,
    explication: 'Des manches roulées détendent tout de suite une chemise. Quelques tours suffisent, entre le poignet et le coude.',
    voir: ({ get, froid, style }) => (!froid && get('haut')?.type === 'chemise' && !get('maille') && !get('veste') && style !== 'chic' ? 'Roule les manches de ta chemise de deux tours, pareil des deux côtés.' : null),
    sources: [APE],
  },
  {
    id: 'carreaux-dehors', nom: 'La chemise à carreaux dehors', force: 6,
    explication: 'Une chemise à carreaux décontractée est faite pour rester sortie du pantalon.',
    voir: ({ get, style }) => { const h = get('haut'), b = get('bas'); return h?.type === 'chemise' && h.pattern === 'carreaux' && b?.type === 'jean' && !['chic', 'preppy'].includes(style) && !get('maille') ? `Laisse ${mine(h)} sortie du jean.` : null; },
    sources: [RENTRER],
  },
  {
    id: 'rentree', nom: 'La chemise bien rentrée', force: 7,
    explication: 'Pince le tissu en trop de chaque côté, plie-le vers l’arrière, puis rentre la chemise : plus de bouffant à la taille.',
    voir: ({ get, style }) => { const h = get('haut'), b = get('bas'); return h?.type === 'chemise' && b?.type === 'pantalon' && ['chic', 'preppy', 'minimaliste'].includes(style) && h.fit !== 'ample' ? 'Rentre ta chemise, en repliant le tissu en trop vers l’arrière sur les côtés.' : null; },
    sources: [RENTRER, APE],
  },
  {
    id: 'devant', nom: 'Rentré devant seulement', force: 7,
    explication: 'Le devant rentré marque la taille, le dos reste libre. Ça donne une forme à une tenue large.',
    voir: ({ get, style }) => { const h = get('haut'), b = get('bas'); return h?.type === 'tshirt' && !get('maille') && b && ['jean', 'pantalon'].includes(b.type) && b.fit === 'ample' && !['sportif', 'chic'].includes(style) ? `Rentre juste le devant de ${mine(h)} : ${mine(b)} est large, ça marque la taille.` : null; },
    sources: [LARGE, RENTRER],
  },
  {
    id: 'revers', nom: 'Le petit revers', force: 6,
    explication: 'Le revers montre la chaussure et évite que le jean traîne. Replie d’abord trois centimètres, puis encore une fois, jusqu’à la cheville.',
    voir: ({ get, pluie, froid, style }) => { const b = get('bas'), c = get('chaussures'); return b?.type === 'jean' && b.fit !== 'pres' && c?.type === 'baskets' && !pluie && !froid && !['chic', 'sportif'].includes(style) ? 'Fais un petit revers en bas de ton jean : on verra mieux tes baskets.' : null; },
    sources: [OURLETS],
  },
  {
    id: 'chaussures-marron', nom: 'Marron sur marron', force: 6,
    explication: 'Avec un pantalon marron, des chaussures marron doivent être nettement plus foncées. Sinon, on dirait un raté.',
    voir: ({ get }) => { const b = get('bas'), c = get('chaussures'); return b && c && cuir(c) && couleur(b) === 'marron' && couleur(c) === 'marron' && colorInfo(b.color).lch.l - colorInfo(c.color).lch.l < 6 ? 'Pantalon et chaussures ont presque le même marron. Des chaussures plus foncées seraient plus nettes.' : null; },
    sources: [MARRON],
  },
  {
    id: 'ceinture', nom: 'La ceinture comme les chaussures', force: 5,
    explication: 'Ceinture et chaussures dans des tons proches : l’œil n’accroche pas. Pas besoin du ton exact.',
    voir: ({ get }) => { const c = get('chaussures'), b = get('bas'); return c && b && cuir(c) && ['pantalon', 'jean'].includes(b.type) && ['noir', 'marron', 'camel'].includes(couleur(c)) ? `Si tu mets une ceinture, prends-la ${couleur(c) === 'noir' ? 'noire' : 'marron'}, comme tes chaussures.` : null; },
    sources: [MODEST, MANLY],
  },
  {
    id: 'chaussettes-pantalon', nom: 'Les chaussettes comme le pantalon', force: 5,
    explication: 'Des chaussettes de la couleur du pantalon allongent la jambe. Prends-les assez hautes pour ne pas montrer la peau, assis.',
    voir: ({ get }) => { const c = get('chaussures'), b = get('bas'); return c && b && c.type === 'habillees' && ['pantalon', 'jean'].includes(b.type) ? `Mets des chaussettes dans le ton de ${mine(b)}. Évite les blanches.` : null; },
    sources: [MANLY, CHAUSSETTES],
  },
  {
    id: 'chaussettes-blanches', nom: 'Les chaussettes blanches visibles', force: 5,
    explication: 'Les chaussettes blanches hautes ne vont pas avec tout, mais elles passent bien en streetwear, avec des baskets blanches.',
    voir: ({ get, style }) => { const c = get('chaussures'), b = get('bas'); return c?.type === 'baskets' && couleur(c) === 'blanc' && b && ['jean', 'short', 'jogging'].includes(b.type) && ['streetwear', 'sportif'].includes(style) ? 'Mets des chaussettes blanches hautes : elles prolongent tes baskets blanches.' : null; },
    sources: [CHAUSSETTES],
  },
  {
    id: 'lacets', nom: 'Des lacets propres', force: 3,
    explication: 'Des baskets blanches nettoyées gardent l’air sales si les lacets sont gris. Lave-les à part.',
    voir: ({ get }) => { const c = get('chaussures'); return c?.type === 'baskets' && couleur(c) === 'blanc' ? 'Regarde les lacets de tes baskets blanches : propres, ils changent tout.' : null; },
    sources: [APE],
  },
  {
    id: 'une-seule', nom: 'Une seule pièce forte', force: 4,
    explication: 'Une pièce à motif ou très colorée suffit. Tout le reste est là pour la mettre en valeur.',
    voir: ({ list, get }) => { const fortes = list.filter((g) => PATTERNS[g.pattern].strength >= 0.7 || (!isNeutral(g) && colorInfo(g.color).lch.c > 40)); const g = fortes[0]; return fortes.length === 1 && g && [get('maille'), get('veste'), get('haut'), get('bas')].includes(g) && (g !== get('haut') || !get('maille')) ? `${cap(mine(g))} se remarque déjà : pas de gros bijou ni de sac voyant en plus.` : null; },
    sources: [APE],
  },
  {
    id: 'sans-ceinture', nom: 'Sans ceinture', force: 2,
    explication: 'Si le pantalon tient tout seul, enlever la ceinture allège la tenue.',
    voir: ({ get, style }) => { const b = get('bas'); return b?.type === 'pantalon' && get('chaussures')?.type === 'baskets' && ['minimaliste', 'decontracte'].includes(style) ? 'Si ton pantalon tient tout seul, laisse la ceinture : c’est plus léger.' : null; },
    sources: [APE],
  },
];
