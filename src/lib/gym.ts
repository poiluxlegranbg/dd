// Musculation : matériel, rangs E → SSS, zones de muscles et catalogue de mouvements.
// Chaque mouvement a une échelle de 8 rangs :
//   - au poids du corps : une variante de plus en plus dure par rang (pompes genoux → pompe sur un bras) ;
//   - avec une charge : des paliers de poids (le rang se déduit du poids choisi).
import type { EquipmentId, Exercise, MuscleId, Rank, SessionPlan } from './types';
import { MUSCLE_LABEL } from './labels';

/* ---------- Rangs ---------- */
export const RANKS: Rank[] = ['E', 'D', 'C', 'B', 'A', 'S', 'SS', 'SSS'];
export const RANK_INFO: Record<Rank, { label: string; color: string }> = {
  E: { label: 'Débutant', color: '#8b97ad' },
  D: { label: 'Novice', color: '#22a861' },
  C: { label: 'Intermédiaire', color: '#2a86f0' },
  B: { label: 'Confirmé', color: '#7a56ff' },
  A: { label: 'Avancé', color: '#ff8414' },
  S: { label: 'Expert', color: '#ef3b3b' },
  SS: { label: 'Élite', color: '#e0258f' },
  SSS: { label: 'Légende', color: '#f0a800' },
};
export const rankIndex = (r: Rank) => RANKS.indexOf(r);

/* ---------- Matériel ---------- */
export const EQUIPMENT: { id: EquipmentId; label: string; hint: string }[] = [
  { id: 'body', label: 'Poids du corps', hint: 'toujours avec toi' },
  { id: 'dumbbell', label: 'Haltères', hint: 'une paire ou une seule' },
  { id: 'barbell', label: 'Barre et disques', hint: 'barre droite + poids' },
  { id: 'kettlebell', label: 'Kettlebell', hint: 'poids russe' },
  { id: 'pullup', label: 'Barre de traction', hint: 'porte, parc, salle' },
  { id: 'bench', label: 'Banc', hint: 'plat ou inclinable' },
  { id: 'dip', label: 'Barres parallèles', hint: 'pour les dips' },
  { id: 'band', label: 'Élastiques', hint: 'bandes de résistance' },
  { id: 'vest', label: 'Lest', hint: 'gilet, ceinture, sac chargé' },
];
export const EQUIP_LABEL = Object.fromEntries(EQUIPMENT.map((e) => [e.id, e.label])) as Record<EquipmentId, string>;
export const DEFAULT_EQUIPMENT: EquipmentId[] = ['body', 'dumbbell'];

/* ---------- Zones précises d'un muscle ---------- */
export type ZoneId =
  | 'pec-haut'
  | 'pec-milieu'
  | 'pec-bas'
  | 'delt-ant'
  | 'delt-lat'
  | 'delt-post'
  | 'dos-largeur'
  | 'dos-epaisseur'
  | 'bi-longue'
  | 'bi-courte'
  | 'brachial'
  | 'tri-longue'
  | 'tri-laterale'
  | 'abs-haut'
  | 'abs-bas'
  | 'fess-grand'
  | 'fess-moyen'
  | 'mollet-gastro'
  | 'mollet-soleaire';

export const ZONES: Partial<Record<MuscleId, { id: ZoneId; label: string; hint: string }[]>> = {
  pecs: [
    { id: 'pec-haut', label: 'Haut des pecs', hint: 'faisceau claviculaire : développé incliné, pompes pieds surélevés' },
    { id: 'pec-milieu', label: 'Milieu des pecs', hint: 'faisceau sternal : développé couché, pompes, écartés' },
    { id: 'pec-bas', label: 'Bas des pecs', hint: 'faisceau abdominal : dips, buste penché en avant' },
  ],
  epaules: [
    { id: 'delt-ant', label: 'Avant de l’épaule', hint: 'deltoïde antérieur : développés au-dessus de la tête' },
    { id: 'delt-lat', label: 'Côté de l’épaule', hint: 'deltoïde latéral : élévations latérales, il donne la largeur' },
    { id: 'delt-post', label: 'Arrière de l’épaule', hint: 'deltoïde postérieur : oiseau, face pull' },
  ],
  dos: [
    { id: 'dos-largeur', label: 'Largeur du dos', hint: 'grand dorsal : tractions, tirages verticaux' },
    { id: 'dos-epaisseur', label: 'Épaisseur du dos', hint: 'rhomboïdes et milieu du dos : rowings' },
  ],
  biceps: [
    { id: 'bi-longue', label: 'Longue portion', hint: 'extérieur du biceps, le « pic » : curl incliné' },
    { id: 'bi-courte', label: 'Courte portion', hint: 'intérieur du biceps, l’épaisseur : curl, chin-up' },
    { id: 'brachial', label: 'Brachial', hint: 'sous le biceps, il élargit le bras : curl marteau' },
  ],
  triceps: [
    { id: 'tri-longue', label: 'Longue portion', hint: 'arrière du bras : extensions au-dessus de la tête' },
    { id: 'tri-laterale', label: 'Vaste latéral', hint: 'le « fer à cheval » : kickback, dips, pushdown' },
  ],
  abdos: [
    { id: 'abs-haut', label: 'Haut des abdos', hint: 'on enroule le buste : crunchs' },
    { id: 'abs-bas', label: 'Bas des abdos', hint: 'on enroule le bassin : relevés de jambes' },
  ],
  fessiers: [
    { id: 'fess-grand', label: 'Grand fessier', hint: 'le volume : hip thrust, fentes, swing' },
    { id: 'fess-moyen', label: 'Moyen fessier', hint: 'le haut et le côté : abductions' },
  ],
  mollets: [
    { id: 'mollet-gastro', label: 'Gastrocnémiens', hint: 'le haut du mollet, jambe tendue : mollets debout' },
    { id: 'mollet-soleaire', label: 'Soléaire', hint: 'sous les gastrocnémiens, genou plié : mollets assis' },
  ],
};
export const ZONE_LABEL = Object.fromEntries(Object.values(ZONES).flatMap((zs) => zs!.map((z) => [z.id, z.label]))) as Record<ZoneId, string>;
export const zoneMuscle = (z: ZoneId) => (Object.entries(ZONES).find(([, zs]) => zs!.some((x) => x.id === z))?.[0] || 'pecs') as MuscleId;

/* ---------- Catalogue ---------- */
type Need = EquipmentId | EquipmentId[]; // un tableau = l'un ou l'autre

/** Défi d'un palier : X séries de Y répétitions (ou de Z secondes), dans une même séance. */
export interface Goal {
  sets: number;
  reps?: number;
  secs?: number;
}

export interface Variant {
  rank: Rank;
  name: string;
  hint?: string;
  anim?: string; // mouvement du mannequin (sinon celui du mouvement)
  equip?: Need[]; // matériel en plus
  kg?: number; // charge ajoutée conseillée
  secs?: number; // durée conseillée (exercices tenus)
  goal?: Goal; // défi pour débloquer le palier suivant
  uni?: boolean; // un côté puis l'autre
  bw?: number; // part du poids de corps soulevée (tonnage)
  time?: boolean; // variante tenue (durée)
}

export interface Move {
  id: string;
  name: string;
  muscles: MuscleId[]; // muscles principaux
  also?: MuscleId[]; // muscles secondaires
  zones?: ZoneId[];
  equip: Need[];
  anim: string;
  time?: boolean; // exercice tenu (durée au lieu de répétitions)
  tiers?: number[]; // ancienne échelle de charges (repère)
  std?: number[]; // mouvements chargés : force visée pour chaque rang, en part du poids de corps (max estimé)
  perHand?: boolean; // la charge est celle d'un haltère
  uni?: boolean; // un côté puis l'autre
  bw?: number; // part du poids de corps soulevée (tonnage)
  variants?: Variant[];
  def: { sets: number; reps?: number; secs?: number; rest: number };
  tempo?: number; // secondes par répétition (animation et durée estimée)
  tip: string;
}

const v = (rank: Rank, name: string, more: Partial<Variant> = {}): Variant => ({ rank, name, ...more });

