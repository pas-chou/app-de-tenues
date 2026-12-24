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

export type Pattern = 'uni' | 'raye' | 'rayelarge' | 'carreaux' | 'jacquard' | 'logo' | 'imprime' | 'pois' | 'fleuri' | 'camouflage';
export type Material = 'coton' | 'jean' | 'maille' | 'laine' | 'cuir' | 'velours' | 'technique' | 'autre';
export type Detail =
  | 'colrond' | 'colv' | 'colroule' | 'demizip' | 'capuche' | 'gilet' | 'classique' | 'rugby'
  | 'blouson' | 'surchemise' | 'survetement' | 'coupevent' | 'souple' | 'structure'
  | 'toile' | 'cuir' | 'sport' | 'marche' | 'mocassin' | 'lacets' | 'botte' | 'basse';
export type Question = 'motif' | 'matiere' | 'detail';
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
  // Tout ce qui suit est facultatif. Absent = l'app ne sait pas, et ne devine pas.
  /** Vrai quand « uni » a été confirmé à la main. */
  patternKnown?: boolean;
  material?: Material;
  detail?: Detail;
  /** Questions auxquelles la réponse a été « Je ne sais pas » : on ne les repose pas. */
  skipped?: Question[];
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
  /** Astuces et tendances que la tenue utilisait. */
  rules?: string[];
}

export interface LookPiece { type: TypeId; color: string; fit?: Fit; pattern?: Pattern; material?: Material }
/** Une tenue vue ailleurs, décrite à la main. */
export interface Look { id: string; at: number; style: StyleId | null; pieces: LookPiece[]; /** Une capture est gardée avec ce look. */ pic: boolean }
/** La capture réduite. Elle ne quitte jamais l'appareil. */
export interface LookPic { id: string; jpeg: ArrayBuffer }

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
  trends: 'aucune' | 'peu' | 'plus';
  /** Astuces et tendances coupées à la main. */
  rulesOff: string[];
  /** Les inspirations comptent-elles dans les goûts ? null = pas encore demandé. */
  looksTaste: boolean | null;
  /** Le message « toutes les tendances sont passées » a été lu. */
  trendsOverSeen: boolean;
}

export interface Data {
  settings: Settings;
  garments: Garment[];
  worn: Worn[];
  votes: Vote[];
  layouts: OutfitLayout[];
  looks: Look[];
}
