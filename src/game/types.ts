export interface Vec2 {
  x: number;
  y: number;
}

export type LevelId = 1 | 2;

export type HideSpotKind = 'hay' | 'heather';

export interface HideSpot {
  id: string;
  kind: HideSpotKind;
  x: number;
  y: number;
  rx: number;
  ry: number;
  wobble: number;
}

export interface FeltTree {
  id: string;
  x: number;
  y: number;
  scale: number;
  kind: 'pine' | 'birch';
  phase: number;
  shiver: number;
}

export interface FencePost {
  x: number;
  y: number;
  hasNextRail?: boolean;
  nextX?: number;
  nextY?: number;
}

export interface Pond {
  x: number;
  y: number;
  rx: number;
  ry: number;
  dock: {
    x: number;
    y: number;
    w: number;
    h: number;
  };
}

export interface Cottage {
  x: number;
  y: number;
  w: number;
  h: number;
  porchY: number;
  porchH: number;
  doorOpen: number; // 0 closed .. 1 wide open
}

export interface ClotheslineState {
  leftX: number;
  rightX: number;
  y: number;
  sway: number;
  sweaterHanging: boolean;
  sweaterX: number;
  sweaterY: number;
  sweaterZ: number;
  sweaterVx: number;
  sweaterVy: number;
  sweaterVz: number;
  sweaterRot: number;
  sweaterVrot: number;
  pulledOnce: boolean;
  dressHanging: boolean; // Mrs. McWool's floral shawl & bonnet on the line!
}

export interface GateState {
  x: number;
  y: number;
  unlocked: boolean;
  openProgress: number; // 0 closed .. 1 swung open
  hintTimer: number;
  enteredNextLevel: boolean;
}

export interface KeyState {
  visible: boolean;
  carriedByCow: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  rot: number;
  vrot: number;
}

export interface BandstandState {
  x: number;
  y: number;
  drumWobble: number;
  crashedOnce: boolean;
}

export interface GardenPatch {
  x: number;
  y: number;
  w: number;
  h: number;
}

export type VeggieKind = 'turnip' | 'cabbage' | 'pumpkin';

export interface VeggieProp {
  id: string;
  kind: VeggieKind;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  rot: number;
  vrot: number;
  inPond: boolean;
  bobPhase: number;
}

export interface DustMote {
  x: number;
  y: number;
  size: number;
  vx: number;
  vy: number;
  alpha: number;
  phase: number;
}

export interface CowState {
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: number;
  yaw: number;
  moveDirX: number;
  moveDirY: number;
  visualFlip: number;
  walkCycle: number;
  stepTimer: number;
  stillTime: number;
  mooTimer: number;
  mooCooldown: number;
  chargeTimer: number;
  chargeCooldown: number;
  chargeDirX: number;
  chargeDirY: number;
  cowmouflaged: boolean;
  hideKind: HideSpotKind | null;
  hideSpotId: string | null;
  shooPushTimer: number;
  disguisedAsMissus: boolean;
  hasGateKey: boolean;
}

export type FarmerMode =
  | 'PATROL'
  | 'SHOO'
  | 'STARTLED'
  | 'PANIC'
  | 'RETRIEVE'
  | 'FIX_CAP'
  | 'FIX_LAUNDRY'
  | 'DISMAY'
  | 'RETREAT_HOME'
  | 'INSIDE_COTTAGE';

export interface FarmerState {
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: number;
  yaw: number;
  visualFlip: number;
  lookAngle: number;
  mode: FarmerMode;
  modeTimer: number;
  fixTimer: number;
  annoyedTimer: number;
  waypointIndex: number;
  walkCycle: number;
  stepTimer: number;
  jumpZ: number;
  jumpVz: number;
  hasTin: boolean;
  hasCap: boolean;
  insideCottage: boolean;
  peekTimer: number;
  sweatTimer: number;
  calloutText: string | null;
  calloutTimer: number;
}

export type VillagerRole = 'piper' | 'baker' | 'elder' | 'fairgoer' | 'kid';

export interface VillagerState {
  id: string;
  name: string;
  role: VillagerRole;
  x: number;
  y: number;
  homeX: number;
  homeY: number;
  vx: number;
  vy: number;
  yaw: number;
  walkCycle: number;
  jumpZ: number;
  jumpVz: number;
  wanderAngle: number;
  wanderTimer: number;
  panicTimer: number;
  cheerTimer: number;
  alertCooldown: number;
  calloutText: string | null;
  calloutTimer: number;
  scale: number;
}

export interface TinState {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  rot: number;
  vrot: number;
  heldByFarmer: boolean;
  inPond: boolean;
  bobPhase: number;
}

export interface CapState {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  rot: number;
  vrot: number;
  wornByFarmer: boolean;
  knockedOnce: boolean;
}

export type ParticleKind =
  | 'wool'
  | 'sweat'
  | 'splash'
  | 'ripple'
  | 'mooRing'
  | 'confetti'
  | 'smoke'
  | 'chargeLines';

export interface Particle {
  kind: ParticleKind;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  size: number;
  maxSize: number;
  life: number;
  maxLife: number;
  color: string;
  rot: number;
  vrot: number;
}

export interface TodoProgress {
  level: LevelId;
  // Shared
  cowmouflage: boolean;
  // Level 1 (Cottage Yard)
  knockCap: boolean;
  pullSweater: boolean;
  turnipsInPond: number;
  dunkShortbread: boolean;
  finaleUnlocked: boolean;
  wearDisguise: boolean;
  getGateKey: boolean;
  unlockGate: boolean;
  // Level 2 (Highland Village Fair)
  crashBandstand: boolean;
  knockJudgeHat: boolean;
  pumpkinsInFountain: number;
  dunkBerryPie: boolean;
}

export interface InputState {
  moveX: number;
  moveY: number;
  mooQueued: boolean;
  chargeQueued: boolean;
}

export interface WorldState {
  level: LevelId;
  width: number;
  height: number;
  time: number;
  elapsedPlayTime: number;
  started: boolean;
  victory: boolean;
  victoryTime: number | null;
  screenShake: number;
  cottage: Cottage;
  clothesline: ClotheslineState;
  gate: GateState;
  key: KeyState;
  bandstand: BandstandState;
  garden: GardenPatch;
  pond: Pond;
  hideSpots: HideSpot[];
  trees: FeltTree[];
  fencePosts: FencePost[];
  veggies: VeggieProp[];
  dustMotes: DustMote[];
  patrolWaypoints: Vec2[];
  cow: CowState;
  farmer: FarmerState;
  villagers: VillagerState[];
  tin: TinState;
  cap: CapState;
  particles: Particle[];
  todos: TodoProgress;
  smokeTimer: number;
  startledFarmerOnce: boolean;
  caughtTimer: number;
  caughtCount: number;
  caughtReason: string | null;
}