export const MOVES: Move[] = [
  /* ----- Pectoraux ----- */
  {
    id: 'pompes',
    name: 'Pompes',
    muscles: ['pecs'],
    also: ['triceps', 'epaules', 'abdos'],
    zones: ['pec-milieu'],
    equip: [],
    anim: 'pushup',
    def: { sets: 4, reps: 12, rest: 90 },
    tip: 'Corps gainé comme une planche, coudes à 45° du buste, la poitrine frôle le sol.',
    variants: [
      v('E', 'Pompes contre un mur', { anim: 'pushup:wall', hint: 'Mains sur le mur, pieds reculés' }),
      v('D', 'Pompes sur les genoux', { anim: 'pushup:knees', hint: 'Genoux au sol, dos bien droit' }),
      v('C', 'Pompes classiques', { hint: 'La référence : 10 propres = niveau validé' }),
      v('B', 'Pompes pieds surélevés', { anim: 'pushup:decline', hint: 'Pieds sur une chaise : plus de haut des pecs' }),
      v('A', 'Pompes diamant', { anim: 'pushup:diamond', hint: 'Mains en losange sous la poitrine : triceps en feu' }),
      v('S', 'Pompes archer', { anim: 'pushup:archer', hint: 'Un bras fait le travail, l’autre reste tendu sur le côté' }),
      v('SS', 'Pompes lestées', { anim: 'pushup:vest', equip: ['vest'], kg: 10, hint: 'Gilet ou sac chargé sur le dos' }),
      v('SSS', 'Pompe sur un bras', { anim: 'pushup:onearm', hint: 'Pieds écartés, l’autre main dans le dos' }),
    ],
  },
  {
    id: 'dev-couche',
    name: 'Développé couché',
    muscles: ['pecs'],
    also: ['triceps', 'epaules'],
    zones: ['pec-milieu'],
    equip: ['barbell', 'bench'],
    anim: 'bench:barbell',
    tiers: [20, 30, 40, 50, 60, 80, 100, 120],
    def: { sets: 4, reps: 8, rest: 120 },
    tempo: 3.2,
    tip: 'Omoplates serrées, pieds ancrés au sol, la barre touche le bas des pecs puis remonte.',
  },
  {
    id: 'dev-couche-halteres',
    name: 'Développé couché haltères',
    muscles: ['pecs'],
    also: ['triceps', 'epaules'],
    zones: ['pec-milieu'],
    equip: ['dumbbell', 'bench'],
    anim: 'bench:dumbbell',
    tiers: [6, 8, 12, 16, 20, 26, 32, 40],
    perHand: true,
    def: { sets: 4, reps: 10, rest: 90 },
    tip: 'Descends les haltères sur les côtés de la poitrine, coudes un peu sous le banc.',
  },
  {
    id: 'dev-incline',
    name: 'Développé incliné haltères',
    muscles: ['pecs'],
    also: ['epaules', 'triceps'],
    zones: ['pec-haut'],
    equip: ['dumbbell', 'bench'],
    anim: 'bench:dumbbell:incline',
    tiers: [6, 8, 10, 14, 18, 24, 30, 36],
    perHand: true,
    def: { sets: 4, reps: 10, rest: 90 },
    tip: 'Banc incliné à 30°, pousse vers le haut et légèrement vers l’intérieur.',
  },
  {
    id: 'ecarte',
    name: 'Écartés haltères',
    muscles: ['pecs'],
    also: ['epaules'],
    zones: ['pec-milieu'],
    equip: ['dumbbell', 'bench'],
    anim: 'fly',
    tiers: [4, 6, 8, 10, 12, 16, 20, 24],
    perHand: true,
    def: { sets: 3, reps: 12, rest: 60 },
    tip: 'Bras presque tendus, ouvre en grand arc jusqu’à sentir l’étirement des pecs.',
  },
  {
    id: 'dips',
    name: 'Dips',
    muscles: ['pecs', 'triceps'],
    also: ['epaules'],
    zones: ['pec-bas', 'tri-laterale'],
    equip: [],
    anim: 'dips',
    def: { sets: 4, reps: 10, rest: 90 },
    tip: 'Buste légèrement penché en avant pour les pecs, coudes vers l’arrière.',
    variants: [
      v('E', 'Dips sur une chaise, genoux pliés', { anim: 'benchdip:knees', hint: 'Mains sur le bord d’une chaise' }),
      v('D', 'Dips sur une chaise, jambes tendues', { anim: 'benchdip', hint: 'Talons loin devant' }),
      v('C', 'Dips aux barres, mi-amplitude', { anim: 'dips:partial', equip: ['dip'] }),
      v('B', 'Dips aux barres', { equip: ['dip'], hint: 'Descends jusqu’à 90° au coude' }),
      v('A', 'Dips lestés +10 kg', { anim: 'dips:vest', equip: ['dip', 'vest'], kg: 10 }),
      v('S', 'Dips lestés +20 kg', { anim: 'dips:vest', equip: ['dip', 'vest'], kg: 20 }),
      v('SS', 'Dips lestés +30 kg', { anim: 'dips:vest', equip: ['dip', 'vest'], kg: 30 }),
      v('SSS', 'Dips lestés +45 kg', { anim: 'dips:vest', equip: ['dip', 'vest'], kg: 45 }),
    ],
  },
  /* ----- Épaules ----- */
  {
    id: 'dev-militaire',
    name: 'Développé militaire haltères',
    muscles: ['epaules'],
    also: ['triceps', 'trapezes'],
    zones: ['delt-ant'],
    equip: [['dumbbell', 'kettlebell']],
    anim: 'ohp:dumbbell',
    tiers: [4, 6, 8, 12, 16, 20, 26, 32],
    perHand: true,
    def: { sets: 4, reps: 10, rest: 90 },
    tip: 'Abdos serrés, pousse au-dessus de la tête sans cambrer le bas du dos.',
  },
  {
    id: 'dev-militaire-barre',
    name: 'Développé militaire barre',
    muscles: ['epaules'],
    also: ['triceps', 'trapezes', 'abdos'],
    zones: ['delt-ant'],
    equip: ['barbell'],
    anim: 'ohp:barbell',
    tiers: [15, 20, 30, 40, 50, 60, 70, 85],
    def: { sets: 4, reps: 8, rest: 120 },
    tempo: 3.2,
    tip: 'La barre passe devant le visage, la tête avance sous la barre en haut.',
  },
  {
    id: 'elev-lat',
    name: 'Élévations latérales',
    muscles: ['epaules'],
    zones: ['delt-lat'],
    equip: ['dumbbell'],
    anim: 'lateral',
    tiers: [2, 4, 6, 8, 10, 12, 16, 20],
    perHand: true,
    def: { sets: 3, reps: 15, rest: 60 },
    tempo: 2.6,
    tip: 'Monte les bras sur les côtés jusqu’à l’horizontale, coudes légèrement fléchis.',
  },
  {
    id: 'oiseau',
    name: 'Oiseau buste penché',
    muscles: ['epaules'],
    also: ['trapezes', 'dos'],
    zones: ['delt-post'],
    equip: ['dumbbell'],
    anim: 'reardelt',
    tiers: [2, 4, 6, 8, 10, 12, 16, 20],
    perHand: true,
    def: { sets: 3, reps: 15, rest: 60 },
    tempo: 2.6,
    tip: 'Buste penché à 45°, ouvre les bras comme des ailes en serrant les omoplates.',
  },
  {
    id: 'pompes-piquees',
    name: 'Pompes piquées vers le poirier',
    muscles: ['epaules'],
    also: ['triceps', 'trapezes'],
    zones: ['delt-ant'],
    equip: [],
    anim: 'pike',
    def: { sets: 4, reps: 8, rest: 90 },
    tip: 'Bassin haut, la tête descend entre les mains : c’est un développé militaire inversé.',
    variants: [
      v('E', 'Pompes piquées, genoux au sol', { anim: 'pike:knees' }),
      v('D', 'Pompes piquées', { hint: 'Corps en V inversé' }),
      v('C', 'Pompes piquées pieds surélevés', { anim: 'pike:elevated', hint: 'Pieds sur une chaise' }),
      v('B', 'Poirier au mur, mi-amplitude', { anim: 'hspu:partial' }),
      v('A', 'Pompes en poirier au mur', { anim: 'hspu', hint: 'La tête touche le sol' }),
      v('S', 'Pompes en poirier avec déficit', { anim: 'hspu:deficit', hint: 'Mains sur des livres ou des parallettes' }),
      v('SS', 'Pompes en poirier libres', { anim: 'hspu:free' }),
      v('SSS', 'Pompes en poirier libres, déficit', { anim: 'hspu:free' }),
    ],
  },
  {
    id: 'face-pull',
    name: 'Face pull à l’élastique',
    muscles: ['epaules'],
    also: ['trapezes', 'dos'],
    zones: ['delt-post'],
    equip: ['band'],
    anim: 'facepull',
    def: { sets: 3, reps: 15, rest: 60 },
    tempo: 2.6,
    tip: 'Tire l’élastique vers le visage, coudes hauts, termine pouces vers l’arrière.',
    variants: [
      v('E', 'Élastique très léger'),
      v('D', 'Élastique léger'),
      v('C', 'Élastique moyen'),
      v('B', 'Élastique fort'),
      v('A', 'Élastique très fort'),
      v('S', 'Deux élastiques'),
      v('SS', 'Élastique fort, pause 2 s'),
      v('SSS', 'Deux élastiques forts, pause 3 s'),
    ],
  },
  /* ----- Dos ----- */
  {
    id: 'tractions',
    name: 'Tractions',
    muscles: ['dos'],
    also: ['biceps', 'avant-bras', 'trapezes'],
    zones: ['dos-largeur'],
    equip: ['pullup'],
    anim: 'pullup',
    def: { sets: 4, reps: 8, rest: 120 },
    tempo: 3.4,
    tip: 'Mains en pronation un peu plus larges que les épaules, le menton passe la barre.',
    variants: [
      v('E', 'Tractions australiennes', { anim: 'invrow', hint: 'Sous une barre basse, pieds au sol' }),
      v('D', 'Négatives de tractions', { anim: 'pullup:negative', hint: 'Saute en haut, descends en 4 secondes' }),
      v('C', 'Tractions avec élastique', { anim: 'pullup:band', equip: ['band'] }),
      v('B', 'Tractions strictes', { hint: 'Sans élan, bras tendus en bas' }),
      v('A', 'Tractions lestées +10 kg', { anim: 'pullup:vest', equip: ['vest'], kg: 10 }),
      v('S', 'Tractions archer', { anim: 'pullup:archer', hint: 'Un bras tire, l’autre reste tendu' }),
      v('SS', 'Tractions lestées +30 kg', { anim: 'pullup:vest', equip: ['vest'], kg: 30 }),
      v('SSS', 'Traction à un bras', { anim: 'pullup:onearm' }),
    ],
  },
  {
    id: 'chin-up',
    name: 'Tractions supination (chin-up)',
    muscles: ['dos', 'biceps'],
    also: ['avant-bras'],
    zones: ['dos-largeur', 'bi-courte'],
    equip: ['pullup'],
    anim: 'pullup:chin',
    def: { sets: 4, reps: 8, rest: 120 },
    tempo: 3.4,
    tip: 'Paumes vers toi, mains écartées de la largeur des épaules : les biceps aident beaucoup.',
    variants: [
      v('E', 'Chin-up australiens', { anim: 'invrow' }),
      v('D', 'Négatives de chin-up', { anim: 'pullup:negative' }),
      v('C', 'Chin-up avec élastique', { anim: 'pullup:band', equip: ['band'] }),
      v('B', 'Chin-up stricts'),
      v('A', 'Chin-up lestés +10 kg', { anim: 'pullup:vest', equip: ['vest'], kg: 10 }),
      v('S', 'Chin-up lestés +20 kg', { anim: 'pullup:vest', equip: ['vest'], kg: 20 }),
      v('SS', 'Chin-up lestés +30 kg', { anim: 'pullup:vest', equip: ['vest'], kg: 30 }),
      v('SSS', 'Chin-up à un bras', { anim: 'pullup:onearm' }),
    ],
  },
  {
    id: 'rowing-haltere',
    name: 'Rowing haltère un bras',
    muscles: ['dos'],
    also: ['biceps', 'trapezes'],
    zones: ['dos-epaisseur'],
    equip: ['dumbbell'],
    anim: 'row:onearm',
    tiers: [6, 10, 14, 18, 22, 28, 34, 42],
    def: { sets: 4, reps: 10, rest: 75 },
    tip: 'Une main et un genou sur un appui, tire le coude vers la hanche, dos plat.',
  },
  {
    id: 'rowing-barre',
    name: 'Rowing barre',
    muscles: ['dos'],
    also: ['biceps', 'trapezes', 'lombaires'],
    zones: ['dos-epaisseur'],
    equip: ['barbell'],
    anim: 'row:barbell',
    tiers: [20, 30, 40, 50, 60, 70, 85, 100],
    def: { sets: 4, reps: 8, rest: 90 },
    tip: 'Buste penché, dos plat, tire la barre vers le nombril en serrant les omoplates.',
  },
  {
    id: 'souleve-terre',
    name: 'Soulevé de terre',
    muscles: ['lombaires', 'ischios', 'fessiers'],
    also: ['dos', 'trapezes', 'avant-bras', 'quadriceps'],
    zones: ['fess-grand'],
    equip: ['barbell'],
    anim: 'hinge:barbell',
    tiers: [30, 40, 60, 80, 100, 120, 150, 180],
    def: { sets: 4, reps: 6, rest: 150 },
    tempo: 3.6,
    tip: 'Barre collée aux tibias, dos plat, pousse le sol avec les jambes puis tends les hanches.',
  },
  {
    id: 'swing',
    name: 'Kettlebell swing',
    muscles: ['fessiers', 'ischios'],
    also: ['lombaires', 'epaules', 'abdos'],
    zones: ['fess-grand'],
    equip: ['kettlebell'],
    anim: 'swing',
    tiers: [8, 12, 16, 20, 24, 28, 32, 40],
    def: { sets: 4, reps: 15, rest: 60 },
    tempo: 1.7,
    tip: 'Le mouvement vient des hanches : un coup de bassin explosif, les bras ne font que suivre.',
  },
  {
    id: 'shrug',
    name: 'Shrugs',
    muscles: ['trapezes'],
    also: ['avant-bras'],
    equip: [['dumbbell', 'barbell']],
    anim: 'shrug',
    tiers: [8, 12, 16, 20, 26, 32, 40, 50],
    perHand: true,
    def: { sets: 3, reps: 15, rest: 60 },
    tempo: 2.2,
    tip: 'Monte les épaules vers les oreilles, tiens une seconde en haut, sans rouler.',
  },
  {
    id: 'superman',
    name: 'Superman et extensions',
    muscles: ['lombaires'],
    also: ['fessiers', 'dos'],
    equip: [],
    anim: 'superman',
    def: { sets: 3, reps: 15, rest: 45 },
    tempo: 2.6,
    tip: 'Allongé sur le ventre, décolle bras et jambes en regardant le sol.',
    variants: [
      v('E', 'Superman alterné', { hint: 'Bras et jambe opposés' }),
      v('D', 'Superman'),
      v('C', 'Superman tenu 3 s'),
      v('B', 'Superman nageur', { hint: 'Les bras nagent en W puis en Y' }),
      v('A', 'Superman lesté 2 kg', { equip: ['dumbbell'], kg: 2 }),
      v('S', 'Extensions lombaires sur banc', { anim: 'backext', equip: ['bench'] }),
      v('SS', 'Extensions lombaires +10 kg', { anim: 'backext', equip: ['bench', 'dumbbell'], kg: 10 }),
      v('SSS', 'Extensions lombaires +20 kg', { anim: 'backext', equip: ['bench', 'dumbbell'], kg: 20 }),
    ],
  },
  /* ----- Bras ----- */
  {
    id: 'curl',
    name: 'Curl haltères',
    muscles: ['biceps'],
    also: ['avant-bras'],
    zones: ['bi-courte'],
    equip: ['dumbbell'],
    anim: 'curl:dumbbell',
    tiers: [4, 6, 8, 10, 12, 14, 18, 22],
    perHand: true,
    def: { sets: 3, reps: 12, rest: 60 },
    tempo: 2.6,
    tip: 'Coudes collés au buste, monte en tournant la paume vers le haut, descends lentement.',
  },
  {
    id: 'curl-incline',
    name: 'Curl incliné',
    muscles: ['biceps'],
    zones: ['bi-longue'],
    equip: ['dumbbell', 'bench'],
    anim: 'curl:incline',
    tiers: [4, 6, 8, 10, 12, 14, 16, 20],
    perHand: true,
    def: { sets: 3, reps: 12, rest: 60 },
    tempo: 2.8,
    tip: 'Dos sur un banc incliné, bras qui pendent derrière : la longue portion s’étire au maximum.',
  },
  {
    id: 'curl-marteau',
    name: 'Curl marteau',
    muscles: ['biceps', 'avant-bras'],
    zones: ['brachial'],
    equip: ['dumbbell'],
    anim: 'curl:hammer',
    tiers: [4, 6, 8, 12, 14, 16, 20, 24],
    perHand: true,
    def: { sets: 3, reps: 12, rest: 60 },
    tempo: 2.6,
    tip: 'Pouces vers le haut comme si tu tenais un marteau, coudes fixes.',
  },
  {
    id: 'curl-barre',
    name: 'Curl barre',
    muscles: ['biceps'],
    also: ['avant-bras'],
    zones: ['bi-courte', 'bi-longue'],
    equip: ['barbell'],
    anim: 'curl:barbell',
    tiers: [10, 15, 20, 25, 30, 40, 50, 60],
    def: { sets: 3, reps: 10, rest: 75 },
    tempo: 2.8,
    tip: 'Prise largeur d’épaules, sans balancer le buste.',
  },
  {
    id: 'ext-triceps',
    name: 'Extension triceps au-dessus de la tête',
    muscles: ['triceps'],
    zones: ['tri-longue'],
    equip: [['dumbbell', 'kettlebell']],
    anim: 'overhead',
    tiers: [4, 6, 8, 12, 16, 20, 26, 32],
    def: { sets: 3, reps: 12, rest: 60 },
    tempo: 2.8,
    tip: 'Coudes pointés vers le plafond, descends le poids derrière la tête puis tends les bras.',
  },
  {
    id: 'barre-front',
    name: 'Barre au front',
    muscles: ['triceps'],
    zones: ['tri-longue', 'tri-laterale'],
    equip: ['barbell', 'bench'],
    anim: 'skull',
    tiers: [10, 15, 20, 25, 30, 40, 50, 60],
    def: { sets: 3, reps: 10, rest: 75 },
    tempo: 2.8,
    tip: 'Allongé, bras verticaux : seuls les avant-bras bougent, la barre vient au front.',
  },
  {
    id: 'kickback',
    name: 'Kickback triceps',
    muscles: ['triceps'],
    zones: ['tri-laterale'],
    equip: ['dumbbell'],
    anim: 'kickback',
    tiers: [2, 4, 6, 8, 10, 12, 14, 16],
    perHand: true,
    def: { sets: 3, reps: 15, rest: 45 },
    tempo: 2.4,
    tip: 'Buste penché, bras collé au corps : tends l’avant-bras vers l’arrière.',
  },
  {
    id: 'farmer',
    name: 'Marche du fermier',
    muscles: ['avant-bras', 'trapezes'],
    also: ['abdos', 'mollets'],
    equip: [['dumbbell', 'kettlebell']],
    anim: 'farmer',
    time: true,
    tiers: [8, 12, 16, 20, 24, 32, 40, 50],
    perHand: true,
    def: { sets: 3, secs: 40, rest: 60 },
    tip: 'Une charge lourde dans chaque main, épaules basses, marche à petits pas en restant droit.',
  },
  /* ----- Abdos ----- */
  {
    id: 'gainage',
    name: 'Gainage (planche)',
    muscles: ['abdos'],
    also: ['lombaires', 'epaules', 'fessiers'],
    equip: [],
    anim: 'plank',
    time: true,
    def: { sets: 3, secs: 45, rest: 45 },
    tip: 'Fesses serrées, nombril rentré, une ligne droite des épaules aux talons.',
    variants: [
      v('E', 'Gainage sur les genoux', { anim: 'plank:knees', secs: 20 }),
      v('D', 'Gainage sur les avant-bras', { secs: 30 }),
      v('C', 'Gainage 1 minute', { secs: 60 }),
      v('B', 'Gainage bras tendus', { anim: 'plank:high', secs: 60 }),
      v('A', 'Gainage lesté', { anim: 'plank:vest', equip: ['vest'], kg: 10, secs: 45 }),
      v('S', 'Gainage une jambe levée', { anim: 'plank:leg', secs: 45 }),
      v('SS', 'Gainage bras et jambe opposés', { anim: 'plank:leg', secs: 40 }),
      v('SSS', 'Gainage long levier', { anim: 'plank:long', hint: 'Coudes loin devant la tête', secs: 40 }),
    ],
  },
  {
    id: 'crunch',
    name: 'Crunch',
    muscles: ['abdos'],
    zones: ['abs-haut'],
    equip: [],
    anim: 'crunch',
    def: { sets: 3, reps: 20, rest: 45 },
    tempo: 2.4,
    tip: 'Enroule le haut du dos en soufflant, le bas du dos reste collé au sol.',
    variants: [
      v('E', 'Crunch bras le long du corps'),
      v('D', 'Crunch mains derrière la tête'),
      v('C', 'Crunch jambes levées', { anim: 'crunch:legs' }),
      v('B', 'Crunch lesté 5 kg', { anim: 'crunch:weight', equip: ['dumbbell'], kg: 5 }),
      v('A', 'Sit-up lesté 10 kg', { anim: 'situp:weight', equip: ['dumbbell'], kg: 10 }),
      v('S', 'V-ups', { anim: 'vup' }),
      v('SS', 'Dragon flag négatif', { anim: 'dragon', equip: ['bench'], hint: 'Descends le corps gainé en 5 secondes' }),
      v('SSS', 'Dragon flag', { anim: 'dragon', equip: ['bench'] }),
    ],
  },
  {
    id: 'releves-jambes',
    name: 'Relevés de jambes',
    muscles: ['abdos'],
    also: ['obliques'],
    zones: ['abs-bas'],
    equip: [],
    anim: 'legraise',
    def: { sets: 3, reps: 12, rest: 60 },
    tempo: 2.8,
    tip: 'Monte les jambes en enroulant le bassin, redescends sans toucher le sol.',
    variants: [
      v('E', 'Relevés de genoux allongé', { anim: 'legraise:knees' }),
      v('D', 'Relevés de jambes allongé'),
      v('C', 'Relevés de genoux suspendu', { anim: 'hangraise:knees', equip: ['pullup'] }),
      v('B', 'Relevés de jambes suspendu', { anim: 'hangraise', equip: ['pullup'] }),
      v('A', 'Toes to bar', { anim: 'hangraise:toes', equip: ['pullup'], hint: 'Les pieds touchent la barre' }),
      v('S', 'Relevés suspendu lestés', { anim: 'hangraise', equip: ['pullup', 'dumbbell'], kg: 4, hint: 'Un haltère léger entre les pieds' }),
      v('SS', 'Essuie-glaces suspendu', { anim: 'hangraise:toes', equip: ['pullup'] }),
      v('SSS', 'Front lever', { anim: 'frontlever', equip: ['pullup'], hint: 'Corps horizontal sous la barre' }),
    ],
  },
  {
    id: 'russian-twist',
    name: 'Russian twist',
    muscles: ['obliques'],
    also: ['abdos'],
    equip: [],
    anim: 'twist',
    def: { sets: 3, reps: 20, rest: 45 },
    tempo: 1.7,
    tip: 'Assis en V, dos droit, tourne les épaules d’un côté puis de l’autre.',
    variants: [
      v('E', 'Pieds au sol, sans poids'),
      v('D', 'Pieds levés, sans poids'),
      v('C', 'Pieds levés, 4 kg', { anim: 'twist:weight', equip: ['dumbbell'], kg: 4 }),
      v('B', 'Pieds levés, 8 kg', { anim: 'twist:weight', equip: ['dumbbell'], kg: 8 }),
      v('A', 'Pieds levés, 12 kg', { anim: 'twist:weight', equip: ['dumbbell'], kg: 12 }),
      v('S', 'Pieds levés, 16 kg', { anim: 'twist:weight', equip: ['dumbbell'], kg: 16 }),
      v('SS', 'Pieds levés, 20 kg', { anim: 'twist:weight', equip: ['dumbbell'], kg: 20 }),
      v('SSS', 'Pieds levés, 25 kg', { anim: 'twist:weight', equip: ['dumbbell'], kg: 25 }),
    ],
  },
  {
    id: 'gainage-lateral',
    name: 'Gainage latéral',
    muscles: ['obliques'],
    also: ['abdos', 'fessiers'],
    equip: [],
    anim: 'sideplank',
    time: true,
    def: { sets: 3, secs: 30, rest: 30 },
    tip: 'Coude sous l’épaule, bassin haut : le corps forme une ligne droite.',
    variants: [
      v('E', 'Gainage latéral sur les genoux', { anim: 'sideplank:knees', secs: 20 }),
      v('D', 'Gainage latéral', { secs: 30 }),
      v('C', 'Gainage latéral 45 s', { secs: 45 }),
      v('B', 'Gainage latéral bras tendu', { anim: 'sideplank:high', secs: 45 }),
      v('A', 'Gainage latéral jambe levée', { anim: 'sideplank:leg', secs: 30 }),
      v('S', 'Gainage latéral 1 minute', { secs: 60 }),
      v('SS', 'Gainage latéral lesté 5 kg', { equip: ['dumbbell'], kg: 5, secs: 40 }),
      v('SSS', 'Gainage Copenhague', { anim: 'sideplank:high', equip: ['bench'], hint: 'Pied du dessus posé sur un banc', secs: 40 }),
    ],
  },
  {
    id: 'mountain',
    name: 'Mountain climbers',
    muscles: ['abdos'],
    also: ['epaules', 'quadriceps'],
    equip: [],
    anim: 'climber',
    time: true,
    def: { sets: 3, secs: 30, rest: 30 },
    tip: 'Position de pompe, ramène les genoux vers la poitrine en alternant, bassin bas.',
    variants: [
      v('E', 'Lents, 20 s', { secs: 20 }),
      v('D', 'Lents, 30 s', { secs: 30 }),
      v('C', 'Rapides, 30 s', { secs: 30 }),
      v('B', 'Rapides, 45 s', { secs: 45 }),
      v('A', 'Croisés, 45 s', { secs: 45, hint: 'Genou vers le coude opposé' }),
      v('S', 'Rapides, 60 s', { secs: 60 }),
      v('SS', 'Croisés, 60 s', { secs: 60 }),
      v('SSS', 'Sprint, 90 s', { secs: 90 }),
    ],
  },
  /* ----- Jambes ----- */
  {
    id: 'squat',
    name: 'Squat poids du corps',
    muscles: ['quadriceps', 'fessiers'],
    also: ['ischios', 'lombaires'],
    zones: ['fess-grand'],
    equip: [],
    anim: 'squat',
    def: { sets: 4, reps: 15, rest: 75 },
    tempo: 2.8,
    tip: 'Pieds largeur d’épaules, genoux dans l’axe des pieds, cuisses à l’horizontale.',
    variants: [
      v('E', 'Squat sur une chaise', { anim: 'squat:chair', hint: 'On s’assoit, on se relève' }),
      v('D', 'Squat poids du corps'),
      v('C', 'Squat sauté', { anim: 'squat:jump' }),
      v('B', 'Squat bulgare', { anim: 'bulgarian', hint: 'Pied arrière sur une chaise' }),
      v('A', 'Pistol squat assisté', { anim: 'pistol:assist', hint: 'En te tenant à un montant' }),
      v('S', 'Pistol squat', { anim: 'pistol' }),
      v('SS', 'Pistol squat lesté', { anim: 'pistol:weight', equip: [['dumbbell', 'kettlebell']], kg: 8 }),
      v('SSS', 'Pistol squat sauté', { anim: 'pistol:jump' }),
    ],
  },
  {
    id: 'squat-goblet',
    name: 'Squat goblet',
    muscles: ['quadriceps', 'fessiers'],
    also: ['abdos', 'ischios'],
    equip: [['dumbbell', 'kettlebell']],
    anim: 'squat:goblet',
    tiers: [6, 10, 14, 18, 22, 26, 32, 40],
    def: { sets: 4, reps: 12, rest: 75 },
    tip: 'Le poids collé à la poitrine, coudes entre les genoux en bas.',
  },
  {
    id: 'squat-barre',
    name: 'Squat barre',
    muscles: ['quadriceps', 'fessiers'],
    also: ['ischios', 'lombaires', 'abdos'],
    equip: ['barbell'],
    anim: 'squat:barbell',
    tiers: [20, 40, 60, 80, 100, 120, 150, 180],
    def: { sets: 5, reps: 5, rest: 150 },
    tempo: 3.4,
    tip: 'Barre sur les trapèzes, regard droit, descends sous la parallèle en gardant le dos neutre.',
  },
  {
    id: 'fentes',
    name: 'Fentes',
    muscles: ['quadriceps', 'fessiers'],
    also: ['ischios', 'mollets'],
    zones: ['fess-grand'],
    equip: [],
    anim: 'lunge',
    def: { sets: 3, reps: 10, rest: 60 },
    tempo: 3,
    tip: 'Grand pas, le genou arrière frôle le sol, buste droit. Répétitions par jambe.',
    variants: [
      v('E', 'Fentes statiques', { anim: 'lunge:static' }),
      v('D', 'Fentes arrière'),
      v('C', 'Fentes marchées'),
      v('B', 'Fentes bulgares', { anim: 'bulgarian', hint: 'Pied arrière sur une chaise' }),
      v('A', 'Fentes bulgares 2 × 8 kg', { anim: 'bulgarian:dumbbell', equip: ['dumbbell'], kg: 8 }),
      v('S', 'Fentes sautées', { anim: 'lunge:jump' }),
      v('SS', 'Fentes bulgares 2 × 16 kg', { anim: 'bulgarian:dumbbell', equip: ['dumbbell'], kg: 16 }),
      v('SSS', 'Fentes bulgares 2 × 24 kg', { anim: 'bulgarian:dumbbell', equip: ['dumbbell'], kg: 24 }),
    ],
  },
  {
    id: 'hip-thrust',
    name: 'Hip thrust',
    muscles: ['fessiers'],
    also: ['ischios'],
    zones: ['fess-grand'],
    equip: [],
    anim: 'bridge',
    def: { sets: 4, reps: 12, rest: 75 },
    tempo: 2.8,
    tip: 'Pousse dans les talons, monte le bassin et serre les fessiers une seconde en haut.',
    variants: [
      v('E', 'Pont fessier'),
      v('D', 'Pont fessier une jambe', { anim: 'bridge:single' }),
      v('C', 'Hip thrust dos sur banc', { anim: 'bridge:bench', equip: ['bench'] }),
      v('B', 'Hip thrust une jambe', { anim: 'bridge:bench:single', equip: ['bench'] }),
      v('A', 'Hip thrust barre 40 kg', { anim: 'bridge:bench:barbell', equip: ['bench', 'barbell'], kg: 40 }),
      v('S', 'Hip thrust barre 60 kg', { anim: 'bridge:bench:barbell', equip: ['bench', 'barbell'], kg: 60 }),
      v('SS', 'Hip thrust barre 100 kg', { anim: 'bridge:bench:barbell', equip: ['bench', 'barbell'], kg: 100 }),
      v('SSS', 'Hip thrust barre 140 kg', { anim: 'bridge:bench:barbell', equip: ['bench', 'barbell'], kg: 140 }),
    ],
  },
  {
    id: 'abduction',
    name: 'Abduction de hanche',
    muscles: ['fessiers'],
    zones: ['fess-moyen'],
    equip: [],
    anim: 'abduction',
    def: { sets: 3, reps: 15, rest: 45 },
    tempo: 2.2,
    tip: 'Monte la jambe sur le côté sans pencher le buste, pointe de pied vers l’avant.',
    variants: [
      v('E', 'Abduction debout'),
      v('D', 'Abduction debout, tenue 2 s'),
      v('C', 'Abduction élastique léger', { anim: 'abduction:band', equip: ['band'] }),
      v('B', 'Marche latérale élastique', { anim: 'abduction:band', equip: ['band'] }),
      v('A', 'Abduction élastique fort', { anim: 'abduction:band', equip: ['band'] }),
      v('S', 'Abduction élastique fort, tenue 3 s', { anim: 'abduction:band', equip: ['band'] }),
      v('SS', 'Abduction lestée 5 kg', { equip: ['vest'], kg: 5 }),
      v('SSS', 'Abduction lestée 10 kg', { equip: ['vest'], kg: 10 }),
    ],
  },
  {
    id: 'sdt-roumain',
    name: 'Soulevé de terre roumain',
    muscles: ['ischios', 'fessiers'],
    also: ['lombaires', 'avant-bras'],
    zones: ['fess-grand'],
    equip: [['dumbbell', 'kettlebell', 'barbell']],
    anim: 'hinge:dumbbell:rdl',
    tiers: [6, 10, 14, 18, 24, 30, 36, 44],
    perHand: true,
    def: { sets: 4, reps: 10, rest: 90 },
    tempo: 3.2,
    tip: 'Jambes presque tendues, recule les fesses et descends les poids le long des cuisses.',
  },
  {
    id: 'nordic',
    name: 'Leg curl nordique',
    muscles: ['ischios'],
    also: ['fessiers'],
    equip: [],
    anim: 'nordic',
    def: { sets: 3, reps: 6, rest: 90 },
    tempo: 4.2,
    tip: 'À genoux, chevilles bloquées : bascule vers l’avant le plus lentement possible.',
    variants: [
      v('E', 'Pont fessier pieds loin', { anim: 'bridge', hint: 'Les ischios travaillent plus' }),
      v('D', 'Pont fessier une jambe, pied loin', { anim: 'bridge:single' }),
      v('C', 'Nordic négatif avec élastique', { equip: ['band'] }),
      v('B', 'Nordic négatif', { hint: 'Descends en 5 secondes' }),
      v('A', 'Nordic, mains qui repoussent', { hint: 'Les mains aident à remonter' }),
      v('S', 'Nordic complet', { anim: 'nordic:full' }),
      v('SS', 'Nordic complet avec pause', { anim: 'nordic:full' }),
      v('SSS', 'Nordic lesté 5 kg', { anim: 'nordic:full', equip: ['vest'], kg: 5 }),
    ],
  },
  {
    id: 'mollets',
    name: 'Mollets debout',
    muscles: ['mollets'],
    zones: ['mollet-gastro'],
    equip: [],
    anim: 'calf',
    def: { sets: 4, reps: 15, rest: 45 },
    tempo: 2.2,
    tip: 'Monte le plus haut possible sur la pointe des pieds, descends talons sous la marche.',
    variants: [
      v('E', 'Mollets deux pieds au sol'),
      v('D', 'Mollets sur une marche', { anim: 'calf:step' }),
      v('C', 'Mollets une jambe', { anim: 'calf:step' }),
      v('B', 'Une jambe + 10 kg', { anim: 'calf:step:dumbbell', equip: ['dumbbell'], kg: 10 }),
      v('A', 'Une jambe + 20 kg', { anim: 'calf:step:dumbbell', equip: ['dumbbell'], kg: 20 }),
      v('S', 'Une jambe + 30 kg', { anim: 'calf:step:dumbbell', equip: ['dumbbell'], kg: 30 }),
      v('SS', 'Une jambe + 40 kg', { anim: 'calf:step:dumbbell', equip: ['dumbbell'], kg: 40 }),
      v('SSS', 'Une jambe + 50 kg', { anim: 'calf:step:dumbbell', equip: ['dumbbell'], kg: 50 }),
    ],
  },
  {
    id: 'mollets-assis',
    name: 'Mollets assis',
    muscles: ['mollets'],
    zones: ['mollet-soleaire'],
    equip: ['dumbbell', 'bench'],
    anim: 'calfseat',
    tiers: [10, 16, 20, 30, 40, 50, 60, 80],
    def: { sets: 4, reps: 15, rest: 45 },
    tempo: 2.2,
    tip: 'Assis, genoux à 90°, le poids sur les cuisses : pousse sur la pointe des pieds.',
  },
];

