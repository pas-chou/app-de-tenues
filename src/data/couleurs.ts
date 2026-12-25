/**
 * LE GUIDE DES COULEURS. Quelles couleurs vont ensemble, lesquelles osent, lesquelles sont délicates.
 *
 * Chaque duo dit d'où il vient. Quand les sources se contredisent, il est « à oser » et la phrase le dit.
 * Un duo absent n'est pas interdit : l'app n'en sait rien, et n'affirme rien.
 */
import { SWATCHES } from '../engine/color';
import type { ColorFamily } from '../types';
import type { Source } from './tendances';

export const SRC = {
  frip: { nom: 'Friptadium', date: '22 octobre 2026', url: 'https://friptadium.com/blogs/actualites/couleurs-qui-vont-ensemble-vetements' },
  camion: { nom: 'Comme un camion', date: '15 décembre 2026', url: 'https://www.commeuncamion.com/2024/12/16/comment-assortir-les-couleurs-conseils-et-looks-pour-trouver-les-meilleures-combinaisons/' },
  ape: { nom: 'Ape to Gentleman', date: 'sans date', url: 'https://www.apetogentleman.com/outfit-colour-combinations/' },
  rmrs: { nom: 'Real Men Real Style', date: '21 décembre 2026', url: 'https://www.realmenrealstyle.com/color-wheel-menswear/' },
  jv: { nom: 'Jamais Vulgaire', date: '25 août 2017', url: 'https://jamaisvulgaire.com/trouver-son-style-blog/conseil-mode-homme/lastuce-ultime-pour-maitriser-les-couleurs/' },
  bg: { nom: 'BonneGueule', date: '24 mai 2016', url: 'https://bonnegueule.fr/fr-ch/blogs/medias/conseils-comment-apporter-de-nouvelles-couleurs-a-une-tenue-homme' },
  sg: { nom: 'Style Girlfriend', date: '19 juillet 2026', url: 'https://stylegirlfriend.com/the-guys-guide-how-to-wear-lavender-purple/' },
  etude: { nom: 'Étude de Gray et ses collègues, PLOS ONE', date: '17 juillet 2014', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4102554/' },
} satisfies Record<string, Source>;
type S = keyof typeof SRC;

export type TeinteId = 'noir' | 'gris' | 'blanc' | 'ecru' | 'beige' | 'camel' | 'marron' | 'marine' | 'denim' | 'bleu' | 'ciel' | 'turquoise' | 'vert' | 'sapin' | 'sauge' | 'kaki' | 'jaune' | 'moutarde' | 'orange' | 'rouge' | 'bordeaux' | 'rose' | 'fuchsia' | 'violet' | 'lilas';
export interface Teinte { nom: string; hex: string; famille: ColorFamily; /** Les noms du nuancier qui en font partie. */ noms: string[]; conseil: string; src: S[] }
const t = (nom: string, noms: string[], conseil: string, ...src: S[]): Teinte => { const s = SWATCHES.find((x) => x.name === noms[0])!; return { nom, noms, conseil, src, hex: s.hex, famille: s.family }; };

export const TEINTES: Record<TeinteId, Teinte> = {
  noir: t('Noir', ['noir'], 'Il va avec presque tout. En total noir, mélange les matières, et vérifie à la lumière du jour que tes noirs sont bien les mêmes.', 'frip', 'camion'),
  gris: t('Gris', ['gris', 'gris foncé', 'gris clair'], 'Seul, il éteint un peu une tenue. Donne-lui une touche de couleur. Le gris clair aime les tons doux, le gris foncé les couleurs profondes.', 'frip'),
  blanc: t('Blanc', ['blanc'], 'Il éclaire tout ce qui l’entoure. Avec du noir, laisse une des deux couleurs dominer nettement.', 'camion', 'ape'),
  ecru: t('Écru', ['écru'], 'Un blanc plus doux et plus chaud. Il remplace le blanc sans sa dureté.', 'camion'),
  beige: t('Beige', ['beige'], 'Un neutre chaud. Garde le gris pur à l’écart : ensemble, ils ont vite l’air ternes.', 'frip'),
  camel: t('Camel', ['camel'], 'Le brun clair le plus facile à porter. Avec du bleu marine, c’est une valeur sûre.', 'frip', 'camion'),
  marron: t('Marron', ['marron'], 'Très à l’aise avec le bleu et les tons naturels. Avec du noir, prends des matières qui ont du relief.', 'frip'),
  marine: t('Bleu marine', ['bleu marine'], 'Un neutre plus doux que le noir. C’est la couleur de base la plus souple.', 'frip', 'camion'),
  denim: t('Bleu denim', ['bleu denim'], 'Le jean relie les couleurs chaudes et froides : il va avec presque tout. Avec une veste en jean, prends deux bleus nettement différents, le plus foncé en bas.', 'frip'),
  bleu: t('Bleu', ['bleu'], 'S’il est vif, il attire l’œil : une seule pièce, avec des couleurs calmes autour.', 'jv', 'rmrs'),
  ciel: t('Bleu ciel', ['bleu ciel'], 'Une couleur douce, à l’aise avec le marine, le gris et les bruns.', 'camion', 'frip'),
  turquoise: t('Turquoise', ['turquoise'], 'À garder pour une petite pièce, avec des bleus autour.', 'bg', 'rmrs'),
  vert: t('Vert vif', ['vert'], 'Une seule pièce, entourée de blanc, de marine ou de noir. Plus le vert est vif, plus il faut de couleurs calmes.', 'frip'),
  sapin: t('Vert sapin', ['vert sapin'], 'Le vert le plus facile à porter.', 'frip'),
  sauge: t('Vert clair', ['vert clair'], 'Un vert doux, à associer à d’autres couleurs douces.', 'frip'),
  kaki: t('Kaki', ['kaki'], 'Presque un neutre. Le blanc le réveille ; le gris moyen le rend terne.', 'frip', 'camion'),
  jaune: t('Jaune', ['jaune'], 'À petite dose, sur du bleu foncé : les deux couleurs se font valoir.', 'rmrs'),
  moutarde: t('Moutarde', ['moutarde'], 'Face au bleu, c’est le contraste le plus naturel.', 'camion'),
  orange: t('Orange', ['orange'], 'Vif, il se porte par petites touches, avec une couleur sombre pour l’équilibrer.', 'jv', 'bg'),
  rouge: t('Rouge', ['rouge'], 'Par touches : un bonnet, une écharpe, des baskets. Pas une tenue entière.', 'camion', 'frip'),
  bordeaux: t('Bordeaux', ['bordeaux'], 'Un rouge calme. C’est la couleur la plus facile pour réveiller une tenue grise ou marine.', 'frip', 'camion'),
  rose: t('Rose clair', ['rose'], 'Doux et facile avec du gris, du marine ou du blanc.', 'frip'),
  fuchsia: t('Rose vif', ['rose vif'], 'Une seule pièce, sur du blanc, du marine ou du gris foncé.', 'frip'),
  violet: t('Violet', ['violet'], 'Vif, il prend toute la place. Des tons chauds, comme le marron ou le bordeaux, le calment mieux que le gris.', 'bg'),
  lilas: t('Lilas', ['lilas'], 'Porte-le là où tu mettrais du blanc : c’est l’astuce la plus simple.', 'sg'),
};
export const TEINTE_IDS = Object.keys(TEINTES) as TeinteId[];
const PAR_NOM = new Map(TEINTE_IDS.flatMap((id) => TEINTES[id].noms.map((n) => [n, id] as const)));
/** La teinte d'un nom du nuancier. Chaque nom en a une : un test le vérifie. */
export const teinteDe = (name: string): TeinteId => PAR_NOM.get(name)!;

/** sur : on ne se trompe pas. oser : ça marche avec un peu de soin. delicat : à éviter, ou à très petite dose. */
export type Niveau = 'sur' | 'oser' | 'delicat';
export interface Duo { niveau: Niveau; /** Une phrase complète, vraie dans les deux sens. */ phrase: string; src: S[] }
const DUOS = new Map<string, Duo>();
const cle = (a: TeinteId, b: TeinteId) => (a < b ? `${a}|${b}` : `${b}|${a}`);
const duo = (niveau: Niveau, a: TeinteId, b: TeinteId, phrase: string, ...src: S[]) => { const k = cle(a, b); if (DUOS.has(k)) throw new Error(`duo en double : ${k}`); DUOS.set(k, { niveau, phrase, src }); };

duo('sur', 'marine', 'camel', 'Le duo le plus sûr : un bleu profond face à un brun doré.', 'frip', 'camion');
duo('sur', 'marine', 'blanc', 'Net et frais, avec un air de bord de mer.', 'frip', 'camion');
duo('sur', 'marine', 'ecru', 'Le contraste du noir et blanc, en plus doux.', 'ape', 'frip');
duo('sur', 'marine', 'beige', 'Un contraste doux, facile en toute saison.', 'frip', 'camion');
duo('sur', 'marine', 'gris', 'Sobre et net : très facile à réussir.', 'frip', 'camion');
duo('sur', 'marine', 'bordeaux', 'Deux couleurs profondes, avec un esprit campus.', 'frip', 'camion');
duo('sur', 'marine', 'marron', 'Le bleu et le brun se mettent en valeur.', 'frip', 'camion', 'rmrs');
duo('sur', 'marine', 'sapin', 'Deux couleurs voisines et profondes : très harmonieux.', 'frip');
duo('sur', 'marine', 'moutarde', 'Le jaune chaud ressort sur le bleu foncé.', 'camion');
duo('sur', 'marine', 'ciel', 'Le même bleu en clair et en foncé.', 'rmrs');
duo('sur', 'marine', 'kaki', 'Deux tons calmes qui changent du noir.', 'camion');
duo('sur', 'marine', 'rose', 'Le rose adoucit le bleu foncé.', 'frip');
duo('sur', 'marine', 'rouge', 'Le bleu foncé calme le rouge.', 'camion', 'frip');
duo('sur', 'marine', 'fuchsia', 'Le bleu foncé laisse toute la place au rose vif.', 'frip');
duo('sur', 'marine', 'lilas', 'Clair sur foncé, tout en douceur.', 'sg');
duo('sur', 'marine', 'jaune', 'Le jaune ressort sur le bleu foncé : une petite touche suffit.', 'rmrs');
duo('sur', 'marine', 'vert', 'Le bleu foncé calme le vert vif.', 'frip');
duo('sur', 'marine', 'bleu', 'Des bleus voisins : l’accord est facile.', 'camion', 'rmrs');
duo('sur', 'marine', 'turquoise', 'Des bleus voisins : l’accord est facile.', 'rmrs');
duo('oser', 'marine', 'orange', 'Deux couleurs opposées : garde l’orange en petite touche.', 'rmrs', 'jv');
duo('oser', 'marine', 'violet', 'Des couleurs voisines, mais le bleu ne calme pas un violet vif.', 'jv', 'bg');
duo('oser', 'marine', 'noir', 'Ça marche si les matières sont bien différentes. Sinon, on croit à une erreur.', 'frip');

duo('sur', 'camel', 'blanc', 'Chaud et lumineux.', 'frip');
duo('sur', 'camel', 'ecru', 'Du clair au doré, dans la même famille.', 'frip', 'camion');
duo('sur', 'camel', 'beige', 'Du clair au doré, dans la même famille.', 'frip', 'camion');
duo('sur', 'camel', 'marron', 'Des bruns qui se suivent, du clair au foncé.', 'frip');
duo('sur', 'camel', 'gris', 'Le camel réchauffe le gris.', 'frip');
duo('sur', 'camel', 'bordeaux', 'Deux tons chauds et riches.', 'frip', 'camion');
duo('sur', 'camel', 'sapin', 'Un accord naturel, très automne.', 'frip');
duo('sur', 'camel', 'kaki', 'Des tons de terre qui vont ensemble tout seuls.', 'frip', 'camion');
duo('sur', 'camel', 'rose', 'Doux et chaud à la fois.', 'frip', 'camion');
duo('oser', 'camel', 'rouge', 'Deux couleurs chaudes : garde le rouge en petite touche.', 'frip');

duo('sur', 'ecru', 'beige', 'Des tons clairs et chauds, ton sur ton.', 'frip');
duo('sur', 'ecru', 'marron', 'Chaud, doux et très facile.', 'frip', 'camion');
duo('sur', 'ecru', 'sapin', 'Le vert profond ressort sur une base claire.', 'frip');
duo('sur', 'ecru', 'kaki', 'Naturel et lumineux.', 'frip', 'camion');
duo('sur', 'ecru', 'bordeaux', 'Le bordeaux ressort sans dureté.', 'frip');
duo('sur', 'ecru', 'sauge', 'Deux couleurs douces et claires.', 'frip');
duo('sur', 'ecru', 'rouge', 'Plus doux que le rouge sur blanc.', 'camion');
duo('sur', 'ecru', 'lilas', 'Deux tons clairs, tout en douceur.', 'sg');
duo('sur', 'beige', 'marron', 'Des tons de terre, avec assez de contraste pour rester net.', 'ape', 'frip');
duo('sur', 'beige', 'blanc', 'Clair et simple.', 'frip');
duo('sur', 'beige', 'kaki', 'Des tons de terre qui vont ensemble tout seuls.', 'frip', 'camion');
duo('sur', 'beige', 'sauge', 'Deux couleurs douces et naturelles.', 'frip');
duo('sur', 'beige', 'sapin', 'Le beige éclaire le vert profond.', 'frip');
duo('sur', 'beige', 'vert', 'Le beige calme le vert.', 'frip');
duo('oser', 'beige', 'bordeaux', 'Le bordeaux réveille le beige, en petite touche.', 'frip');
duo('oser', 'beige', 'rose', 'Le rose réveille le beige, en petite touche.', 'frip');
duo('delicat', 'beige', 'gris', 'Ensemble, ils ont vite l’air ternes. Ajoute un jean ou du blanc pour faire le lien.', 'frip');

duo('sur', 'marron', 'ciel', 'Un classique : le bleu clair allège le marron.', 'frip');
duo('sur', 'marron', 'sapin', 'Naturel, très automne. Une touche de blanc le garde frais.', 'frip', 'camion', 'ape');
duo('sur', 'marron', 'kaki', 'Des tons de forêt qui se répondent.', 'frip', 'ape');
duo('sur', 'marron', 'moutarde', 'Deux tons chauds, avec un air de fripes bien choisies.', 'camion', 'frip');
duo('oser', 'marron', 'bordeaux', 'Riche, à petite dose.', 'frip');
duo('oser', 'marron', 'violet', 'Le marron réchauffe et calme le violet.', 'bg', 'jv');
duo('oser', 'marron', 'noir', 'Longtemps déconseillé, porté aujourd’hui : il faut des matières différentes.', 'frip');
duo('oser', 'marron', 'gris', 'Les avis sont partagés : plus sûr avec une pièce qui fait le lien, comme un jean.', 'camion', 'frip');

duo('sur', 'gris', 'bordeaux', 'Un grand classique : le bordeaux réveille le gris.', 'frip', 'camion');
duo('sur', 'gris', 'rose', 'Doux et frais, surtout avec un gris clair.', 'frip', 'camion');
duo('sur', 'gris', 'ciel', 'Deux tons froids et calmes.', 'camion');
duo('sur', 'gris', 'sapin', 'Le vert profond réveille le gris.', 'frip');
duo('sur', 'gris', 'moutarde', 'Le jaune chaud réveille le gris.', 'frip');
duo('sur', 'gris', 'rouge', 'Le gris laisse le rouge parler tout seul.', 'camion');
duo('sur', 'gris', 'fuchsia', 'Le gris foncé calme le rose vif.', 'frip');
duo('sur', 'gris', 'lilas', 'Doux et facile, presque comme un blanc.', 'sg');
duo('sur', 'gris', 'sauge', 'Doux et calme, surtout avec un gris clair.', 'frip');
duo('oser', 'gris', 'orange', 'Le gris encadre l’orange : garde-le en petite touche.', 'jv');
duo('oser', 'gris', 'violet', 'Le violet ressort beaucoup : le gris ne suffit pas à le calmer.', 'bg');
duo('delicat', 'gris', 'kaki', 'Le gris moyen rend le kaki terne. Avec du blanc entre les deux, ça passe mieux.', 'camion');

duo('sur', 'noir', 'blanc', 'Le contraste le plus fort. Laisse une des deux couleurs dominer.', 'ape');
duo('sur', 'noir', 'sapin', 'Deux couleurs sombres qui se mettent en valeur.', 'ape');
duo('oser', 'noir', 'kaki', 'Les avis sont partagés : certains l’adorent, d’autres trouvent que le noir éteint le kaki.', 'frip', 'camion');
duo('sur', 'blanc', 'kaki', 'Frais et facile, surtout en été.', 'ape', 'frip');

duo('sur', 'ciel', 'sapin', 'Deux couleurs voisines, l’une claire et l’autre profonde.', 'frip');
duo('sur', 'ciel', 'rose', 'Deux couleurs douces : reste sur des tons clairs.', 'ape');
duo('sur', 'ciel', 'bleu', 'Le même bleu, en doux et en vif.', 'camion', 'rmrs');
duo('sur', 'bleu', 'gris', 'Deux couleurs de base qui s’accordent toutes seules.', 'bg');
duo('sur', 'bleu', 'marron', 'Le bleu et le brun se mettent en valeur.', 'bg', 'rmrs');
duo('sur', 'bleu', 'camel', 'Le bleu et le brun doré se mettent en valeur.', 'jv');
duo('oser', 'bleu', 'orange', 'Deux couleurs opposées : une seule doit dominer.', 'rmrs', 'frip');
duo('oser', 'bleu', 'rouge', 'Un contraste fort : prends l’une des deux plus sombre.', 'jv');
duo('oser', 'bleu', 'vert', 'Des couleurs voisines : ça marche si une des deux reste discrète.', 'frip', 'camion');
duo('oser', 'bleu', 'violet', 'Des couleurs voisines, faciles à marier si une des deux reste sombre.', 'jv');

duo('sur', 'sapin', 'kaki', 'Des verts qui se suivent.', 'camion');
duo('oser', 'sapin', 'bordeaux', 'Deux couleurs opposées, mais aussi profondes l’une que l’autre. L’une des deux reste petite.', 'frip');
duo('oser', 'sapin', 'moutarde', 'La moutarde réveille le vert, en petite touche.', 'frip');
duo('oser', 'sapin', 'rose', 'Le rose clair réveille le vert, en petite touche.', 'frip');
duo('sur', 'sauge', 'rose', 'Deux couleurs douces qui se répondent.', 'frip');
duo('sur', 'kaki', 'bordeaux', 'Le bordeaux réchauffe le kaki.', 'camion', 'frip');
duo('sur', 'kaki', 'moutarde', 'Deux tons de terre, l’un plus vif.', 'camion', 'frip');
duo('oser', 'kaki', 'rouge', 'Garde le rouge en petite touche.', 'camion');
duo('delicat', 'vert', 'rouge', 'Vifs tous les deux, ils se disputent l’attention. En versions foncées, ça marche.', 'camion', 'jv', 'frip');

duo('oser', 'bordeaux', 'rose', 'Le clair et le foncé d’une même famille.', 'frip', 'camion');
duo('oser', 'bordeaux', 'moutarde', 'Deux couleurs chaudes et profondes, très automne.', 'frip');
duo('oser', 'bordeaux', 'violet', 'Le bordeaux réchauffe le violet.', 'bg');
duo('oser', 'rouge', 'rose', 'Longtemps déconseillé, très porté depuis quelques saisons.', 'frip');
duo('oser', 'rouge', 'fuchsia', 'Deux couleurs vives et voisines : le reste doit être très calme.', 'frip');
duo('oser', 'rouge', 'lilas', 'Surprenant et réussi : une seule des deux en grand.', 'sg');
duo('oser', 'fuchsia', 'orange', 'Pour les audacieux.', 'frip');
duo('oser', 'orange', 'violet', 'Un fort contraste : prends l’une des deux plus sombre.', 'jv');
duo('oser', 'orange', 'lilas', 'Vif et joyeux : garde le reste très simple.', 'sg');
duo('oser', 'jaune', 'lilas', 'Mieux avec un jaune pâle.', 'sg');
duo('oser', 'violet', 'lilas', 'Le même violet, en clair et en foncé.', 'sg');

/** Noir, blanc et jean vont avec presque tout : ils n'ont pas besoin d'un duo pour chaque couleur. */
const PARTOUT: Record<'denim' | 'blanc' | 'noir', Duo> = {
  denim: { niveau: 'sur', phrase: 'Le jean fait le lien : il va avec presque tout.', src: ['frip'] },
  blanc: { niveau: 'sur', phrase: 'Le blanc laisse la couleur parler.', src: ['camion'] },
  noir: { niveau: 'sur', phrase: 'Le noir fait ressortir la couleur.', src: ['camion'] },
};
/** Ce que l'app sait de deux couleurs, ou null si elle ne sait rien (ou si c'est la même). */
export function duoDe(a: TeinteId, b: TeinteId): Duo | null {
  if (a === b) return null;
  const any = (['denim', 'blanc', 'noir'] as const).find((x) => x === a || x === b);
  return DUOS.get(cle(a, b)) ?? (any ? PARTOUT[any] : null);
}
/** Vrai si le duo a sa propre fiche, et pas seulement « va avec presque tout ». */
export const duoPrecis = (a: TeinteId, b: TeinteId): boolean => DUOS.has(cle(a, b));
export function amis(a: TeinteId, niveau: Niveau): { id: TeinteId; duo: Duo; precis: boolean }[] {
  return TEINTE_IDS.flatMap((id) => { const d = duoDe(a, id); return d?.niveau === niveau ? [{ id, duo: d, precis: duoPrecis(a, id) }] : []; }).sort((x, y) => Number(y.precis) - Number(x.precis) || y.duo.src.length - x.duo.src.length);
}

export interface Principe { nom: string; texte: string; src: Source[] }
export const PRINCIPES: Principe[] = [
  { nom: 'Trois couleurs, pas plus', texte: 'Une couleur calme sur la plus grande partie, une deuxième discrète, et une touche plus vive. Le jean ne compte pas.', src: [SRC.frip] },
  { nom: 'La plus vive sur la plus petite pièce', texte: 'Garde les grandes pièces foncées ou calmes. La couleur qui claque va sur le bonnet, l’écharpe ou les baskets.', src: [SRC.rmrs] },
  { nom: 'Pareil, ou vraiment différent', texte: 'Deux noirs ou deux bleus marine presque pareils ont l’air d’une erreur. Prends la même teinte, ou un vrai écart.', src: [SRC.frip] },
  { nom: 'Pas trop assorti', texte: 'Dans une étude, les tenues jugées les plus réussies étaient assorties à moitié : ni tout pareil, ni tout différent. L’effet reste à confirmer, c’étaient des dessins notés sur internet.', src: [SRC.etude] },
  { nom: 'La même profondeur', texte: 'Un vert foncé et un bordeaux foncé vont ensemble. Un vert fluo et un bordeaux se battent.', src: [SRC.frip] },
  { nom: 'Un motif se marie par sa couleur', texte: 'Choisis une couleur du motif, et reprends-la en uni sur une autre pièce.', src: [SRC.camion, SRC.frip] },
  { nom: 'Deux motifs : un grand et un petit', texte: 'Prends deux motifs différents, de tailles différentes, avec un seul qui se remarque. Le reste est uni.', src: [{ nom: 'He Spoke Style', date: '6 mars 2024', url: 'https://hespokestyle.com/pattern-mixing-rules/' }, { nom: 'Mr Porter', date: '13 octobre 2016', url: 'https://www.mrporter.com/en-au/journal/fashion/how-to-mix-stripes-with-checks-686194' }] },
  { nom: 'Une seule couleur, plusieurs matières', texte: 'Quand tout est de la même couleur, ce sont les matières qui donnent du relief : maille, cuir, jean, velours.', src: [SRC.camion, SRC.frip] },
];
