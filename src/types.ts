export type HouseId = 'a' | 'b';

export type TypeId =
  | 'tshirt' | 'polo' | 'chemise' | 'maillot'
  | 'sweat' | 'pull'
  | 'veste' | 'blazer' | 'manteau'
  | 'pantalon' | 'jean' | 'jogging' | 'short' | 'jupe'
  | 'robe'
  | 'baskets' | 'habillees' | 'bottines' | 'sandales'
  | 'casquette' | 'bonnet' | 'echarpe';

/** Place du vêtement dans une tenue. */
export type Slot = 'haut' | 'maille' | 'veste' | 'bas' | 'robe' | 'chaussures' | 'chapeau' | 'echarpe';

export type Pattern = 'uni' | 'raye' | 'carreaux' | 'logo' | 'imprime' | 'pois' | 'fleuri' | 'camouflage';
export type Fit = 'ample' | 'normale' | 'pres';

export type StyleId =
  | 'decontracte' | 'streetwear' | 'chic' | 'minimaliste'
  | 'preppy' | 'vintage' | 'sportif' | 'sombre';

export type ColorFamily =
  | 'noir' | 'gris' | 'blanc' | 'beige' | 'marron' | 'marine' | 'bleu' | 'vert' | 'kaki'
  | 'jaune' | 'orange' | 'rouge' | 'bordeaux' | 'rose' | 'violet';

export interface Garment {
  id: string;
  type: TypeId;
  name: string;
  color: string;
  pattern: Pattern;
  fit: Fit;
  /** 1 = très léger, 5 = très chaud */
  warmth: number;
  /** 1 = très décontracté, 5 = très habillé */
  dress: number;
  house: HouseId;
  wears: number;
  dirty: boolean;
  /** Nombre d'utilisations avant lavage. null = jamais tout seul. */
  washAfter: number | null;
  /** Réglage de taille à l'écran, gardé pour toutes les tenues. */
  scale: number;
  photoId: string | null;
  /** Largeur divisée par hauteur de la photo détourée. */
  aspect: number | null;
  createdAt: number;
}

export interface Photo {
  id: string;
  /** Photo réduite, sans le lieu de prise de vue. */
  original: ArrayBuffer;
  /** Masque en niveaux de gris, à la taille de travail. */
  mask: ArrayBuffer;
  cutout: ArrayBuffer;
  cutoutType: string;
  thumb: ArrayBuffer;
}

export interface WearSnapshot { id: string; wears: number; dirty: boolean }

export interface Worn {
  /** Jour au format AAAA-MM-JJ : une tenue par jour. */
  date: string;
  style: StyleId;
  ids: string[];
  at: number;
  before: WearSnapshot[];
  after: WearSnapshot[];
}

export interface Vote {
  id: string;
  date: string;
  style: StyleId;
  ids: string[];
  value: 1 | -1;
}

export type OuterMode = 'cote' | 'dessus' | 'cachee';
export interface PiecePos { dx: number; dy: number; rot: number }
export interface OutfitLayout {
  key: string;
  pos: Record<string, PiecePos>;
  order: string[] | null;
  outer: OuterMode;
}

export interface City { name: string; lat: number; lon: number }

export interface Weather {
  /** Ressenti du matin et de l'après-midi, en degrés. */
  am: number;
  pm: number;
  rain: boolean;
  /** Vent maximal en km/h. */
  wind: number;
  source: 'auto' | 'manuel';
}

export interface Settings {
  onboarded: boolean;
  onboardingStep: number;
  styles: StyleId[];
  neverColors: ColorFamily[];
  neverTypes: TypeId[];
  houseNames: Record<HouseId, string>;
  /** 14 jours qui se répètent, ou null si la maison se choisit chaque matin. */
  calendar: HouseId[] | null;
  /** Premier jour du calendrier. */
  calendarStart: string;
  overrides: Record<string, HouseId>;
  /** Maison où l'app pense que se trouve la personne. */
  currentHouse: HouseId;
  bag: string[];
  city: City | null;
  manualWeather: { date: string; level: 'froid' | 'doux' | 'chaud'; rain: boolean } | null;
  weatherCache: { date: string; at: number; cityKey: string; today: Weather; tomorrow: Weather } | null;
  lastBackupAt: number | null;
  firstUseAt: number;
  backupSnoozedAt: number | null;
  photoTipSeen: boolean;
}

export interface Data {
  settings: Settings;
  garments: Garment[];
  worn: Worn[];
  votes: Vote[];
  layouts: OutfitLayout[];
}