/* ---------- Défis des paliers, exercices unilatéraux, standards de force ---------- */
const g = (sets: number, reps: number): Goal => ({ sets, reps });
const gt = (sets: number, secs: number): Goal => ({ sets, secs });
const same = (x: Goal): Goal[] => RANKS.map(() => x);

const GOALS: Record<string, Goal[]> = {
  pompes: [g(3, 20), g(3, 15), g(3, 12), g(3, 12), g(3, 10), g(3, 6), g(3, 8), g(1, 5)],
  dips: [g(3, 15), g(3, 15), g(3, 10), g(3, 10), g(3, 8), g(3, 8), g(3, 6), g(3, 5)],
  'pompes-piquees': [g(3, 12), g(3, 10), g(3, 8), g(3, 6), g(3, 5), g(3, 5), g(3, 3), g(1, 3)],
  'face-pull': same(g(3, 15)),
  tractions: [g(3, 12), g(3, 5), g(3, 8), g(3, 8), g(3, 6), g(3, 4), g(3, 5), g(1, 2)],
  'chin-up': [g(3, 12), g(3, 5), g(3, 8), g(3, 8), g(3, 6), g(3, 6), g(3, 5), g(1, 2)],
  superman: [g(3, 15), g(3, 15), g(3, 10), g(3, 12), g(3, 12), g(3, 15), g(3, 12), g(3, 10)],
  gainage: [gt(3, 30), gt(3, 45), gt(3, 60), gt(3, 60), gt(3, 45), gt(3, 45), gt(3, 40), gt(3, 40)],
  crunch: [g(3, 20), g(3, 20), g(3, 15), g(3, 15), g(3, 12), g(3, 12), g(3, 5), g(3, 5)],
  'releves-jambes': [g(3, 15), g(3, 12), g(3, 12), g(3, 10), g(3, 8), g(3, 8), g(3, 8), gt(3, 10)],
  'russian-twist': [g(3, 30), g(3, 30), g(3, 20), g(3, 20), g(3, 20), g(3, 20), g(3, 20), g(3, 20)],
  'gainage-lateral': [gt(3, 30), gt(3, 45), gt(3, 45), gt(3, 45), gt(3, 30), gt(3, 60), gt(3, 40), gt(3, 30)],
  mountain: [gt(3, 20), gt(3, 30), gt(3, 30), gt(3, 45), gt(3, 45), gt(3, 60), gt(3, 60), gt(3, 90)],
  squat: [g(3, 15), g(3, 20), g(3, 15), g(3, 10), g(3, 5), g(3, 5), g(3, 5), g(3, 3)],
  fentes: [g(3, 12), g(3, 12), g(3, 12), g(3, 10), g(3, 10), g(3, 10), g(3, 8), g(3, 8)],
  'hip-thrust': [g(3, 20), g(3, 12), g(3, 15), g(3, 12), g(3, 10), g(3, 10), g(3, 8), g(3, 5)],
  abduction: same(g(3, 15)),
  nordic: [g(3, 15), g(3, 12), g(3, 5), g(3, 5), g(3, 5), g(3, 3), g(3, 3), g(3, 3)],
  mollets: [g(3, 25), g(3, 20), g(3, 15), g(3, 12), g(3, 12), g(3, 12), g(3, 12), g(3, 12)],
};
// paliers faits un côté puis l'autre
const UNI: Record<string, Rank[]> = {
  pompes: ['S', 'SSS'],
  tractions: ['S', 'SSS'],
  'chin-up': ['SSS'],
  'gainage-lateral': RANKS,
  squat: ['B', 'A', 'S', 'SS', 'SSS'],
  fentes: RANKS,
  'hip-thrust': ['D', 'B'],
  abduction: RANKS,
  nordic: ['D'],
  mollets: ['C', 'B', 'A', 'S', 'SS', 'SSS'],
};
// part du poids de corps soulevée à chaque répétition (pour le tonnage)
const BWF: Record<string, number | number[]> = {
  pompes: [0.3, 0.5, 0.64, 0.7, 0.64, 0.64, 0.64, 0.64],
  dips: [0.45, 0.5, 0.9, 0.9, 0.9, 0.9, 0.9, 0.9],
  'pompes-piquees': [0.55, 0.6, 0.7, 0.9, 1, 1, 1, 1],
  tractions: [0.6, 1, 0.7, 1, 1, 1, 1, 1],
  'chin-up': [0.6, 1, 0.7, 1, 1, 1, 1, 1],
  superman: 0.3,
  crunch: 0.3,
  'releves-jambes': 0.35,
  'russian-twist': 0.3,
  squat: [0.6, 0.7, 0.7, 0.75, 0.8, 0.85, 0.85, 0.85],
  fentes: 0.7,
  'hip-thrust': 0.55,
  abduction: 0.15,
  nordic: 0.6,
  mollets: 1,
};
// force visée (max estimé ÷ poids de corps) pour atteindre chaque rang, E → SSS
const STD: Record<string, number[]> = {
  'dev-couche': [0, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2],
  'dev-couche-halteres': [0, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8],
  'dev-incline': [0, 0.15, 0.25, 0.35, 0.45, 0.55, 0.65, 0.75],
  ecarte: [0, 0.08, 0.12, 0.16, 0.2, 0.25, 0.3, 0.35],
  'dev-militaire': [0, 0.1, 0.17, 0.25, 0.32, 0.4, 0.48, 0.55],
  'dev-militaire-barre': [0, 0.35, 0.5, 0.65, 0.8, 0.95, 1.1, 1.25],
  'elev-lat': [0, 0.04, 0.07, 0.1, 0.13, 0.16, 0.2, 0.25],
  oiseau: [0, 0.04, 0.07, 0.1, 0.13, 0.16, 0.2, 0.25],
  'rowing-haltere': [0, 0.2, 0.3, 0.4, 0.5, 0.65, 0.8, 1],
  'rowing-barre': [0, 0.4, 0.6, 0.8, 1, 1.2, 1.4, 1.6],
  'souleve-terre': [0, 0.75, 1, 1.5, 2, 2.5, 2.75, 3],
  swing: [0, 0.15, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7],
  shrug: [0, 0.2, 0.35, 0.5, 0.65, 0.8, 1, 1.2],
  curl: [0, 0.08, 0.12, 0.17, 0.22, 0.28, 0.34, 0.4],
  'curl-incline': [0, 0.06, 0.1, 0.14, 0.18, 0.23, 0.28, 0.33],
  'curl-marteau': [0, 0.09, 0.13, 0.18, 0.24, 0.3, 0.36, 0.42],
  'curl-barre': [0, 0.2, 0.3, 0.4, 0.5, 0.65, 0.8, 0.95],
  'ext-triceps': [0, 0.1, 0.15, 0.22, 0.3, 0.38, 0.46, 0.55],
  'barre-front': [0, 0.2, 0.3, 0.4, 0.5, 0.65, 0.8, 0.95],
  kickback: [0, 0.04, 0.06, 0.09, 0.12, 0.15, 0.18, 0.22],
  farmer: [0, 0.2, 0.3, 0.4, 0.5, 0.65, 0.8, 1],
  'squat-goblet': [0, 0.15, 0.25, 0.35, 0.45, 0.55, 0.65, 0.75],
  'squat-barre': [0, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2.25],
  'sdt-roumain': [0, 0.2, 0.3, 0.4, 0.5, 0.6, 0.75, 0.9],
  'mollets-assis': [0, 0.3, 0.5, 0.7, 0.9, 1.1, 1.3, 1.6],
};
for (const m of MOVES) {
  if (STD[m.id]) m.std = STD[m.id];
  if (m.id === 'rowing-haltere') m.uni = true;
  const goals = GOALS[m.id];
  const bwf = BWF[m.id];
  (m.variants || []).forEach((x, i) => {
    if (goals) x.goal = goals[i];
    if (UNI[m.id]?.includes(x.rank)) x.uni = true;
    if (bwf !== undefined) x.bw = Array.isArray(bwf) ? bwf[i] : bwf;
    if (goals?.[i]?.secs && !m.time) x.time = true;
  });
}
// la variante « front lever » est tenue : 10 s
for (const x of MOVES.find((m) => m.id === 'releves-jambes')!.variants!) if (x.rank === 'SSS') x.secs = 10;

