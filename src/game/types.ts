export interface Vec2 {
  x: number;
  y: number;
}

export type LevelId = 1 | 2 | 3 | 4 | 5;

export type HideSpotKind = 'hay' | 'heather' | 'rope' | 'topiary' | 'cloud';

export type AngusDisguise = 'none' | 'missus' | 'nessie' | 'royal' | 'aviator';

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
  kind: 'pine' | 'birch' | 'hedge' | 'cloudPillar';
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

  /** Shared interactive centerpiece state for Levels 2, 3, 4, and 5 */
export interface LevelGadgetState {
  // Interactive landmark (L3 Caber Log, L4 Brass Dinner Gong, L5 Giant Brass Foghorn)
  x: number;
  y: number;
  wobble: number;
  activated: boolean;
  // Costume pickup station (L3 Souvenir Stall, L4 Royal Hamper, L5 Aviator Chest)
  costumeX: number;
  costumeY: number;
  costumeTaken: boolean;
  // Finale performance zone / Target pad (L2 Judge Carpet, L3 Loch Pier Tip, L4 Velvet Throne, L5 Sky Launch Ramp)
  finaleX: number;
  finaleY: number;
  finalePerformed: boolean;
  // Level 5 comedic airship deck tilt impulse
  deckTilt: number;
  deckTiltVel: number;
}

export interface GardenPatch {
  x: number;
  y: number;
  w: number;
  h: number;
}

export type VeggieKind = 'turnip' | 'cabbage' | 'pumpkin' | 'thermos' | 'teapot' | 'sandbag';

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
  disguise: AngusDisguise;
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

export type VillagerRole =
  | 'piper'
  | 'baker'
  | 'elder'
  | 'fairgoer'
  | 'kid'
  | 'tourist'
  | 'guard'
  | 'corgi'
  | 'clocksheep';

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
  // Unique level-mechanic states per villager
  ruffled?: boolean;        // Level 2: Fairgoer ruffled by Moo
  fooledByNessie?: boolean; // Level 3: Tourist photobombed by Nessie Angus
  followingCow?: boolean;   // Level 4: Royal Corgi following Angus to Throne Carpet
  onRedCarpet?: boolean;    // Level 4: Royal Corgi settled on Velvet Throne Carpet
  woundUp?: boolean;        // Level 5: Clockwork Sheep turbo-wound!
  patrolTargetX?: number;   // Level 4: Royal Guard patrol endpoint X
  patrolTargetY?: number;   // Level 4: Royal Guard patrol endpoint Y
  patrolReturning?: boolean;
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
  inPond?: boolean;
  bobPhase?: number;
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
  // Level 1 (Cottage Yard — Classic Stealth Tutorial)
  knockCap: boolean;
  pullSweater: boolean;
  turnipsInPond: number;
  dunkShortbread: boolean;
  finaleUnlocked: boolean;
  wearDisguise: boolean;
  getGateKey: boolean;
  unlockGate: boolean;
  // Level 2 (Highland Village Fair — Festival Sabotage)
  crashBandstand: boolean;
  fairgoersRuffled: number;
  pumpkinOnTable: boolean;
  judgeHatInFountain: boolean;
  dunkBerryPie: boolean;
  // Level 3 (Loch Woolness Pier — Highland Games & Nessie Photobombing)
  toppleCaber: boolean;
  ambushCaptain: boolean;
  touristsFooled: number;
  dunkHaggisTrophy: boolean;
  wearNessie: boolean;
  nessieHoax: boolean;
  // Level 4 (Castle McFluff — Topiary Statue Stealth & Corgi Herding)
  ringGong: boolean;
  corgisOnCarpet: number;
  fooledGuardAsStatue: boolean;
  knockLadyWig: boolean;
  wearRoyal: boolean;
  royalMoo: boolean;
  // Level 5 (The Grand Tartan Airship — Tilt Physics & Clockwork Sheep)
  blastFoghorn: boolean;
  clockSheepWound: number;
  sandbagsDropped: number;
  launchMegaShortbread: boolean;
  wearAviator: boolean;
  skyFinale: boolean;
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
  gadget: LevelGadgetState;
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
