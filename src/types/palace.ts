export type PalaceTheme =
  | 'observatory'
  | 'conservatory'
  | 'library'
  | 'courtyard';

export type PalaceLayout = 'gallery' | 'rotunda' | 'sanctum';

export type MnemonicStyle =
  | 'surreal'
  | 'narrative'
  | 'sensory'
  | 'wordplay';

export type SculptureArchetype =
  | 'orrery'
  | 'hourglass'
  | 'crystal_spire'
  | 'mechanical_heart'
  | 'floating_tome'
  | 'botanical_tree'
  | 'balance_scale'
  | 'resonant_harp'
  | 'alchemical_vessel'
  | 'beacon_lantern'
  | 'helical_dna'
  | 'compass_monolith';

export type SculptureMotif =
  | 'bus'
  | 'aircraft'
  | 'antlers'
  | 'anchor'
  | 'compass'
  | 'beacon'
  | 'rocket'
  | 'ship'
  | 'crown'
  | 'key'
  | 'tower'
  | 'bridge'
  | 'heart'
  | 'brain'
  | 'dna_helix'
  | 'atom'
  | 'tree'
  | 'crystal'
  | 'book'
  | 'hourglass'
  | 'scale'
  | 'harp'
  | 'flask'
  | 'gear'
  | 'sword'
  | 'shield'
  | 'bell'
  | 'clock'
  | 'eye'
  | 'flame'
  | 'wave'
  | 'mountain'
  | 'mecha_bot'
  | 'iron_helmet'
  | 'capture_orb'
  | 'electric_totem'
  | 'trophy'
  | 'laser_blade'
  | 'starfighter'
  | 'microphone';

export type MotionStyle =
  | 'orbit'
  | 'levitate'
  | 'pendulum'
  | 'pulse_rings'
  | 'rotate_gears';

export type LightingPreset = 'golden' | 'moonlit' | 'atrium';

export type CameraMode = 'orbit' | 'walk' | 'aerial';

export type MasteryLevel = 'unseen' | 'review' | 'familiar' | 'mastered';

export interface PalaceRoom {
  id: string;
  name: string;
  atmosphereNote: string;
  accentHex: string;
}

export interface MemoryLocus {
  id: string;
  index: number;
  roomId: string;
  term: string;
  definition: string;
  mnemonicTitle: string;
  personalConnection?: string;
  visualScene: string;
  sensoryCue: string;
  spatialAnchor: string;
  recallQuestion: string;
  sculptureArchetype: SculptureArchetype;
  heroMotif?: SculptureMotif;
  accentMotif?: SculptureMotif;
  baseMotif?: SculptureMotif;
  primaryColorHex: string;
  accentColorHex: string;
  motionStyle: MotionStyle;
  scaleFactor: number;
  mastery: MasteryLevel;
}

export interface MemoryPalace {
  id: string;
  title: string;
  subject: string;
  subtitle: string;
  architecturalNarrative: string;
  theme: PalaceTheme;
  layout: PalaceLayout;
  mnemonicStyle: MnemonicStyle;
  personalHooks?: string;
  createdAt: string;
  rooms: PalaceRoom[];
  loci: MemoryLocus[];
}

export interface GeneratePalaceRequest {
  subject: string;
  studyMaterial: string;
  theme: PalaceTheme;
  layout: PalaceLayout;
  mnemonicStyle: MnemonicStyle;
  personalHooks?: string;
  targetLociCount?: number;
}

export interface RemixLocusRequest {
  palaceTitle: string;
  subject: string;
  theme: PalaceTheme;
  mnemonicStyle: MnemonicStyle;
  personalHooks?: string;
  locus: MemoryLocus;
}