/* ---------- Poids de corps (pour les rangs des mouvements chargés) ---------- */
export const BW_DEFAULT = 75;
let BW = BW_DEFAULT;
let BW_KNOWN = false;
/** Poids de corps utilisé pour les calculs (le dernier noté, sinon 75 kg). */
export function setGymBodyWeight(kg: number | null | undefined) {
  BW_KNOWN = !!kg && kg > 25;
  BW = BW_KNOWN ? kg! : BW_DEFAULT;
}
export const getBW = () => BW;
export const isBWKnown = () => BW_KNOWN;

/** Répétitions du défi des mouvements chargés. */
export const CH_REPS = 8;
/** Max estimé sur une répétition (formule d'Epley, plafonnée à 15 répétitions). */
export const e1rm = (kg: number, reps: number) => (reps <= 1 ? kg : kg * (1 + Math.min(15, reps) / 30));

function roundKg(m: Move, kg: number, up = true) {
  const step = m.equip.some((n) => n === 'barbell') ? 2.5 : kg < 20 ? 1 : 2;
  const f = up ? Math.ceil : Math.round;
  return Math.max(step, f(kg / step - 0.001) * step);
}
/** Charge du défi pour atteindre un rang (mouvements chargés). */
export function challengeKg(m: Move, i: number, bw = BW): number {
  const t = m.std![i] * bw;
  return roundKg(m, m.time ? t : t / (1 + CH_REPS / 30));
}
/** Rang atteint par une série (mouvements chargés). */
export function perfRank(m: Move, kg: number, reps = 0, secs = 0, bw = BW): Rank {
  if (!m.std || !kg) return 'E';
  const ratio = (m.time ? (secs >= 30 ? kg : 0) : e1rm(kg, reps || 1)) / bw;
  let r = 0;
  m.std.forEach((x, i) => {
    if (ratio >= x * 0.995) r = i;
  });
  return RANKS[r];
}

export const MOVE: Record<string, Move> = Object.fromEntries(MOVES.map((m) => [m.id, m]));

/* ---------- Échelle de rangs d'un mouvement ---------- */
export interface Step {
  rank: Rank;
  name: string;
  hint?: string;
  anim: string;
  needs: Need[];
  kg?: number; // charge du défi (mouvement chargé) ou lest conseillé
  secs?: number;
  goal?: Goal; // défi pour débloquer le rang suivant (paliers)
  uni?: boolean;
  bw?: number;
  time?: boolean;
}

const fmtKg = (n: number) => String(n).replace('.', ',');

export function ladder(m: Move, bw = BW): Step[] {
  if (m.std) {
    return RANKS.map((rank, i) => {
      const kg = i ? challengeKg(m, i, bw) : roundKg(m, challengeKg(m, 1, bw) * 0.6, false);
      return {
        rank,
        name: `${m.name} · ${fmtKg(kg)} kg${m.perHand ? ' par main' : ''}`,
        hint: i === 0 ? 'Pour apprendre le geste' : m.time ? `${fmtKg(kg)} kg pendant 30 s` : `${CH_REPS} répétitions à ${fmtKg(kg)} kg`,
        anim: m.anim,
        needs: m.equip,
        kg,
        uni: m.uni,
        time: m.time,
      };
    });
  }
  return (m.variants || []).map((x) => ({
    rank: x.rank,
    name: x.name,
    hint: x.hint,
    anim: x.anim || m.anim,
    needs: [...m.equip, ...(x.equip || [])],
    kg: x.kg,
    secs: x.secs,
    goal: x.goal,
    uni: x.uni,
    bw: x.bw,
    time: x.time || m.time,
  }));
}

/** « 3 × 12 », « 3 × 45 s », « 3 × 6 par côté », « + 10 kg » */
export function goalText(st: Step): string {
  const gl = st.goal;
  if (!gl) return '';
  return `${gl.sets} × ${gl.secs ? `${gl.secs} s` : gl.reps}${st.uni ? ' par côté' : ''}${st.kg ? ` avec ${fmtKg(st.kg)} kg` : ''}`;
}

export function stepOf(m: Move, rank?: Rank): Step {
  const l = ladder(m);
  return l.find((s) => s.rank === rank) || l[Math.min(2, l.length - 1)];
}

const has = (equip: EquipmentId[], n: Need) => (Array.isArray(n) ? n.some((x) => x === 'body' || equip.includes(x)) : n === 'body' || equip.includes(n));
export const canDo = (needs: Need[], equip: EquipmentId[]) => needs.every((n) => has(equip, n));
/** Matériel manquant, en texte (« barre de traction ou élastiques »). */
export const missing = (needs: Need[], equip: EquipmentId[]) =>
  needs
    .filter((n) => !has(equip, n))
    .map((n) => (Array.isArray(n) ? n.map((x) => EQUIP_LABEL[x].toLowerCase()).join(' ou ') : EQUIP_LABEL[n].toLowerCase()));
export const moveAvailable = (m: Move, equip: EquipmentId[]) => ladder(m).some((s) => canDo(s.needs, equip));

/** Rang qu'atteindrait une charge (mouvements chargés, défi de 8 répétitions). */
export function rankForWeight(m: Move, kg: number): Rank {
  return perfRank(m, kg, CH_REPS);
}

/** Mouvements proposés pour les muscles (et zones) choisis, avec le matériel disponible. */
export function suggest(muscles: MuscleId[], zones: ZoneId[], equip: EquipmentId[]) {
  return MOVES.filter((m) => moveAvailable(m, equip))
    .map((m) => {
      let score = 0;
      for (const mu of muscles) {
        if (m.muscles.includes(mu)) score += 3;
        else if (m.also?.includes(mu)) score += 1;
      }
      for (const z of zones) if (m.zones?.includes(z)) score += 4;
      return { move: m, score };
    })
    .filter((x) => (muscles.length || zones.length ? x.score > 0 : true))
    .filter((x) => !zones.length || x.move.zones?.some((z) => zones.includes(z)))
    .sort((a, b) => b.score - a.score || MOVES.indexOf(a.move) - MOVES.indexOf(b.move));
}

/* ---------- Exercices d'une séance ---------- */
const norm = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

/** Mouvement du catalogue lié à un exercice (par référence, sinon par nom). */
export function moveOf(ex: Exercise): Move | undefined {
  if (ex.ref && MOVE[ex.ref]) return MOVE[ex.ref];
  const n = norm(ex.name);
  return MOVES.find((m) => norm(m.name) === n) || MOVES.find((m) => ladder(m).some((s) => norm(s.name) === n)) || MOVES.find((m) => n.length > 3 && norm(m.name).startsWith(n));
}

/** Rang d'un exercice : choisi, sinon déduit de la charge. */
export function rankOf(ex: Exercise, m = moveOf(ex)): Rank | undefined {
  if (!m) return ex.rank;
  if (m.std) return perfRank(m, ex.weight || 0, ex.nreps || parseInt(ex.reps || '', 10) || m.def.reps || CH_REPS, ex.secs || m.def.secs);
  return ex.rank || stepOf(m).rank;
}

/** Mouvement animé de l'exercice (variante choisie). */
export function animOf(ex: Exercise, m = moveOf(ex)): string {
  if (!m) return /course|footing|run|cardio|echauffement/i.test(norm(ex.name)) ? 'run' : 'stand';
  return stepOf(m, rankOf(ex, m)).anim;
}

export const isTimed = (ex: Exercise, m = moveOf(ex)) => !!ex.secs || !!m?.time;
/** Exercice fait un côté puis l'autre ? */
export const isUni = (ex: Exercise, m = moveOf(ex)) => !!m && !!stepOf(m, rankOf(ex, m)).uni;
/** Part du poids de corps soulevée (tonnage). */
export const bwFactor = (ex: Exercise, m = moveOf(ex)) => (m ? stepOf(m, rankOf(ex, m)).bw || 0 : 0);

/** Durée d'une série (s). */
export function setSeconds(ex: Exercise, m = moveOf(ex)): number {
  if (isTimed(ex, m)) return ex.secs || m?.def.secs || 30;
  const reps = ex.nreps || parseInt(ex.reps || '', 10) || m?.def.reps || 10;
  return Math.round(reps * (m?.tempo || 3));
}

export const restOf = (ex: Exercise, m = moveOf(ex)) => ex.rest ?? m?.def.rest ?? 60;
export const setsOf = (ex: Exercise) => Math.max(1, ex.sets || (moveOf(ex) ? 3 : 1));

/** Durée totale estimée d'une séance (s), repos compris. */
export function sessionSeconds(s: SessionPlan): number {
  const between = s.restBetween ?? 120;
  return s.exercises.reduce((acc, ex, i) => {
    const sets = setsOf(ex);
    return acc + 10 + sets * setSeconds(ex) + (sets - 1) * restOf(ex) + (i ? between : 0);
  }, 0);
}

export function durationText(sec: number): string {
  const m = Math.round(sec / 60);
  if (m < 60) return `${m} min`;
  return `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')}`;
}

/** « 4 × 12 · 20 kg » */
export function exText(ex: Exercise): string {
  const m = moveOf(ex);
  const sets = ex.sets ? `${ex.sets} × ` : '';
  const what = ex.secs ? `${ex.secs} s` : ex.nreps ? String(ex.nreps) : ex.reps || (m?.time ? `${m.def.secs} s` : '');
  const kg = ex.weight ? ` · ${fmtKg(ex.weight)} kg${m?.perHand ? '/main' : ''}` : '';
  return `${sets}${what}${kg}`.trim();
}

/** Muscles d'une séance : ceux de ses exercices (principaux d'abord). */
export function musclesOf(exercises: Exercise[]): MuscleId[] {
  const out: MuscleId[] = [];
  for (const ex of exercises) for (const mu of moveOf(ex)?.muscles || []) if (!out.includes(mu)) out.push(mu);
  return out;
}

/** Nom proposé pour une séance : « Pectoraux & triceps ». */
export function autoName(muscles: MuscleId[]): string {
  if (!muscles.length) return 'Ma séance';
  if (muscles.length > 3) return 'Full body';
  const names = muscles.map((m) => MUSCLE_LABEL[m]);
  return names.length === 1 ? names[0] : `${names.slice(0, -1).join(', ')} & ${names[names.length - 1].toLowerCase()}`;
}

/** Nouvel exercice de séance à partir d'un mouvement et d'un rang (réglages par défaut). */
export function newExercise(m: Move, rank: Rank, id: string): Exercise {
  const st = stepOf(m, rank);
  const secs = m.time ? st.secs || m.def.secs : undefined;
  return {
    id,
    ref: m.id,
    name: m.std ? m.name : st.name,
    rank,
    sets: m.def.sets,
    nreps: secs ? undefined : m.def.reps,
    secs,
    reps: secs ? `${secs} s` : String(m.def.reps),
    rest: m.def.rest,
    weight: st.kg,
  };
}
