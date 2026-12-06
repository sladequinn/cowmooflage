import { soundEngine } from '../audio/soundEngine';
import type {
  CowSkin,
  DustMote,
  FencePost,
  InputState,
  LevelId,
  Particle,
  SkyBalloon,
  SkyRing,
  TodoProgress,
  VeggieProp,
  VillagerState,
  WorldState,
} from './types';

export const WORLD_W = 2100;
export const WORLD_H = 1400;

// Strict inner boundary matching the 3D dry-stone perimeter wall
export const WALL_MIN_X = 128;
export const WALL_MAX_X = WORLD_W - 128;
export const WALL_MIN_Y = 148;
export const WALL_MAX_Y = WORLD_H - 118;

const MAX_PROP_HORIZ_SPEED = 320;
const MAX_PROP_VERT_SPEED = 225;

/** Shortest-angle interpolation for silky 360-degree 3D turning */
function dampAngle(current: number, target: number, lambda: number, dt: number): number {
  let diff = target - current;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  return current + diff * (1 - Math.exp(-lambda * dt));
}

export function createInitialTodos(level: LevelId): TodoProgress {
  return {
    level,
    cowmouflage: false,
    knockCap: false,
    pullSweater: false,
    turnipsInPond: 0,
    dunkShortbread: false,
    finaleUnlocked: false,
    wearDisguise: false,
    getGateKey: false,
    unlockGate: false,
    // Level 2 — Village Fair Festival Sabotage
    crashBandstand: false,
    fairgoersRuffled: 0,
    pumpkinOnTable: false,
    judgeHatInFountain: false,
    dunkBerryPie: false,
    // Level 3 — Loch Woolness Highland Games & Nessie Photobombing
    toppleCaber: false,
    ambushCaptain: false,
    touristsFooled: 0,
    dunkHaggisTrophy: false,
    wearNessie: false,
    nessieHoax: false,
    // Level 4 — Castle McFluff Statue Stealth & Corgi Herding
    ringGong: false,
    corgisOnCarpet: 0,
    fooledGuardAsStatue: false,
    knockLadyWig: false,
    wearRoyal: false,
    royalMoo: false,
    // Level 5 — Tartan Airship Tilt Physics & Clockwork Sheep
    blastFoghorn: false,
    clockSheepWound: 0,
    sandbagsDropped: 0,
    launchMegaShortbread: false,
    wearAviator: false,
    skyFinale: false,
    // Level 6 — Sky Highlands (Flying Cow Over the Moon!)
    skyRingsPassed: 0,
    balloonsBumped: 0,
    ambushSkyBaron: false,
    ringSkyBell: false,
    moonLeapFinale: false,
  };
}

function createDefaultGadget(): WorldState['gadget'] {
  return {
    x: 0,
    y: 0,
    wobble: 0,
    activated: false,
    costumeX: 0,
    costumeY: 0,
    costumeTaken: false,
    finaleX: 0,
    finaleY: 0,
    finalePerformed: false,
    deckTilt: 0,
    deckTiltVel: 0,
  };
}

export function createInitialWorld(
  started = false,
  level: LevelId = 1,
  hardMode = false,
  cowSkin: CowSkin = 'classic',
  thistleAlreadyFound = false
): WorldState {
  const dustMotes: DustMote[] = [];
  for (let i = 0; i < 48; i++) {
    dustMotes.push({
      x: Math.random() * WORLD_W,
      y: Math.random() * WORLD_H,
      size: 1.8 + Math.random() * 2.4,
      vx: 8 + Math.random() * 14,
      vy: -5 + Math.random() * 10,
      alpha: 0.35 + Math.random() * 0.45,
      phase: Math.random() * Math.PI * 2,
    });
  }

  let world: WorldState;
  if (level === 2) {
    world = createLevel2World(started, dustMotes);
  } else if (level === 3) {
    world = createLevel3World(started, dustMotes);
  } else if (level === 4) {
    world = createLevel4World(started, dustMotes);
  } else if (level === 5) {
    world = createLevel5World(started, dustMotes);
  } else if (level === 6) {
    world = createLevel6World(started, dustMotes);
  } else {
    world = createLevel1World(started, dustMotes);
  }

  world.hardMode = hardMode;
  world.cowSkin = cowSkin;
  world.goldenThistle.collected = thistleAlreadyFound;
  return world;
}

function createLevel1World(started: boolean, dustMotes: DustMote[]): WorldState {

  // ── LEVEL 1: THE SCOTTISH COTTAGE YARD ─────────────────────────────────────
  const cottage = {
    x: 255,
    y: 205,
    w: 236,
    h: 140,
    porchY: 345,
    porchH: 64,
    doorOpen: 0,
  };

  const clothesline = {
    leftX: 1155,
    rightX: 1495,
    y: 355,
    sway: 0,
    sweaterHanging: true,
    sweaterX: 1275,
    sweaterY: 355,
    sweaterZ: 52,
    sweaterVx: 0,
    sweaterVy: 0,
    sweaterVz: 0,
    sweaterRot: 0,
    sweaterVrot: 0,
    pulledOnce: false,
    dressHanging: true,
  };

  const garden = {
    x: 375,
    y: 880,
    w: 440,
    h: 265,
  };

  const pond = {
    x: 1615,
    y: 935,
    rx: 205,
    ry: 155,
    dock: {
      x: 1332,
      y: 898,
      w: 126,
      h: 74,
    },
  };

  const gate = {
    x: WALL_MAX_X,
    y: 660,
    unlocked: false,
    openProgress: 0,
    hintTimer: 0,
    enteredNextLevel: false,
  };

  const key = {
    visible: false,
    carriedByCow: false,
    x: cottage.x + cottage.w * 0.5,
    y: cottage.porchY + 46,
    z: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    rot: 0,
    vrot: 0,
  };

  const hideSpots = [
    { id: 'hay-1', kind: 'hay' as const, x: 565, y: 472, rx: 48, ry: 27, wobble: 0 },
    { id: 'heather-1', kind: 'heather' as const, x: 765, y: 360, rx: 50, ry: 29, wobble: 0 },
    { id: 'hay-2', kind: 'hay' as const, x: 965, y: 585, rx: 48, ry: 27, wobble: 0 },
    { id: 'heather-2', kind: 'heather' as const, x: 875, y: 760, rx: 50, ry: 29, wobble: 0 },
    { id: 'heather-3', kind: 'heather' as const, x: 1120, y: 458, rx: 48, ry: 28, wobble: 0 },
    { id: 'hay-3', kind: 'hay' as const, x: 1555, y: 438, rx: 48, ry: 27, wobble: 0 },
    { id: 'hay-4', kind: 'hay' as const, x: 305, y: 805, rx: 46, ry: 26, wobble: 0 },
    { id: 'heather-4', kind: 'heather' as const, x: 892, y: 1095, rx: 50, ry: 29, wobble: 0 },
    { id: 'hay-5', kind: 'hay' as const, x: 1255, y: 745, rx: 48, ry: 27, wobble: 0 },
    { id: 'heather-5', kind: 'heather' as const, x: 1415, y: 618, rx: 50, ry: 29, wobble: 0 },
    { id: 'hay-6', kind: 'hay' as const, x: 1205, y: 1125, rx: 46, ry: 26, wobble: 0 },
  ];

  const trees = [
    { id: 't1', x: 165, y: 245, scale: 1.12, kind: 'pine' as const, phase: 0.4, shiver: 0 },
    { id: 't2', x: 195, y: 455, scale: 0.96, kind: 'birch' as const, phase: 1.2, shiver: 0 },
    { id: 't3', x: 655, y: 210, scale: 1.08, kind: 'pine' as const, phase: 2.0, shiver: 0 },
    { id: 't4', x: 965, y: 200, scale: 1.0, kind: 'birch' as const, phase: 2.9, shiver: 0 },
    { id: 't5', x: 1685, y: 220, scale: 1.12, kind: 'pine' as const, phase: 3.5, shiver: 0 },
    { id: 't6', x: 1875, y: 365, scale: 1.04, kind: 'birch' as const, phase: 0.9, shiver: 0 },
    { id: 't7', x: 1895, y: 500, scale: 1.02, kind: 'pine' as const, phase: 4.1, shiver: 0 },
    { id: 't8', x: 1910, y: 1175, scale: 1.06, kind: 'pine' as const, phase: 1.8, shiver: 0 },
    { id: 't9', x: 1465, y: 1235, scale: 0.98, kind: 'birch' as const, phase: 5.0, shiver: 0 },
    { id: 't10', x: 1050, y: 1230, scale: 1.08, kind: 'pine' as const, phase: 2.5, shiver: 0 },
    { id: 't11', x: 195, y: 1175, scale: 1.04, kind: 'pine' as const, phase: 3.8, shiver: 0 },
    { id: 't12', x: 175, y: 745, scale: 1.0, kind: 'birch' as const, phase: 1.4, shiver: 0 },
    { id: 't13', x: 750, y: 630, scale: 0.94, kind: 'birch' as const, phase: 0.6, shiver: 0 },
    { id: 't14', x: 1685, y: 515, scale: 0.96, kind: 'pine' as const, phase: 4.7, shiver: 0 },
  ];

  const fencePosts: FencePost[] = [];
  for (let x = 550; x <= 1110; x += 80) {
    fencePosts.push({ x, y: 174, hasNextRail: x < 1110, nextX: x + 80, nextY: 174 });
  }
  for (let x = 370; x <= 820; x += 90) {
    fencePosts.push({ x, y: 866, hasNextRail: x < 820 && x !== 550, nextX: x + 90, nextY: 866 });
  }
  for (let y = 945; y <= 1155; y += 70) {
    fencePosts.push({ x: 370, y, hasNextRail: y < 1155, nextX: 370, nextY: y + 70 });
  }

  const veggies: VeggieProp[] = [
    { id: 'turnip-1', kind: 'turnip', x: 460, y: 948, z: 0, vx: 0, vy: 0, vz: 0, rot: -0.1, vrot: 0, inPond: false, bobPhase: 0 },
    { id: 'turnip-2', kind: 'turnip', x: 570, y: 958, z: 0, vx: 0, vy: 0, vz: 0, rot: 0.14, vrot: 0, inPond: false, bobPhase: 1.1 },
    { id: 'turnip-3', kind: 'turnip', x: 700, y: 945, z: 0, vx: 0, vy: 0, vz: 0, rot: -0.08, vrot: 0, inPond: false, bobPhase: 2.2 },
    { id: 'turnip-4', kind: 'turnip', x: 530, y: 1060, z: 0, vx: 0, vy: 0, vz: 0, rot: 0.12, vrot: 0, inPond: false, bobPhase: 3.3 },
    { id: 'turnip-5', kind: 'turnip', x: 680, y: 1066, z: 0, vx: 0, vy: 0, vz: 0, rot: -0.15, vrot: 0, inPond: false, bobPhase: 4.4 },
    { id: 'cabbage-1', kind: 'cabbage', x: 442, y: 1064, z: 0, vx: 0, vy: 0, vz: 0, rot: 0.05, vrot: 0, inPond: false, bobPhase: 0.6 },
    { id: 'cabbage-2', kind: 'cabbage', x: 758, y: 1012, z: 0, vx: 0, vy: 0, vz: 0, rot: -0.09, vrot: 0, inPond: false, bobPhase: 1.9 },
    { id: 'cabbage-3', kind: 'cabbage', x: 610, y: 1012, z: 0, vx: 0, vy: 0, vz: 0, rot: 0.08, vrot: 0, inPond: false, bobPhase: 3.1 },
  ];

  const patrolWaypoints = [
    { x: 615, y: 412 },
    { x: 1055, y: 418 },
    { x: 1335, y: 485 },
    { x: 1310, y: 780 },
    { x: 1055, y: 970 },
    { x: 680, y: 785 },
  ];

  const farmerStart = { x: 615, y: 412 };

  return {
    level: 1,
    width: WORLD_W,
    height: WORLD_H,
    time: 0,
    elapsedPlayTime: 0,
    started,
    victory: false,
    victoryTime: null,
    screenShake: 0,
    cottage,
    clothesline,
    gate,
    key,
    bandstand: { x: 0, y: 0, drumWobble: 0, crashedOnce: false },
    gadget: createDefaultGadget(),
    garden,
    pond,
    hideSpots,
    trees,
    fencePosts,
    veggies,
    dustMotes,
    patrolWaypoints,
    cow: {
      x: 425,
      y: 515,
      vx: 0,
      vy: 0,
      facing: 1,
      yaw: 0,
      moveDirX: 1,
      moveDirY: 0,
      visualFlip: 1,
      walkCycle: 0,
      stepTimer: 0,
      stillTime: 0,
      mooTimer: 0,
      mooCooldown: 0,
      chargeTimer: 0,
      chargeCooldown: 0,
      chargeDirX: 1,
      chargeDirY: 0,
      cowmouflaged: false,
      hideKind: null,
      hideSpotId: null,
      shooPushTimer: 0,
      disguisedAsMissus: false,
      disguise: 'none',
      hasGateKey: false,
      flightZ: 0,
      mooCharge: 0,
      megaMooTimer: 0,
    },
    farmer: {
      x: farmerStart.x,
      y: farmerStart.y,
      vx: 0,
      vy: 0,
      facing: 1,
      yaw: 0,
      visualFlip: 1,
      lookAngle: 0,
      mode: 'PATROL',
      modeTimer: 0,
      fixTimer: 0,
      annoyedTimer: 0,
      waypointIndex: 1,
      walkCycle: 0,
      stepTimer: 0,
      jumpZ: 0,
      jumpVz: 0,
      hasTin: true,
      hasCap: true,
      insideCottage: false,
      peekTimer: 0,
      sweatTimer: 0,
      calloutText: null,
      calloutTimer: 0,
      dismayedOnce: false,
      suspicion: 0,
      suspicionPlucked: false,
    },
    tin: {
      x: farmerStart.x + 20,
      y: farmerStart.y,
      z: 26,
      vx: 0,
      vy: 0,
      vz: 0,
      rot: 0,
      vrot: 0,
      heldByFarmer: true,
      inPond: false,
      bobPhase: 0,
    },
    cap: {
      x: farmerStart.x,
      y: farmerStart.y,
      z: 54,
      vx: 0,
      vy: 0,
      vz: 0,
      rot: 0,
      vrot: 0,
      wornByFarmer: true,
      knockedOnce: false,
    },
    particles: [],
    villagers: [],
    todos: createInitialTodos(1),
    smokeTimer: 0,
    startledFarmerOnce: false,
    caughtTimer: 0,
    caughtCount: 0,
    caughtReason: null,
    transitionMode: 'none',
    transitionTimer: 0,
    transitionTriggeredNext: false,
    hardMode: false,
    cowSkin: 'classic',
    skyRings: [],
    skyBalloons: [],
    hitStopTimer: 0,
    goldenThistle: { x: 245, y: 1185, z: 0, collected: false, bobPhase: 0.4 },
    peekOverview: false,
    biplaneSmokeTimer: 0,
  };
}

function makeVillager(
  id: string,
  name: string,
  role: VillagerState['role'],
  x: number,
  y: number,
  scale = 0.95,
  extra: Partial<VillagerState> = {}
): VillagerState {
  return {
    id,
    name,
    role,
    x,
    y,
    homeX: x,
    homeY: y,
    vx: 0,
    vy: 0,
    yaw: Math.random() * Math.PI * 2,
    walkCycle: 0,
    jumpZ: 0,
    jumpVz: 0,
    wanderAngle: Math.random() * Math.PI * 2,
    wanderTimer: 1.4 + Math.random() * 1.6,
    panicTimer: 0,
    cheerTimer: 0,
    alertCooldown: 0,
    calloutText: null,
    calloutTimer: 0,
    scale,
    ...extra,
  };
}

function createLevel2Villagers(): VillagerState[] {
  return [
    makeVillager('v-piper', 'Pip the Piper', 'piper', 1245, 345, 0.98, { yaw: Math.PI * 0.6 }),
    makeVillager('v-baker', 'Mairi the Baker', 'baker', 1485, 725, 0.94, { yaw: Math.PI }),
    makeVillager('v-elder', 'Old Hamish', 'elder', 815, 895, 0.96, { yaw: -0.4 }),
    makeVillager('v-fairgoer', 'Fiona', 'fairgoer', 685, 575, 0.94, { yaw: 0.4 }),
    makeVillager('v-kid', 'Wee Rory', 'kid', 1275, 920, 0.74, { yaw: -1.1 }),
  ];
}

/** LEVEL 2: THE HIGHLAND VILLAGE FAIR — RADIAL TOWN SQUARE & FESTIVAL SABOTAGE */
function createLevel2World(started: boolean, dustMotes: DustMote[]): WorldState {
  // Judge's Ribbon Table on the West flank!
  const cottage = {
    x: 245,
    y: 430,
    w: 192,
    h: 84,
    porchY: 514,
    porchH: 30,
    doorOpen: 0,
  };

  const clothesline = {
    leftX: 0,
    rightX: 0,
    y: 0,
    sway: 0,
    sweaterHanging: false,
    sweaterX: 0,
    sweaterY: 0,
    sweaterZ: 0,
    sweaterVx: 0,
    sweaterVy: 0,
    sweaterVz: 0,
    sweaterRot: 0,
    sweaterVrot: 0,
    pulledOnce: true,
    dressHanging: false,
  };

  // East Giant Pumpkin Market Stall & Weigh-In Patch
  const garden = {
    x: 1525,
    y: 560,
    w: 365,
    h: 270,
  };

  // Grand Stone Wishing Fountain dead CENTER of the village square!
  const pond = {
    x: 1050,
    y: 700,
    rx: 150,
    ry: 150,
    dock: { x: -500, y: -500, w: 0, h: 0 },
  };

  // North Village Bandstand overlooking the central fountain
  const bandstand = {
    x: 1050,
    y: 265,
    drumWobble: 0,
    crashedOnce: false,
  };

  // Judge's Prize Pumpkin Target Carpet right in front of the West Judge Table!
  const gadget: WorldState['gadget'] = {
    ...createDefaultGadget(),
    finaleX: 505,
    finaleY: 515,
  };

  const hideSpots = [
    { id: 'l2-hay-1', kind: 'hay' as const, x: 755, y: 360, rx: 48, ry: 27, wobble: 0 },
    { id: 'l2-heather-1', kind: 'heather' as const, x: 1355, y: 365, rx: 50, ry: 29, wobble: 0 },
    { id: 'l2-hay-2', kind: 'hay' as const, x: 645, y: 745, rx: 48, ry: 27, wobble: 0 },
    { id: 'l2-heather-2', kind: 'heather' as const, x: 1410, y: 895, rx: 50, ry: 29, wobble: 0 },
    { id: 'l2-hay-3', kind: 'hay' as const, x: 845, y: 1055, rx: 48, ry: 27, wobble: 0 },
    { id: 'l2-heather-3', kind: 'heather' as const, x: 1265, y: 1055, rx: 50, ry: 29, wobble: 0 },
    { id: 'l2-hay-4', kind: 'hay' as const, x: 1455, y: 525, rx: 46, ry: 26, wobble: 0 },
  ];

  const trees = [
    { id: 'lt1', x: 205, y: 235, scale: 1.08, kind: 'birch' as const, phase: 0.4, shiver: 0 },
    { id: 'lt2', x: 565, y: 215, scale: 1.0, kind: 'pine' as const, phase: 1.3, shiver: 0 },
    { id: 'lt3', x: 1545, y: 215, scale: 1.04, kind: 'birch' as const, phase: 2.2, shiver: 0 },
    { id: 'lt4', x: 1895, y: 265, scale: 1.1, kind: 'pine' as const, phase: 3.1, shiver: 0 },
    { id: 'lt5', x: 1895, y: 1125, scale: 1.06, kind: 'pine' as const, phase: 1.9, shiver: 0 },
    { id: 'lt6', x: 1545, y: 1215, scale: 1.02, kind: 'birch' as const, phase: 4.5, shiver: 0 },
    { id: 'lt7', x: 555, y: 1205, scale: 1.0, kind: 'birch' as const, phase: 2.8, shiver: 0 },
    { id: 'lt8', x: 215, y: 1125, scale: 1.04, kind: 'pine' as const, phase: 3.4, shiver: 0 },
  ];

  // ONE Colossal Giant Prize Pumpkin on the East Market Patch — slowly roll it onto the West Judge Carpet!
  const veggies: VeggieProp[] = [
    {
      id: 'pump-giant',
      kind: 'pumpkin',
      giant: true,
      x: 1680,
      y: 695,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      rot: 0,
      vrot: 0,
      rollAngle: 0,
      rollHeading: Math.PI,
      inPond: false,
      bobPhase: 0,
    },
    { id: 'l2-cab-1', kind: 'cabbage', x: 1825, y: 625, z: 0, vx: 0, vy: 0, vz: 0, rot: 0.04, vrot: 0, inPond: false, bobPhase: 0.7 },
    { id: 'l2-cab-2', kind: 'cabbage', x: 1825, y: 765, z: 0, vx: 0, vy: 0, vz: 0, rot: -0.08, vrot: 0, inPond: false, bobPhase: 1.9 },
  ];

  // Square Promenade looping all the way around the Central Wishing Fountain!
  const patrolWaypoints = [
    { x: 670, y: 455 },
    { x: 1050, y: 445 },
    { x: 1415, y: 465 },
    { x: 1425, y: 940 },
    { x: 1050, y: 960 },
    { x: 675, y: 940 },
  ];

  const judgeStart = { x: 1050, y: 445 };

  return {
    level: 2,
    width: WORLD_W,
    height: WORLD_H,
    time: 0,
    elapsedPlayTime: 0,
    started,
    victory: false,
    victoryTime: null,
    screenShake: 0,
    cottage,
    clothesline,
    // Locked East Loch Trail Exit Gate — swings open once all 5 Fair tasks are complete!
    gate: { x: WALL_MAX_X, y: 965, unlocked: false, openProgress: 0, hintTimer: 0, enteredNextLevel: false },
    key: { visible: false, carriedByCow: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, rot: 0, vrot: 0 },
    bandstand,
    gadget,
    garden,
    pond,
    hideSpots,
    trees,
    fencePosts: [],
    veggies,
    dustMotes,
    patrolWaypoints,
    cow: {
      x: 1050,
      y: 1140,
      vx: 0,
      vy: 0,
      facing: 1,
      yaw: -Math.PI * 0.5,
      moveDirX: 0,
      moveDirY: -1,
      visualFlip: 1,
      walkCycle: 0,
      stepTimer: 0,
      stillTime: 0,
      mooTimer: 0,
      mooCooldown: 0,
      chargeTimer: 0,
      chargeCooldown: 0,
      chargeDirX: 0,
      chargeDirY: -1,
      cowmouflaged: false,
      hideKind: null,
      hideSpotId: null,
      shooPushTimer: 0,
      disguisedAsMissus: true, // Arrives at the Village Fair proudly wearing Mrs. McWool's bonnet!
      disguise: 'missus',
      hasGateKey: false,
      flightZ: 0,
      mooCharge: 0,
      megaMooTimer: 0,
    },
    farmer: {
      x: judgeStart.x,
      y: judgeStart.y,
      vx: 0,
      vy: 0,
      facing: 1,
      yaw: 0,
      visualFlip: 1,
      lookAngle: 0,
      mode: 'PATROL',
      modeTimer: 0,
      fixTimer: 0,
      annoyedTimer: 0,
      waypointIndex: 2,
      walkCycle: 0,
      stepTimer: 0,
      jumpZ: 0,
      jumpVz: 0,
      hasTin: true,
      hasCap: true,
      insideCottage: false,
      peekTimer: 0,
      sweatTimer: 0,
      calloutText: 'Welcome to the Fair Square!',
      calloutTimer: 2.3,
      dismayedOnce: false,
      suspicion: 0,
      suspicionPlucked: false,
    },
    tin: {
      x: judgeStart.x + 20,
      y: judgeStart.y,
      z: 26,
      vx: 0,
      vy: 0,
      vz: 0,
      rot: 0,
      vrot: 0,
      heldByFarmer: true,
      inPond: false,
      bobPhase: 0,
    },
    cap: {
      x: judgeStart.x,
      y: judgeStart.y,
      z: 56,
      vx: 0,
      vy: 0,
      vz: 0,
      rot: 0,
      vrot: 0,
      wornByFarmer: true,
      knockedOnce: false,
      inPond: false,
      bobPhase: 0,
    },
    particles: [],
    villagers: createLevel2Villagers(),
    todos: createInitialTodos(2),
    smokeTimer: 0,
    startledFarmerOnce: false,
    caughtTimer: 0,
    caughtCount: 0,
    caughtReason: null,
    transitionMode: 'none',
    transitionTimer: 0,
    transitionTriggeredNext: false,
    hardMode: false,
    cowSkin: 'classic',
    skyRings: [],
    skyBalloons: [],
    hitStopTimer: 0,
    goldenThistle: { x: 1845, y: 245, z: 0, collected: false, bobPhase: 1.1 },
    peekOverview: false,
    biplaneSmokeTimer: 0,
  };
}

/** LEVEL 3: LOCH WOOLNESS PIER & HIGHLAND GAMES — COASTAL WATERFRONT & NESSIE PHOTOBOMBING */
function createLevel3World(started: boolean, dustMotes: DustMote[]): WorldState {
  // Small Harbor Ticket Table on the far SW
  const cottage = {
    x: 245,
    y: 1065,
    w: 185,
    h: 82,
    porchY: 1147,
    porchH: 24,
    doorOpen: 0,
  };
  // Lakeside Tartan Picnic Blanket (SW)
  const garden = { x: 465, y: 970, w: 360, h: 200 };

  // Massive Misty Loch Woolness Shoreline along the ENTIRE EAST FLANK + Long Wooden Pier!
  const pond = {
    x: 1735,
    y: 720,
    rx: 280,
    ry: 455,
    dock: { x: 1220, y: 678, w: 275, h: 86 },
  };

  const gadget: WorldState['gadget'] = {
    x: 475, // NW Highland Games Caber Toss Ring
    y: 315,
    wobble: 0,
    activated: false,
    costumeX: 980, // North-Center Nessie Souvenir Kiosk (available immediately!)
    costumeY: 270,
    costumeTaken: false,
    finaleX: 1445, // Tip of the Long Wooden Pier over Loch Woolness!
    finaleY: 720,
    finalePerformed: false,
    deckTilt: 0,
    deckTiltVel: 0,
  };

  const hideSpots = [
    { id: 'l3-rope-1', kind: 'rope' as const, x: 755, y: 445, rx: 48, ry: 28, wobble: 0 },
    { id: 'l3-heather-1', kind: 'heather' as const, x: 1145, y: 410, rx: 50, ry: 29, wobble: 0 },
    { id: 'l3-rope-pier', kind: 'rope' as const, x: 1155, y: 620, rx: 46, ry: 27, wobble: 0 },
    { id: 'l3-rope-2', kind: 'rope' as const, x: 895, y: 715, rx: 48, ry: 28, wobble: 0 },
    { id: 'l3-heather-2', kind: 'heather' as const, x: 1175, y: 855, rx: 50, ry: 29, wobble: 0 },
    { id: 'l3-rope-3', kind: 'rope' as const, x: 645, y: 845, rx: 48, ry: 28, wobble: 0 },
    { id: 'l3-heather-3', kind: 'heather' as const, x: 1035, y: 1075, rx: 50, ry: 29, wobble: 0 },
    { id: 'l3-rope-4', kind: 'rope' as const, x: 355, y: 515, rx: 46, ry: 27, wobble: 0 },
  ];

  const trees = [
    { id: 'l3t1', x: 195, y: 235, scale: 1.12, kind: 'pine' as const, phase: 0.3, shiver: 0 },
    { id: 'l3t2', x: 205, y: 440, scale: 0.98, kind: 'pine' as const, phase: 1.1, shiver: 0 },
    { id: 'l3t3', x: 745, y: 205, scale: 1.05, kind: 'birch' as const, phase: 2.1, shiver: 0 },
    { id: 'l3t4', x: 1295, y: 215, scale: 1.1, kind: 'pine' as const, phase: 3.2, shiver: 0 },
    { id: 'l3t5', x: 1245, y: 1205, scale: 1.04, kind: 'birch' as const, phase: 4.1, shiver: 0 },
    { id: 'l3t6', x: 205, y: 920, scale: 1.05, kind: 'pine' as const, phase: 3.5, shiver: 0 },
  ];

  // Fun picnic tartan thermoses as bonus bowling props along the SW picnic blanket
  const veggies: VeggieProp[] = [
    { id: 'therm-1', kind: 'thermos', x: 545, y: 1045, z: 0, vx: 0, vy: 0, vz: 0, rot: 0.1, vrot: 0, inPond: false, bobPhase: 0.2 },
    { id: 'therm-2', kind: 'thermos', x: 645, y: 1035, z: 0, vx: 0, vy: 0, vz: 0, rot: -0.1, vrot: 0, inPond: false, bobPhase: 1.1 },
    { id: 'therm-3', kind: 'thermos', x: 745, y: 1060, z: 0, vx: 0, vy: 0, vz: 0, rot: 0.15, vrot: 0, inPond: false, bobPhase: 2.0 },
  ];

  // Waterfront Promenade Loop hugging the Loch shore & Pier entrance
  const patrolWaypoints = [
    { x: 640, y: 495 },
    { x: 1125, y: 475 },
    { x: 1185, y: 720 },
    { x: 1125, y: 965 },
    { x: 665, y: 925 },
    { x: 555, y: 700 },
  ];

  const start = { x: 1125, y: 475 };

  // 4 Camera-toting Loch Tourists to photobomb in Nessie Disguise + Piper Lachlan!
  const villagers: VillagerState[] = [
    makeVillager('l3-t1', 'Tourist Angie', 'tourist', 1125, 575, 0.94),
    makeVillager('l3-t2', 'Tourist Callum', 'tourist', 795, 865, 0.96),
    makeVillager('l3-t3', 'Tourist Dougie', 'tourist', 1155, 920, 0.95),
    makeVillager('l3-t4', 'Wee Tourist Isla', 'tourist', 705, 535, 0.78),
    makeVillager('l3-p1', 'Piper Lachlan', 'piper', 630, 345, 0.98),
  ];

  return {
    level: 3,
    width: WORLD_W,
    height: WORLD_H,
    time: 0,
    elapsedPlayTime: 0,
    started,
    victory: false,
    victoryTime: null,
    screenShake: 0,
    cottage,
    clothesline: {
      leftX: 0, rightX: 0, y: 0, sway: 0, sweaterHanging: false,
      sweaterX: 0, sweaterY: 0, sweaterZ: 0, sweaterVx: 0, sweaterVy: 0, sweaterVz: 0,
      sweaterRot: 0, sweaterVrot: 0, pulledOnce: true, dressHanging: false,
    },
    // Locked South Castle Road Exit Gate — swings open once Loch Woolness Hoax is complete!
    gate: { x: 920, y: WALL_MAX_Y, unlocked: false, openProgress: 0, hintTimer: 0, enteredNextLevel: false },
    key: { visible: false, carriedByCow: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, rot: 0, vrot: 0 },
    bandstand: { x: 0, y: 0, drumWobble: 0, crashedOnce: false },
    gadget,
    garden,
    pond,
    hideSpots,
    trees,
    fencePosts: [],
    veggies,
    dustMotes,
    patrolWaypoints,
    cow: {
      x: 310, y: 690, vx: 0, vy: 0, facing: 1, yaw: 0, moveDirX: 1, moveDirY: 0, visualFlip: 1,
      walkCycle: 0, stepTimer: 0, stillTime: 0, mooTimer: 0, mooCooldown: 0, chargeTimer: 0,
      chargeCooldown: 0, chargeDirX: 1, chargeDirY: 0, cowmouflaged: false, hideKind: null,
      hideSpotId: null, shooPushTimer: 0, disguisedAsMissus: false, disguise: 'none', hasGateKey: false,
      flightZ: 0, mooCharge: 0, megaMooTimer: 0,
    },
    farmer: {
      x: start.x, y: start.y, vx: 0, vy: 0, facing: -1, yaw: Math.PI, visualFlip: -1, lookAngle: Math.PI,
      mode: 'PATROL', modeTimer: 0, fixTimer: 0, annoyedTimer: 0, waypointIndex: 2, walkCycle: 0,
      stepTimer: 0, jumpZ: 0, jumpVz: 0, hasTin: true, hasCap: true, insideCottage: false,
      peekTimer: 0, sweatTimer: 0, calloutText: 'No monsters on MY loch!', calloutTimer: 2.5,
      dismayedOnce: false, suspicion: 0, suspicionPlucked: false,
    },
    tin: { x: start.x + 20, y: start.y, z: 26, vx: 0, vy: 0, vz: 0, rot: 0, vrot: 0, heldByFarmer: true, inPond: false, bobPhase: 0 },
    cap: { x: start.x, y: start.y, z: 56, vx: 0, vy: 0, vz: 0, rot: 0, vrot: 0, wornByFarmer: true, knockedOnce: false },
    particles: [],
    villagers,
    todos: createInitialTodos(3),
    smokeTimer: 0,
    startledFarmerOnce: false,
    caughtTimer: 0,
    caughtCount: 0,
    caughtReason: null,
    transitionMode: 'none',
    transitionTimer: 0,
    transitionTriggeredNext: false,
    hardMode: false,
    cowSkin: 'classic',
    skyRings: [],
    skyBalloons: [],
    hitStopTimer: 0,
    goldenThistle: { x: 265, y: 1170, z: 0, collected: false, bobPhase: 1.9 },
    peekOverview: false,
    biplaneSmokeTimer: 0,
  };
}

/** LEVEL 4: CASTLE MCFLUFF — SYMMETRICAL PALACE COURTYARD, TOPIARY STATUE STEALTH & CORGI HERDING */
function createLevel4World(started: boolean, dustMotes: DustMote[]): WorldState {
  // Towering Castle Gatehouse dead NORTH-CENTER!
  const cottage = {
    x: 935,
    y: 162,
    w: 230,
    h: 112,
    porchY: 274,
    porchH: 28,
    doorOpen: 0,
  };
  // West Wing Royal Tea Lawn
  const garden = { x: 255, y: 495, w: 300, h: 255 };
  // South-West Ornamental Castle Moat Basin
  const pond = {
    x: 345,
    y: 1075,
    rx: 155,
    ry: 130,
    dock: { x: 472, y: 1038, w: 92, h: 66 },
  };
  const gadget: WorldState['gadget'] = {
    x: 1685, // East Wing Brass Dinner Gong!
    y: 660,
    wobble: 0,
    activated: false,
    costumeX: 1625, // North-East Royal Wardrobe Hamper (gives Royal Immunity from Guards!)
    costumeY: 315,
    costumeTaken: false,
    finaleX: 1050, // Center Crimson Velvet Throne + Grand Red Carpet!
    finaleY: 445,
    finalePerformed: false,
    deckTilt: 0,
    deckTiltVel: 0,
  };

  // Symmetrical Royal Topiary Plinths flanking the Guards' patrol lanes so you can FREEZE as a statue!
  const hideSpots = [
    { id: 'l4-top-1', kind: 'topiary' as const, x: 675, y: 545, rx: 50, ry: 29, wobble: 0 },
    { id: 'l4-top-2', kind: 'topiary' as const, x: 1425, y: 545, rx: 50, ry: 29, wobble: 0 },
    { id: 'l4-top-3', kind: 'topiary' as const, x: 675, y: 865, rx: 50, ry: 29, wobble: 0 },
    { id: 'l4-top-4', kind: 'topiary' as const, x: 1425, y: 865, rx: 50, ry: 29, wobble: 0 },
    { id: 'l4-top-5', kind: 'topiary' as const, x: 1050, y: 895, rx: 50, ry: 29, wobble: 0 },
    { id: 'l4-heather-1', kind: 'heather' as const, x: 435, y: 345, rx: 50, ry: 29, wobble: 0 },
    { id: 'l4-heather-2', kind: 'heather' as const, x: 1685, y: 1015, rx: 50, ry: 29, wobble: 0 },
  ];

  const trees = [
    { id: 'l4t1', x: 215, y: 235, scale: 1.04, kind: 'hedge' as const, phase: 0.4, shiver: 0 },
    { id: 'l4t2', x: 635, y: 220, scale: 1.02, kind: 'hedge' as const, phase: 1.2, shiver: 0 },
    { id: 'l4t3', x: 1465, y: 220, scale: 1.02, kind: 'hedge' as const, phase: 2.1, shiver: 0 },
    { id: 'l4t4', x: 1885, y: 245, scale: 1.05, kind: 'hedge' as const, phase: 3.0, shiver: 0 },
    { id: 'l4t5', x: 1885, y: 1155, scale: 1.04, kind: 'hedge' as const, phase: 1.7, shiver: 0 },
    { id: 'l4t6', x: 1455, y: 1215, scale: 1.02, kind: 'hedge' as const, phase: 4.2, shiver: 0 },
    { id: 'l4t7', x: 645, y: 1215, scale: 1.02, kind: 'hedge' as const, phase: 3.6, shiver: 0 },
  ];

  // Delicate Royal Porcelain Teapots decorating the West Tea Lawn
  const veggies: VeggieProp[] = [
    { id: 'pot-1', kind: 'teapot', x: 340, y: 580, z: 0, vx: 0, vy: 0, vz: 0, rot: 0.1, vrot: 0, inPond: false, bobPhase: 0.1 },
    { id: 'pot-2', kind: 'teapot', x: 455, y: 575, z: 0, vx: 0, vy: 0, vz: 0, rot: -0.1, vrot: 0, inPond: false, bobPhase: 1.2 },
    { id: 'pot-3', kind: 'teapot', x: 395, y: 675, z: 0, vx: 0, vy: 0, vz: 0, rot: 0.12, vrot: 0, inPond: false, bobPhase: 2.4 },
  ];

  // Lady Pompous McFluff parades gracefully around the Palace Courtyard
  const patrolWaypoints = [
    { x: 585, y: 415 },
    { x: 1050, y: 595 },
    { x: 1515, y: 415 },
    { x: 1515, y: 985 },
    { x: 1050, y: 1015 },
    { x: 585, y: 985 },
  ];

  const start = { x: 585, y: 415 };

  // 2 Patrolling Royal Bearskin Guards (WITH VISION CONES!) + 3 Herdable Royal Corgis!
  const villagers: VillagerState[] = [
    makeVillager('l4-g1', 'Guard Fergus', 'guard', 795, 455, 1.02, {
      yaw: Math.PI * 0.5,
      patrolTargetX: 795,
      patrolTargetY: 945,
      patrolReturning: false,
    }),
    makeVillager('l4-g2', 'Guard Wallace', 'guard', 1305, 945, 1.02, {
      yaw: -Math.PI * 0.5,
      patrolTargetX: 1305,
      patrolTargetY: 455,
      patrolReturning: false,
    }),
    makeVillager('l4-c1', 'Sir Barksalot', 'corgi', 505, 785, 0.92),
    makeVillager('l4-c2', 'Duchess Biscuit', 'corgi', 1585, 845, 0.9),
    makeVillager('l4-c3', 'Lord Wiggles', 'corgi', 715, 1085, 0.88),
  ];

  return {
    level: 4,
    width: WORLD_W,
    height: WORLD_H,
    time: 0,
    elapsedPlayTime: 0,
    started,
    victory: false,
    victoryTime: null,
    screenShake: 0,
    cottage,
    clothesline: {
      leftX: 0, rightX: 0, y: 0, sway: 0, sweaterHanging: false,
      sweaterX: 0, sweaterY: 0, sweaterZ: 0, sweaterVx: 0, sweaterVy: 0, sweaterVz: 0,
      sweaterRot: 0, sweaterVrot: 0, pulledOnce: true, dressHanging: false,
    },
    gate: { x: 1050, y: WALL_MAX_Y, unlocked: true, openProgress: 1, hintTimer: 0, enteredNextLevel: false },
    key: { visible: false, carriedByCow: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, rot: 0, vrot: 0 },
    bandstand: { x: 0, y: 0, drumWobble: 0, crashedOnce: false },
    gadget,
    garden,
    pond,
    hideSpots,
    trees,
    fencePosts: [],
    veggies,
    dustMotes,
    patrolWaypoints,
    cow: {
      x: 1050, y: 1175, vx: 0, vy: 0, facing: 1, yaw: -Math.PI * 0.5, moveDirX: 0, moveDirY: -1, visualFlip: 1,
      walkCycle: 0, stepTimer: 0, stillTime: 0, mooTimer: 0, mooCooldown: 0, chargeTimer: 0,
      chargeCooldown: 0, chargeDirX: 0, chargeDirY: -1, cowmouflaged: false, hideKind: null,
      hideSpotId: null, shooPushTimer: 0, disguisedAsMissus: false, disguise: 'none', hasGateKey: false,
      flightZ: 0, mooCharge: 0, megaMooTimer: 0,
    },
    farmer: {
      x: start.x, y: start.y, vx: 0, vy: 0, facing: 1, yaw: 0, visualFlip: 1, lookAngle: 0,
      mode: 'PATROL', modeTimer: 0, fixTimer: 0, annoyedTimer: 0, waypointIndex: 1, walkCycle: 0,
      stepTimer: 0, jumpZ: 0, jumpVz: 0, hasTin: true, hasCap: true, insideCottage: false,
      peekTimer: 0, sweatTimer: 0, calloutText: 'Pinkies up! Keep out the riff-raff!', calloutTimer: 2.5,
      dismayedOnce: false, suspicion: 0, suspicionPlucked: false,
    },
    tin: { x: start.x + 20, y: start.y, z: 26, vx: 0, vy: 0, vz: 0, rot: 0, vrot: 0, heldByFarmer: true, inPond: false, bobPhase: 0 },
    cap: { x: start.x, y: start.y, z: 58, vx: 0, vy: 0, vz: 0, rot: 0, vrot: 0, wornByFarmer: true, knockedOnce: false },
    particles: [],
    villagers,
    todos: createInitialTodos(4),
    smokeTimer: 0,
    startledFarmerOnce: false,
    caughtTimer: 0,
    caughtCount: 0,
    caughtReason: null,
    transitionMode: 'none',
    transitionTimer: 0,
    transitionTriggeredNext: false,
    hardMode: false,
    cowSkin: 'classic',
    skyRings: [],
    skyBalloons: [],
    hitStopTimer: 0,
    goldenThistle: { x: 1790, y: 1120, z: 0, collected: false, bobPhase: 2.7 },
    peekOverview: false,
    biplaneSmokeTimer: 0,
  };
}

/** LEVEL 5: THE GRAND TARTAN AIRSHIP — EAST-WEST SKY DECK, TILT PHYSICS & CLOCKWORK SHEEP */
function createLevel5World(started: boolean, dustMotes: DustMote[]): WorldState {
  // Captain's Bridge Helm at the WEST STERN!
  const cottage = {
    x: 185,
    y: 612,
    w: 195,
    h: 175,
    porchY: 787,
    porchH: 20,
    doorOpen: 0,
  };
  // Cargo Hold mat tucked near the stern
  const garden = { x: 430, y: 585, w: 205, h: 230 };

  // Glowing Brass Sky Drop Hatch dead CENTER of the airship deck!
  const pond = {
    x: 1050,
    y: 700,
    rx: 146,
    ry: 146,
    dock: { x: -500, y: -500, w: 0, h: 0 },
  };

  const gadget: WorldState['gadget'] = {
    x: 1050, // North Mid-Deck Giant Brass Steam Foghorn!
    y: 265,
    wobble: 0,
    activated: false,
    costumeX: 525, // South-West Aviator Steamer Trunk
    costumeY: 1085,
    costumeTaken: false,
    finaleX: 1755, // Far EAST BOW Sky Launch Ramp pointing into the clouds!
    finaleY: 700,
    finalePerformed: false,
    deckTilt: 0,
    deckTiltVel: 0,
  };

  // Drifting Fluffy Wool-Cloud Cover mounds arranged symmetrically down the sky deck
  const hideSpots = [
    { id: 'l5-cl-1', kind: 'cloud' as const, x: 760, y: 390, rx: 50, ry: 29, wobble: 0 },
    { id: 'l5-cl-2', kind: 'cloud' as const, x: 1340, y: 390, rx: 50, ry: 29, wobble: 0 },
    { id: 'l5-cl-3', kind: 'cloud' as const, x: 760, y: 1010, rx: 50, ry: 29, wobble: 0 },
    { id: 'l5-cl-4', kind: 'cloud' as const, x: 1340, y: 1010, rx: 50, ry: 29, wobble: 0 },
    { id: 'l5-cl-5', kind: 'cloud' as const, x: 1495, y: 700, rx: 50, ry: 29, wobble: 0 },
    { id: 'l5-cl-6', kind: 'cloud' as const, x: 525, y: 375, rx: 48, ry: 28, wobble: 0 },
  ];

  const trees = [
    { id: 'l5t1', x: 245, y: 235, scale: 1.0, kind: 'cloudPillar' as const, phase: 0.4, shiver: 0 },
    { id: 'l5t2', x: 660, y: 215, scale: 1.0, kind: 'cloudPillar' as const, phase: 1.2, shiver: 0 },
    { id: 'l5t3', x: 1440, y: 215, scale: 1.0, kind: 'cloudPillar' as const, phase: 2.0, shiver: 0 },
    { id: 'l5t4', x: 1875, y: 245, scale: 1.02, kind: 'cloudPillar' as const, phase: 3.1, shiver: 0 },
    { id: 'l5t5', x: 1875, y: 1155, scale: 1.02, kind: 'cloudPillar' as const, phase: 1.6, shiver: 0 },
    { id: 'l5t6', x: 1050, y: 1215, scale: 1.0, kind: 'cloudPillar' as const, phase: 4.0, shiver: 0 },
    { id: 'l5t7', x: 245, y: 1155, scale: 1.0, kind: 'cloudPillar' as const, phase: 3.5, shiver: 0 },
  ];

  // Heavy Ballast Sandbags placed at the 4 deck quadrants — kick 3 down the CENTER Sky Hatch!
  const veggies: VeggieProp[] = [
    { id: 'bag-1', kind: 'sandbag', x: 685, y: 505, z: 0, vx: 0, vy: 0, vz: 0, rot: 0.1, vrot: 0, inPond: false, bobPhase: 0.2 },
    { id: 'bag-2', kind: 'sandbag', x: 685, y: 895, z: 0, vx: 0, vy: 0, vz: 0, rot: -0.1, vrot: 0, inPond: false, bobPhase: 1.3 },
    { id: 'bag-3', kind: 'sandbag', x: 1415, y: 505, z: 0, vx: 0, vy: 0, vz: 0, rot: 0.12, vrot: 0, inPond: false, bobPhase: 2.2 },
    { id: 'bag-4', kind: 'sandbag', x: 1415, y: 895, z: 0, vx: 0, vy: 0, vz: 0, rot: -0.08, vrot: 0, inPond: false, bobPhase: 3.1 },
    { id: 'bag-5', kind: 'sandbag', x: 745, y: 700, z: 0, vx: 0, vy: 0, vz: 0, rot: 0.14, vrot: 0, inPond: false, bobPhase: 4.3 },
  ];

  // Professor Woolsworth loops symmetrically around the Center Sky Drop Hatch!
  const patrolWaypoints = [
    { x: 705, y: 455 },
    { x: 1395, y: 455 },
    { x: 1415, y: 945 },
    { x: 705, y: 945 },
  ];

  const start = { x: 1395, y: 455 };

  // 3 Overwindable Clockwork Felt Sheep + 2 Sky-Passengers!
  const villagers: VillagerState[] = [
    makeVillager('l5-s1', 'Baa-Bot 3000', 'clocksheep', 835, 485, 1.0),
    makeVillager('l5-s2', 'Wool-E', 'clocksheep', 1320, 485, 0.96),
    makeVillager('l5-s3', 'Mutton-Tron', 'clocksheep', 1320, 920, 0.98),
    makeVillager('l5-t1', 'Sky-Passenger Clara', 'tourist', 1050, 1085, 0.94),
    makeVillager('l5-k1', 'Wee Rory Jr.', 'kid', 1585, 485, 0.75),
  ];

  return {
    level: 5,
    width: WORLD_W,
    height: WORLD_H,
    time: 0,
    elapsedPlayTime: 0,
    started,
    victory: false,
    victoryTime: null,
    screenShake: 0,
    cottage,
    clothesline: {
      leftX: 0, rightX: 0, y: 0, sway: 0, sweaterHanging: false,
      sweaterX: 0, sweaterY: 0, sweaterZ: 0, sweaterVx: 0, sweaterVy: 0, sweaterVz: 0,
      sweaterRot: 0, sweaterVrot: 0, pulledOnce: true, dressHanging: false,
    },
    gate: { x: WALL_MIN_X, y: 700, unlocked: true, openProgress: 1, hintTimer: 0, enteredNextLevel: false },
    key: { visible: false, carriedByCow: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, rot: 0, vrot: 0 },
    bandstand: { x: 0, y: 0, drumWobble: 0, crashedOnce: false },
    gadget,
    garden,
    pond,
    hideSpots,
    trees,
    fencePosts: [],
    veggies,
    dustMotes,
    patrolWaypoints,
    cow: {
      x: 515, y: 700, vx: 0, vy: 0, facing: 1, yaw: 0, moveDirX: 1, moveDirY: 0, visualFlip: 1,
      walkCycle: 0, stepTimer: 0, stillTime: 0, mooTimer: 0, mooCooldown: 0, chargeTimer: 0,
      chargeCooldown: 0, chargeDirX: 1, chargeDirY: 0, cowmouflaged: false, hideKind: null,
      hideSpotId: null, shooPushTimer: 0, disguisedAsMissus: false, disguise: 'none', hasGateKey: false,
      flightZ: 0, mooCharge: 0, megaMooTimer: 0,
    },
    farmer: {
      x: start.x, y: start.y, vx: 0, vy: 0, facing: -1, yaw: Math.PI, visualFlip: -1, lookAngle: Math.PI,
      mode: 'PATROL', modeTimer: 0, fixTimer: 0, annoyedTimer: 0, waypointIndex: 2, walkCycle: 0,
      stepTimer: 0, jumpZ: 0, jumpVz: 0, hasTin: true, hasCap: true, insideCottage: false,
      peekTimer: 0, sweatTimer: 0, calloutText: 'Full steam! Mind the sky hatch!', calloutTimer: 2.5,
      dismayedOnce: false, suspicion: 0, suspicionPlucked: false,
    },
    tin: { x: start.x + 20, y: start.y, z: 26, vx: 0, vy: 0, vz: 0, rot: 0, vrot: 0, heldByFarmer: true, inPond: false, bobPhase: 0, dropDepth: 0, dropVel: 0 },
    cap: { x: start.x, y: start.y, z: 56, vx: 0, vy: 0, vz: 0, rot: 0, vrot: 0, wornByFarmer: true, knockedOnce: false },
    particles: [],
    villagers,
    todos: createInitialTodos(5),
    smokeTimer: 0,
    startledFarmerOnce: false,
    caughtTimer: 0,
    caughtCount: 0,
    caughtReason: null,
    transitionMode: 'none',
    transitionTimer: 0,
    transitionTriggeredNext: false,
    hardMode: false,
    cowSkin: 'classic',
    skyRings: [],
    skyBalloons: [],
    hitStopTimer: 0,
    goldenThistle: { x: 350, y: 405, z: 0, collected: false, bobPhase: 3.4 },
    peekOverview: false,
    biplaneSmokeTimer: 0,
  };
}

/** LEVEL 6: SKY HIGHLANDS — FLYING COW OVER THE HARVEST MOON! */
function createLevel6World(started: boolean, dustMotes: DustMote[]): WorldState {
  // Off-map dummy cottage & pond so aerial arena is 100% open sky!
  const cottage = { x: -600, y: -600, w: 0, h: 0, porchY: -600, porchH: 0, doorOpen: 0 };
  const garden = { x: -600, y: -600, w: 0, h: 0 };
  const pond = {
    x: -600,
    y: -600,
    rx: 1,
    ry: 1,
    dock: { x: -600, y: -600, w: 0, h: 0 },
  };

  // North Cloud-Spire Brass Sky-Bell + East Harvest Moon Archway Finale!
  const gadget: WorldState['gadget'] = {
    x: 1050,
    y: 245,
    wobble: 0,
    activated: false,
    costumeX: -600,
    costumeY: -600,
    costumeTaken: true, // Angus spawns wearing Aviator Biplane Wings!
    finaleX: 1755,
    finaleY: 700,
    finalePerformed: false,
    deckTilt: 0,
    deckTiltVel: 0,
  };

  // 6 Fluffy Sky Cloud Banks for mid-air Cloud-mouflage!
  const hideSpots = [
    { id: 'l6-cl-1', kind: 'cloud' as const, x: 560, y: 485, rx: 64, ry: 40, wobble: 0 },
    { id: 'l6-cl-2', kind: 'cloud' as const, x: 1050, y: 540, rx: 66, ry: 42, wobble: 0 },
    { id: 'l6-cl-3', kind: 'cloud' as const, x: 1475, y: 445, rx: 64, ry: 40, wobble: 0 },
    { id: 'l6-cl-4', kind: 'cloud' as const, x: 640, y: 945, rx: 64, ry: 40, wobble: 0 },
    { id: 'l6-cl-5', kind: 'cloud' as const, x: 1120, y: 880, rx: 66, ry: 42, wobble: 0 },
    { id: 'l6-cl-6', kind: 'cloud' as const, x: 1500, y: 965, rx: 64, ry: 40, wobble: 0 },
  ];

  // 5 Golden Sky Rings forming a sweeping Highland sky-slalom loop!
  const skyRings: SkyRing[] = [
    { id: 'ring-1', x: 680, y: 365, yaw: 0.45, passed: false, spinBoost: 0 },
    { id: 'ring-2', x: 1320, y: 350, yaw: -0.35, passed: false, spinBoost: 0 },
    { id: 'ring-3', x: 1540, y: 695, yaw: Math.PI * 0.5, passed: false, spinBoost: 0 },
    { id: 'ring-4', x: 1310, y: 1060, yaw: 0.35, passed: false, spinBoost: 0 },
    { id: 'ring-5', x: 690, y: 1060, yaw: -0.45, passed: false, spinBoost: 0 },
  ];

  // 3 Tartan / Floral / Teal Hot-Air Balloons bobbing across the sky!
  const skyBalloons: SkyBalloon[] = [
    {
      id: 'balloon-1',
      x: 825,
      y: 665,
      homeX: 825,
      homeY: 665,
      vx: 0,
      vy: 0,
      bumped: false,
      wobble: 0,
      bobPhase: 0.4,
      colorIndex: 0,
    },
    {
      id: 'balloon-2',
      x: 1280,
      y: 665,
      homeX: 1280,
      homeY: 665,
      vx: 0,
      vy: 0,
      bumped: false,
      wobble: 0,
      bobPhase: 2.1,
      colorIndex: 1,
    },
    {
      id: 'balloon-3',
      x: 1040,
      y: 1095,
      homeX: 1040,
      homeY: 1095,
      vx: 0,
      vy: 0,
      bumped: false,
      wobble: 0,
      bobPhase: 4.0,
      colorIndex: 2,
    },
  ];

  // Baron Von Wool's sweeping aerial patrol circuit in his Red-Tartan Biplane!
  const patrolWaypoints = [
    { x: 635, y: 455 },
    { x: 1465, y: 455 },
    { x: 1485, y: 945 },
    { x: 635, y: 945 },
  ];

  const start = { x: 1465, y: 455 };

  return {
    level: 6,
    width: WORLD_W,
    height: WORLD_H,
    time: 0,
    elapsedPlayTime: 0,
    started,
    victory: false,
    victoryTime: null,
    screenShake: 0,
    cottage,
    clothesline: {
      leftX: 0, rightX: 0, y: 0, sway: 0, sweaterHanging: false,
      sweaterX: 0, sweaterY: 0, sweaterZ: 0, sweaterVx: 0, sweaterVy: 0, sweaterVz: 0,
      sweaterRot: 0, sweaterVrot: 0, pulledOnce: true, dressHanging: false,
    },
    gate: { x: WALL_MAX_X, y: 700, unlocked: false, openProgress: 0, hintTimer: 0, enteredNextLevel: false },
    key: { visible: false, carriedByCow: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, rot: 0, vrot: 0 },
    bandstand: { x: 0, y: 0, drumWobble: 0, crashedOnce: false },
    gadget,
    garden,
    pond,
    hideSpots,
    trees: [],
    fencePosts: [],
    veggies: [],
    dustMotes,
    patrolWaypoints,
    cow: {
      x: 365, y: 700, vx: 0, vy: 0, facing: 1, yaw: 0, moveDirX: 1, moveDirY: 0, visualFlip: 1,
      walkCycle: 0, stepTimer: 0, stillTime: 0, mooTimer: 0, mooCooldown: 0, chargeTimer: 0,
      chargeCooldown: 0, chargeDirX: 1, chargeDirY: 0, cowmouflaged: false, hideKind: null,
      hideSpotId: null, shooPushTimer: 0, disguisedAsMissus: false, disguise: 'aviator', hasGateKey: false,
      flightZ: 58, bankAngle: 0, barrelRoll: 0, mooCharge: 0, megaMooTimer: 0,
    },
    farmer: {
      x: start.x, y: start.y, vx: 0, vy: 0, facing: -1, yaw: Math.PI, visualFlip: -1, lookAngle: Math.PI,
      mode: 'PATROL', modeTimer: 0, fixTimer: 0, annoyedTimer: 0, waypointIndex: 2, walkCycle: 0,
      stepTimer: 0, jumpZ: 0, jumpVz: 0, hasTin: false, hasCap: false, insideCottage: false,
      peekTimer: 0, sweatTimer: 0, calloutText: 'Baron Von Wool patrolling the skies!', calloutTimer: 2.8,
      dismayedOnce: false, suspicion: 0, suspicionPlucked: false,
    },
    tin: { x: -600, y: -600, z: 0, vx: 0, vy: 0, vz: 0, rot: 0, vrot: 0, heldByFarmer: true, inPond: false, bobPhase: 0 },
    cap: { x: -600, y: -600, z: 0, vx: 0, vy: 0, vz: 0, rot: 0, vrot: 0, wornByFarmer: true, knockedOnce: false },
    particles: [],
    villagers: [],
    todos: createInitialTodos(6),
    smokeTimer: 0,
    startledFarmerOnce: false,
    caughtTimer: 0,
    caughtCount: 0,
    caughtReason: null,
    transitionMode: 'none',
    transitionTimer: 0,
    transitionTriggeredNext: false,
    hardMode: false,
    cowSkin: 'classic',
    skyRings,
    skyBalloons,
    hitStopTimer: 0,
    goldenThistle: { x: 385, y: 305, z: 58, collected: false, bobPhase: 4.1 },
    peekOverview: false,
    biplaneSmokeTimer: 0,
  };
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function dist(ax: number, ay: number, bx: number, by: number): number {
  return Math.hypot(ax - bx, ay - by);
}

function clampPropSpeed(obj: { vx: number; vy: number; vz: number }): void {
  const hSpd = Math.hypot(obj.vx, obj.vy);
  if (hSpd > MAX_PROP_HORIZ_SPEED) {
    const s = MAX_PROP_HORIZ_SPEED / hSpd;
    obj.vx *= s;
    obj.vy *= s;
  }
  if (obj.vz > MAX_PROP_VERT_SPEED) obj.vz = MAX_PROP_VERT_SPEED;
  if (obj.vz < -450) obj.vz = -450;
}

/**
 * Bulletproof vertical gravity & ground bounce helper!
 * Fixes the bug where props crossing z <= 0 with vz < 0 skipped the ground check and fell under the map.
 */
function stepPropVertical(
  obj: { z: number; vx: number; vy: number; vz: number; vrot?: number },
  gravity: number,
  restitution: number,
  bounceThresh: number,
  dt: number,
  onBounce?: (impactSpeed: number) => void
): void {
  if (obj.z > 0 || obj.vz !== 0) {
    obj.vz -= gravity * dt;
    obj.z += obj.vz * dt;
    if (obj.z <= 0) {
      obj.z = 0;
      const impact = Math.abs(obj.vz);
      if (impact > bounceThresh) {
        obj.vz = impact * restitution;
        obj.vx *= 0.78;
        obj.vy *= 0.78;
        if (obj.vrot !== undefined) obj.vrot *= 0.65;
        onBounce?.(impact);
      } else {
        obj.vz = 0;
      }
    }
  }
  if (obj.z < 0 || !Number.isFinite(obj.z)) {
    obj.z = 0;
    obj.vz = 0;
  }
}

/** Keeps every loose prop strictly inside the solid dry-stone perimeter walls */
function containPropInYard(
  obj: { x: number; y: number; vx: number; vy: number },
  radius: number,
  onWallBounce?: () => void
): void {
  const minX = WALL_MIN_X + radius;
  const maxX = WALL_MAX_X - radius;
  const minY = WALL_MIN_Y + radius;
  const maxY = WALL_MAX_Y - radius;
  let bounced = false;

  if (obj.x < minX) {
    obj.x = minX;
    obj.vx = Math.abs(obj.vx) * 0.55;
    bounced = true;
  } else if (obj.x > maxX) {
    obj.x = maxX;
    obj.vx = -Math.abs(obj.vx) * 0.55;
    bounced = true;
  }

  if (obj.y < minY) {
    obj.y = minY;
    obj.vy = Math.abs(obj.vy) * 0.55;
    bounced = true;
  } else if (obj.y > maxY) {
    obj.y = maxY;
    obj.vy = -Math.abs(obj.vy) * 0.55;
    bounced = true;
  }

  if (bounced && onWallBounce) onWallBounce();
}

function isOnDock(x: number, y: number, pond: WorldState['pond'], pad = 0): boolean {
  const d = pond.dock;
  if (d.w <= 0 || d.h <= 0) return false;
  return x >= d.x - pad && x <= d.x + d.w + pad && y >= d.y - pad && y <= d.y + d.h + pad;
}

function isInsidePondWater(x: number, y: number, pond: WorldState['pond'], pad = 0): boolean {
  if (isOnDock(x, y, pond, 2)) return false;
  const dx = (x - pond.x) / (pond.rx + pad);
  const dy = (y - pond.y) / (pond.ry + pad);
  return dx * dx + dy * dy < 1;
}

function pushOutOfPond(
  x: number,
  y: number,
  pond: WorldState['pond'],
  margin: number
): [number, number] {
  if (isOnDock(x, y, pond, 4)) return [x, y];
  const rx = pond.rx + margin;
  const ry = pond.ry + margin;
  const dx = (x - pond.x) / rx;
  const dy = (y - pond.y) / ry;
  const d2 = dx * dx + dy * dy;
  if (d2 < 1 && d2 > 0.0001) {
    const scale = 1 / Math.sqrt(d2);
    return [pond.x + dx * scale * rx, pond.y + dy * scale * ry];
  }
  return [x, y];
}

function pushOutOfCottageBase(
  x: number,
  y: number,
  c: WorldState['cottage'],
  r: number
): [number, number] {
  const left = c.x - r;
  const right = c.x + c.w + r;
  const top = c.y - r * 0.4;
  const bottom = c.y + c.h + r * 0.7;
  if (x > left && x < right && y > top && y < bottom) {
    const dl = Math.abs(x - left);
    const dr = Math.abs(right - x);
    const dt = Math.abs(y - top);
    const db = Math.abs(bottom - y);
    const m = Math.min(dl, dr, dt, db);
    if (m === db) return [x, bottom];
    if (m === dt) return [x, top];
    if (m === dr) return [right, y];
    return [left, y];
  }
  return [x, y];
}

function pushOutOfTrunk(
  x: number,
  y: number,
  tx: number,
  ty: number,
  radius: number
): [number, number] {
  const dx = x - tx;
  const dy = y - ty;
  const d = Math.hypot(dx, dy);
  if (d < radius && d > 0.001) {
    const push = radius - d;
    return [x + (dx / d) * push, y + (dy / d) * push];
  }
  return [x, y];
}

function spawnParticles(world: WorldState, list: Particle[]): void {
  for (const p of list) {
    if (world.particles.length < 220) {
      world.particles.push(p);
    }
  }
}

function spawnWoolBurst(
  world: WorldState,
  x: number,
  y: number,
  count: number,
  palette: string[],
  speedScale = 1
): void {
  const batch: Particle[] = [];
  for (let i = 0; i < count; i++) {
    const a = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.5;
    const spd = (42 + Math.random() * 80) * speedScale;
    batch.push({
      kind: 'wool',
      x: x + (Math.random() - 0.5) * 18,
      y: y + (Math.random() - 0.5) * 12,
      z: 14 + Math.random() * 14,
      vx: Math.cos(a) * spd,
      vy: Math.sin(a) * spd,
      vz: 45 + Math.random() * 68,
      size: 6 + Math.random() * 6,
      maxSize: 12,
      life: 0,
      maxLife: 0.48 + Math.random() * 0.34,
      color: palette[i % palette.length],
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 6,
    });
  }
  spawnParticles(world, batch);
}

function spawnSweatDrops(world: WorldState, x: number, y: number, count: number): void {
  const batch: Particle[] = [];
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const spd = 38 + Math.random() * 48;
    batch.push({
      kind: 'sweat',
      x: x + (Math.random() - 0.5) * 16,
      y: y + (Math.random() - 0.5) * 16,
      z: 56 + Math.random() * 10,
      vx: Math.cos(a) * spd,
      vy: Math.sin(a) * spd,
      vz: 78 + Math.random() * 48,
      size: 5 + Math.random() * 2.5,
      maxSize: 8,
      life: 0,
      maxLife: 0.55 + Math.random() * 0.25,
      color: '#88d2f4',
      rot: 0,
      vrot: 0,
    });
  }
  spawnParticles(world, batch);
}

function spawnSplash(world: WorldState, x: number, y: number): void {
  const batch: Particle[] = [];
  for (let i = 0; i < 16; i++) {
    const a = (Math.PI * 2 * i) / 16 + (Math.random() - 0.5) * 0.3;
    const spd = 35 + Math.random() * 88;
    batch.push({
      kind: 'splash',
      x,
      y,
      z: 4,
      vx: Math.cos(a) * spd,
      vy: Math.sin(a) * spd,
      vz: 105 + Math.random() * 110,
      size: 5 + Math.random() * 5,
      maxSize: 10,
      life: 0,
      maxLife: 0.58 + Math.random() * 0.28,
      color: i % 3 === 0 ? '#eef8fc' : '#89bfd6',
      rot: 0,
      vrot: 0,
    });
  }
  for (let r = 0; r < 3; r++) {
    batch.push({
      kind: 'ripple',
      x,
      y,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      size: 14 + r * 8,
      maxSize: 72 + r * 22,
      life: -r * 0.12,
      maxLife: 0.95,
      color: '#d9eff8',
      rot: 0,
      vrot: 0,
    });
  }
  spawnParticles(world, batch);
}

function spawnVictoryConfetti(world: WorldState, x: number, y: number): void {
  const colors = ['#d4822c', '#b6342c', '#7c5387', '#e9c767', '#f4ebd8', '#689c60'];
  const batch: Particle[] = [];
  for (let i = 0; i < 38; i++) {
    const a = Math.random() * Math.PI * 2;
    const spd = 55 + Math.random() * 145;
    batch.push({
      kind: 'confetti',
      x: x + (Math.random() - 0.5) * 32,
      y: y + (Math.random() - 0.5) * 24,
      z: 22 + Math.random() * 20,
      vx: Math.cos(a) * spd,
      vy: Math.sin(a) * spd,
      vz: 135 + Math.random() * 130,
      size: 6 + Math.random() * 4,
      maxSize: 10,
      life: 0,
      maxLife: 1.55 + Math.random() * 0.85,
      color: colors[i % colors.length],
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 10,
    });
  }
  spawnParticles(world, batch);
}

export function isLevel1CoreComplete(todos: TodoProgress): boolean {
  return (
    todos.cowmouflage &&
    todos.knockCap &&
    todos.pullSweater &&
    todos.turnipsInPond >= 3 &&
    todos.dunkShortbread
  );
}

export function isLevel2Complete(todos: TodoProgress): boolean {
  return (
    todos.crashBandstand &&
    todos.fairgoersRuffled >= 4 &&
    todos.pumpkinOnTable &&
    todos.judgeHatInFountain &&
    todos.dunkBerryPie
  );
}

export function isLevel3CoreComplete(todos: TodoProgress): boolean {
  return (
    todos.toppleCaber &&
    todos.ambushCaptain &&
    todos.touristsFooled >= 3 &&
    todos.dunkHaggisTrophy
  );
}

export function isLevel3Complete(todos: TodoProgress): boolean {
  return isLevel3CoreComplete(todos) && todos.wearNessie && todos.nessieHoax;
}

export function isLevel4CoreComplete(todos: TodoProgress): boolean {
  return (
    todos.ringGong &&
    todos.corgisOnCarpet >= 3 &&
    todos.fooledGuardAsStatue &&
    todos.knockLadyWig
  );
}

export function isLevel4Complete(todos: TodoProgress): boolean {
  return isLevel4CoreComplete(todos) && todos.wearRoyal && todos.royalMoo;
}

export function isLevel5CoreComplete(todos: TodoProgress): boolean {
  return (
    todos.blastFoghorn &&
    todos.clockSheepWound >= 3 &&
    todos.sandbagsDropped >= 3 &&
    todos.launchMegaShortbread
  );
}

export function isLevel5Complete(todos: TodoProgress): boolean {
  return isLevel5CoreComplete(todos) && todos.wearAviator && todos.skyFinale;
}

export function isLevel6CoreComplete(todos: TodoProgress): boolean {
  return (
    todos.skyRingsPassed >= 5 &&
    todos.balloonsBumped >= 3 &&
    todos.ambushSkyBaron &&
    todos.ringSkyBell
  );
}

export function isLevel6Complete(todos: TodoProgress): boolean {
  return isLevel6CoreComplete(todos) && todos.moonLeapFinale;
}

export interface StepCallbacks {
  onTodosChange?: (todos: TodoProgress) => void;
  onVictory?: (elapsedSeconds: number, level: LevelId, caughtCount: number) => void;
  onChapterCleared?: (elapsedSeconds: number, level: LevelId, caughtCount: number) => void;
  onThistleCollected?: (level: LevelId) => void;
  onEnterLevel2?: () => void;
  onEnterNextLevel?: (nextLevel: LevelId) => void;
  onTransitionStart?: (mode: 'castle_to_airship' | 'airship_takeoff' | 'moon_leap') => void;
  onCaught?: (reason: string, count: number) => void;
}

export function stepWorld(
  world: WorldState,
  input: InputState,
  rawDt: number,
  callbacks: StepCallbacks = {}
): void {
  const dt = Math.min(rawDt, 0.05);
  world.peekOverview = world.started && Boolean(input.peekOverview);

  // Micro hit-stop freeze-frame on punchy slapstick impacts (keeps screenShake buzzing!)
  if (world.hitStopTimer > 0) {
    world.hitStopTimer = Math.max(0, world.hitStopTimer - dt);
    world.screenShake = Math.max(0, world.screenShake - dt * 16);
    return;
  }

  world.time += dt;
  if (world.started && !world.victory) {
    world.elapsedPlayTime += dt;
  }

  world.screenShake = Math.max(0, world.screenShake - dt * 28);
  world.caughtTimer = Math.max(0, world.caughtTimer - dt);
  if (world.caughtTimer <= 0) {
    world.caughtReason = null;
  }
  world.gate.hintTimer = Math.max(0, world.gate.hintTimer - dt);
  world.bandstand.drumWobble = Math.max(0, world.bandstand.drumWobble - dt * 2.4);
  world.gadget.wobble = Math.max(0, world.gadget.wobble - dt * 2.2);
  world.cow.megaMooTimer = Math.max(0, world.cow.megaMooTimer - dt);

  // Secret Golden Thistle pickup check (1 hidden per chapter!)
  if (world.started && !world.goldenThistle.collected) {
    const gt = world.goldenThistle;
    if (dist(world.cow.x, world.cow.y, gt.x, gt.y) < 76) {
      gt.collected = true;
      world.hitStopTimer = Math.max(world.hitStopTimer, 0.045);
      world.screenShake = Math.max(world.screenShake, 7);
      soundEngine.playThistleChime();
      spawnVictoryConfetti(world, gt.x, gt.y);
      spawnWoolBurst(world, gt.x, gt.y, 16, ['#ffe07d', '#c880f0', '#fff8d4', '#f2b830'], 1.1);
      callbacks.onThistleCollected?.(world.level);
    }
  }

  // Level 6 Baron Von Wool biplane smoke trail + slipstream barrel-roll burst!
  if (world.level === 6) {
    world.biplaneSmokeTimer += dt;
    if (world.biplaneSmokeTimer > 0.14) {
      world.biplaneSmokeTimer = 0;
      const tailX = world.farmer.x - Math.cos(world.farmer.yaw) * 44;
      const tailY = world.farmer.y - Math.sin(world.farmer.yaw) * 44;
      spawnParticles(world, [
        {
          kind: 'smoke',
          x: tailX + (Math.random() - 0.5) * 10,
          y: tailY + (Math.random() - 0.5) * 10,
          z: 74,
          vx: -Math.cos(world.farmer.yaw) * 18 + (Math.random() - 0.5) * 12,
          vy: -Math.sin(world.farmer.yaw) * 18 + (Math.random() - 0.5) * 12,
          vz: 8 + Math.random() * 10,
          size: 8,
          maxSize: 22,
          life: 0,
          maxLife: 1.15,
          color: world.farmer.mode === 'SHOO' ? '#ffd9b8' : '#f5f2eb',
          rot: Math.random() * 6,
          vrot: 1.4,
        },
      ]);
    }
    if (
      world.started &&
      world.cow.chargeTimer > 0.08 &&
      dist(world.cow.x, world.cow.y, world.farmer.x, world.farmer.y) < 175
    ) {
      spawnWoolBurst(world, world.cow.x, world.cow.y, 3, ['#ffe07d', '#ffffff', '#94b8ff'], 0.85);
    }
  }

  // Level 5 Airship springy deck-tilt + live gravity-slide physics!
  if (world.level === 5) {
    const springK = 11.5;
    const damp = 2.4;
    const acc = -springK * world.gadget.deckTilt - damp * world.gadget.deckTiltVel;
    world.gadget.deckTiltVel += acc * dt;
    world.gadget.deckTilt += world.gadget.deckTiltVel * dt;
    world.gadget.deckTilt = clamp(world.gadget.deckTilt, -0.15, 0.15);

    // Sideways tilt-slide impulse on loose airship props and Angus!
    if (Math.abs(world.gadget.deckTilt) > 0.012 && world.started) {
      const slideAccel = -world.gadget.deckTilt * 1650;
      if (!world.cow.cowmouflaged && world.cow.chargeTimer <= 0) {
        world.cow.vx += slideAccel * 0.42 * dt;
      }
      for (const v of world.veggies) {
        if (!v.inPond && v.z <= 1) {
          v.vx += slideAccel * dt;
        }
      }
      if (!world.tin.heldByFarmer && !world.tin.inPond && world.tin.z <= 1) {
        world.tin.vx += slideAccel * dt;
      }
    }
  }

  // Smooth gate swing open animation
  if (world.gate.unlocked && world.gate.openProgress < 1) {
    world.gate.openProgress = Math.min(1, world.gate.openProgress + dt * 1.45);
  }

  // Smooth cottage door swing open when Farmer retreats inside or peeks out
  const desiredDoor =
    world.level === 1 &&
    (world.farmer.peekTimer > 0 ||
      (world.farmer.mode === 'RETREAT_HOME' &&
        dist(
          world.farmer.x,
          world.farmer.y,
          world.cottage.x + world.cottage.w * 0.5,
          world.cottage.porchY + 20
        ) < 95))
      ? 1
      : 0;
  world.cottage.doorOpen += (desiredDoor - world.cottage.doorOpen) * Math.min(1, dt * 6.5);

  // Chimney felt-wool smoke rings (Level 1 Cottage)
  if (world.level === 1) {
    world.smokeTimer += dt;
    if (world.smokeTimer > 0.78) {
      world.smokeTimer = 0;
      spawnParticles(world, [
        {
          kind: 'smoke',
          x: world.cottage.x + 190,
          y: world.cottage.y + 42,
          z: 145,
          vx: 16 + Math.random() * 10,
          vy: -8 + Math.random() * 6,
          vz: 34,
          size: 9,
          maxSize: 28,
          life: 0,
          maxLife: 2.3,
          color: '#f2eadb',
          rot: Math.random() * Math.PI * 2,
          vrot: 0.7,
        },
      ]);
    }
  }

  // Slow-drifting sunlit wool/dust motes
  for (const m of world.dustMotes) {
    m.x += (m.vx + Math.sin(world.time * 0.6 + m.phase) * 5) * dt;
    m.y += (m.vy + Math.cos(world.time * 0.5 + m.phase) * 4) * dt;
    if (m.x > world.width + 20) m.x = -20;
    if (m.x < -20) m.x = world.width + 20;
    if (m.y > world.height + 20) m.y = -20;
    if (m.y < -20) m.y = world.height + 20;
  }

  for (const h of world.hideSpots) {
    h.wobble = Math.max(0, h.wobble - dt * 3.2);
  }
  for (const t of world.trees) {
    t.shiver = Math.max(0, t.shiver - dt * 2.8);
  }
  world.clothesline.sway = Math.max(0, world.clothesline.sway - dt * 2.1);

  // Step quick 3D cinematic transitions (Level 4 -> 5 Airship Ascent & Level 5 Fly-Off Finale!)
  if (world.transitionMode === 'castle_to_airship') {
    world.transitionTimer = (world.transitionTimer ?? 0) + dt;
    const cow = world.cow;
    cow.x += (world.gadget.finaleX - cow.x) * Math.min(1, dt * 4.5);
    cow.y += (world.gadget.finaleY - cow.y) * Math.min(1, dt * 4.5);
    cow.vx = 0;
    cow.vy = 0;
    const prog = Math.min(1, world.transitionTimer / 2.65);
    cow.flightZ = prog * prog * 420;
    cow.yaw += dt * 1.45;
    if (Math.random() < dt * 14) {
      spawnParticles(world, [
        {
          kind: Math.random() > 0.45 ? 'confetti' : 'wool',
          x: cow.x + (Math.random() - 0.5) * 44,
          y: cow.y + (Math.random() - 0.5) * 44,
          z: Math.max(10, cow.flightZ - 12),
          vx: (Math.random() - 0.5) * 90,
          vy: (Math.random() - 0.5) * 90,
          vz: 30 + Math.random() * 50,
          size: 7 + Math.random() * 4,
          maxSize: 11,
          life: 0,
          maxLife: 1.0,
          color: Math.random() > 0.5 ? '#ffe07d' : '#ffffff',
          rot: Math.random() * 6,
          vrot: 6,
        },
      ]);
    }
    if (world.transitionTimer >= 2.65 && !world.transitionTriggeredNext) {
      world.transitionTriggeredNext = true;
      callbacks.onEnterNextLevel?.(5);
    }
  } else if (world.transitionMode === 'airship_takeoff') {
    world.transitionTimer = (world.transitionTimer ?? 0) + dt;
    const tt = world.transitionTimer;
    const cow = world.cow;
    if (tt < 0.72) {
      const rampP = tt / 0.72;
      const targetX = world.gadget.finaleX - 35 + rampP * (WALL_MAX_X + 75 - (world.gadget.finaleX - 35));
      cow.vx = (targetX - cow.x) / Math.max(0.016, dt);
      cow.vy = (world.gadget.finaleY - cow.y) * 5;
      cow.x = targetX;
      cow.y += (world.gadget.finaleY - cow.y) * Math.min(1, dt * 6);
      cow.flightZ = rampP * 62;
      cow.yaw = dampAngle(cow.yaw, 0, 14, dt);
      cow.walkCycle += dt * 18;
    } else {
      const airT = tt - 0.72;
      cow.vx = 350;
      cow.vy = Math.sin(airT * 1.5) * 85;
      cow.x += cow.vx * dt;
      cow.y += cow.vy * dt;
      cow.flightZ = 62 + airT * 170 + airT * airT * 38;
      cow.yaw = dampAngle(cow.yaw, Math.atan2(cow.vy, cow.vx), 10, dt);
    }
    if (Math.random() < dt * 22) {
      spawnParticles(world, [
        {
          kind: Math.random() > 0.35 ? 'wool' : 'confetti',
          x: cow.x - Math.cos(cow.yaw) * 24 + (Math.random() - 0.5) * 18,
          y: cow.y - Math.sin(cow.yaw) * 24 + (Math.random() - 0.5) * 18,
          z: Math.max(8, (cow.flightZ ?? 0) + 12),
          vx: -60 + (Math.random() - 0.5) * 40,
          vy: (Math.random() - 0.5) * 40,
          vz: 18 + Math.random() * 28,
          size: 8 + Math.random() * 5,
          maxSize: 13,
          life: 0,
          maxLife: 0.95,
          color: Math.random() > 0.35 ? '#ffffff' : '#ffe07d',
          rot: Math.random() * 6,
          vrot: 7,
        },
      ]);
    }
    if (tt >= 2.15 && !world.transitionTriggeredNext) {
      world.transitionTriggeredNext = true;
      callbacks.onEnterNextLevel?.(6);
    }
  } else if (world.transitionMode === 'moon_leap') {
    world.transitionTimer = (world.transitionTimer ?? 0) + dt;
    const tt = world.transitionTimer;
    const cow = world.cow;
    const prog = Math.min(1, tt / 2.35);
    // Heroic "Cow Jumped Over the Moon" parabolic loop right over the East Harvest Moon!
    const moonX = world.gadget.finaleX + 80;
    const moonY = world.gadget.finaleY;
    cow.x = world.gadget.finaleX - 90 + prog * 340;
    cow.y = moonY + Math.sin(prog * Math.PI * 2) * 55;
    cow.flightZ = 68 + Math.sin(prog * Math.PI) * 290;
    cow.yaw = dampAngle(cow.yaw, Math.atan2(moonY - cow.y, moonX + 260 - cow.x), 8, dt);
    cow.barrelRoll = prog * Math.PI * 4;
    cow.bankAngle = Math.sin(prog * Math.PI * 2) * 0.4;
    if (Math.random() < dt * 28) {
      spawnParticles(world, [
        {
          kind: Math.random() > 0.35 ? 'confetti' : 'wool',
          x: cow.x + (Math.random() - 0.5) * 32,
          y: cow.y + (Math.random() - 0.5) * 32,
          z: (cow.flightZ ?? 68) + (Math.random() - 0.5) * 18,
          vx: -70 + (Math.random() - 0.5) * 60,
          vy: (Math.random() - 0.5) * 60,
          vz: 20 + Math.random() * 45,
          size: 8 + Math.random() * 5,
          maxSize: 13,
          life: 0,
          maxLife: 1.05,
          color: Math.random() > 0.45 ? '#ffe07d' : Math.random() > 0.5 ? '#c6d6ff' : '#ffffff',
          rot: Math.random() * 6,
          vrot: 8,
        },
      ]);
    }
    if (tt >= 2.35 && !world.transitionTriggeredNext) {
      world.transitionTriggeredNext = true;
      const finalSecs = world.victoryTime ?? world.elapsedPlayTime;
      callbacks.onChapterCleared?.(finalSecs, 6, world.caughtCount);
      callbacks.onVictory?.(finalSecs, 6, world.caughtCount);
    }
  }

  const prevTodos = { ...world.todos };

  updateCow(world, input, dt, callbacks);
  updateFarmer(world, dt, callbacks);
  if (world.villagers.length > 0) {
    updateVillagers(world, dt, callbacks);
  }
  updateTin(world, dt);
  updateCap(world, dt);
  if (world.level === 1) {
    updateClothesline(world, dt);
    updateKeyAndGate(world, dt, callbacks);
  }
  updateVeggies(world, dt);
  updateParticles(world, dt);

  // Level 1 Finale Trigger: once all 5 original yard tasks are complete, Farmer retreats inside!
  if (world.level === 1 && !world.todos.finaleUnlocked && isLevel1CoreComplete(world.todos)) {
    world.todos.finaleUnlocked = true;
    world.farmer.mode = 'RETREAT_HOME';
    world.farmer.fixTimer = 0;
    world.farmer.annoyedTimer = 3.2;
    world.farmer.calloutText = "THAT'S IT! GOING INSIDE!";
    world.farmer.calloutTimer = 3.6;
    soundEngine.playVictoryFanfare();
    spawnVictoryConfetti(world, world.cow.x, world.cow.y);
  }

  // Levels 3, 4, 5, 6 Finale highlight trigger once core tasks are done!
  if (
    !world.todos.finaleUnlocked &&
    ((world.level === 3 && isLevel3CoreComplete(world.todos)) ||
      (world.level === 4 && isLevel4CoreComplete(world.todos)) ||
      (world.level === 5 && isLevel5CoreComplete(world.todos)) ||
      (world.level === 6 && isLevel6CoreComplete(world.todos)))
  ) {
    world.todos.finaleUnlocked = true;
  }

  const todosChanged =
    prevTodos.cowmouflage !== world.todos.cowmouflage ||
    prevTodos.knockCap !== world.todos.knockCap ||
    prevTodos.pullSweater !== world.todos.pullSweater ||
    prevTodos.turnipsInPond !== world.todos.turnipsInPond ||
    prevTodos.dunkShortbread !== world.todos.dunkShortbread ||
    prevTodos.finaleUnlocked !== world.todos.finaleUnlocked ||
    prevTodos.wearDisguise !== world.todos.wearDisguise ||
    prevTodos.getGateKey !== world.todos.getGateKey ||
    prevTodos.unlockGate !== world.todos.unlockGate ||
    prevTodos.crashBandstand !== world.todos.crashBandstand ||
    prevTodos.fairgoersRuffled !== world.todos.fairgoersRuffled ||
    prevTodos.pumpkinOnTable !== world.todos.pumpkinOnTable ||
    prevTodos.judgeHatInFountain !== world.todos.judgeHatInFountain ||
    prevTodos.dunkBerryPie !== world.todos.dunkBerryPie ||
    prevTodos.toppleCaber !== world.todos.toppleCaber ||
    prevTodos.ambushCaptain !== world.todos.ambushCaptain ||
    prevTodos.touristsFooled !== world.todos.touristsFooled ||
    prevTodos.dunkHaggisTrophy !== world.todos.dunkHaggisTrophy ||
    prevTodos.wearNessie !== world.todos.wearNessie ||
    prevTodos.nessieHoax !== world.todos.nessieHoax ||
    prevTodos.ringGong !== world.todos.ringGong ||
    prevTodos.corgisOnCarpet !== world.todos.corgisOnCarpet ||
    prevTodos.fooledGuardAsStatue !== world.todos.fooledGuardAsStatue ||
    prevTodos.knockLadyWig !== world.todos.knockLadyWig ||
    prevTodos.wearRoyal !== world.todos.wearRoyal ||
    prevTodos.royalMoo !== world.todos.royalMoo ||
    prevTodos.blastFoghorn !== world.todos.blastFoghorn ||
    prevTodos.clockSheepWound !== world.todos.clockSheepWound ||
    prevTodos.sandbagsDropped !== world.todos.sandbagsDropped ||
    prevTodos.launchMegaShortbread !== world.todos.launchMegaShortbread ||
    prevTodos.wearAviator !== world.todos.wearAviator ||
    prevTodos.skyFinale !== world.todos.skyFinale ||
    prevTodos.skyRingsPassed !== world.todos.skyRingsPassed ||
    prevTodos.balloonsBumped !== world.todos.balloonsBumped ||
    prevTodos.ambushSkyBaron !== world.todos.ambushSkyBaron ||
    prevTodos.ringSkyBell !== world.todos.ringSkyBell ||
    prevTodos.moonLeapFinale !== world.todos.moonLeapFinale;

  if (todosChanged) {
    callbacks.onTodosChange?.({ ...world.todos });

    const levelCompleted =
      (world.level === 2 && isLevel2Complete(world.todos)) ||
      (world.level === 3 && isLevel3Complete(world.todos)) ||
      (world.level === 4 && isLevel4Complete(world.todos)) ||
      (world.level === 5 && isLevel5Complete(world.todos)) ||
      (world.level === 6 && isLevel6Complete(world.todos));

    if (levelCompleted && !world.victory) {
      world.victory = true;
      world.victoryTime = world.elapsedPlayTime;
      soundEngine.playVictoryFanfare();
      spawnVictoryConfetti(world, world.cow.x, world.cow.y);

      if (world.level === 2) {
        // Swing open the East Loch Trail Exit Gate!
        world.gate.unlocked = true;
        soundEngine.playGateUnlock();
        spawnVictoryConfetti(world, world.gate.x - 42, world.gate.y);
        world.farmer.calloutText = 'OUT THE EAST GATE TO THE LOCH!!';
        world.farmer.calloutTimer = 3.5;
        callbacks.onChapterCleared?.(world.elapsedPlayTime, 2, world.caughtCount);
        callbacks.onVictory?.(world.elapsedPlayTime, 2, world.caughtCount);
      } else if (world.level === 3) {
        // Swing open the South Castle Road Exit Gate!
        world.gate.unlocked = true;
        soundEngine.playGateUnlock();
        spawnVictoryConfetti(world, world.gate.x, world.gate.y - 42);
        world.farmer.calloutText = 'SOUTH GATE TO CASTLE MCFLUFF!!';
        world.farmer.calloutTimer = 3.5;
        callbacks.onChapterCleared?.(world.elapsedPlayTime, 3, world.caughtCount);
        callbacks.onVictory?.(world.elapsedPlayTime, 3, world.caughtCount);
      } else if (world.level === 4) {
        // Quick Airship Hoist Ascent straight into Level 5!
        world.transitionMode = 'castle_to_airship';
        world.transitionTimer = 0;
        world.transitionTriggeredNext = false;
        world.cow.flightZ = 0;
        world.cow.cowmouflaged = false;
        world.farmer.calloutText = 'AN AIRSHIP HOIST?! SHE IS ASCENDING!!';
        world.farmer.calloutTimer = 3.2;
        callbacks.onChapterCleared?.(world.elapsedPlayTime, 4, world.caughtCount);
        callbacks.onTransitionStart?.('castle_to_airship');
      } else if (world.level === 5) {
        // Quick Aviator Fly-Off off the East Bow Launch Ramp straight into Level 6!
        world.transitionMode = 'airship_takeoff';
        world.transitionTimer = 0;
        world.transitionTriggeredNext = false;
        world.cow.flightZ = 0;
        world.cow.cowmouflaged = false;
        world.farmer.calloutText = 'BY JOVE!! THE COO CAN FLY!!';
        world.farmer.calloutTimer = 3.6;
        callbacks.onChapterCleared?.(world.elapsedPlayTime, 5, world.caughtCount);
        callbacks.onTransitionStart?.('airship_takeoff');
      } else if (world.level === 6) {
        // Grand "Cow Jumped Over the Moon" somersault finale!
        world.transitionMode = 'moon_leap';
        world.transitionTimer = 0;
        world.transitionTriggeredNext = false;
        world.cow.cowmouflaged = false;
        world.farmer.calloutText = 'GREAT SCOTT!! OVER THE HARVEST MOON!!';
        world.farmer.calloutTimer = 3.8;
        callbacks.onTransitionStart?.('moon_leap');
      }
    } else if (
      prevTodos.cowmouflage !== world.todos.cowmouflage ||
      prevTodos.knockCap !== world.todos.knockCap ||
      prevTodos.pullSweater !== world.todos.pullSweater ||
      prevTodos.dunkShortbread !== world.todos.dunkShortbread ||
      prevTodos.wearDisguise !== world.todos.wearDisguise ||
      prevTodos.getGateKey !== world.todos.getGateKey ||
      prevTodos.crashBandstand !== world.todos.crashBandstand ||
      prevTodos.pumpkinOnTable !== world.todos.pumpkinOnTable ||
      prevTodos.judgeHatInFountain !== world.todos.judgeHatInFountain ||
      prevTodos.dunkBerryPie !== world.todos.dunkBerryPie ||
      prevTodos.toppleCaber !== world.todos.toppleCaber ||
      prevTodos.ambushCaptain !== world.todos.ambushCaptain ||
      prevTodos.dunkHaggisTrophy !== world.todos.dunkHaggisTrophy ||
      prevTodos.wearNessie !== world.todos.wearNessie ||
      prevTodos.nessieHoax !== world.todos.nessieHoax ||
      prevTodos.ringGong !== world.todos.ringGong ||
      prevTodos.fooledGuardAsStatue !== world.todos.fooledGuardAsStatue ||
      prevTodos.knockLadyWig !== world.todos.knockLadyWig ||
      prevTodos.wearRoyal !== world.todos.wearRoyal ||
      prevTodos.royalMoo !== world.todos.royalMoo ||
      prevTodos.blastFoghorn !== world.todos.blastFoghorn ||
      prevTodos.launchMegaShortbread !== world.todos.launchMegaShortbread ||
      prevTodos.wearAviator !== world.todos.wearAviator ||
      prevTodos.skyFinale !== world.todos.skyFinale ||
      prevTodos.ambushSkyBaron !== world.todos.ambushSkyBaron ||
      prevTodos.ringSkyBell !== world.todos.ringSkyBell ||
      prevTodos.moonLeapFinale !== world.todos.moonLeapFinale ||
      (prevTodos.turnipsInPond < 3 && world.todos.turnipsInPond >= 3) ||
      (prevTodos.fairgoersRuffled < 4 && world.todos.fairgoersRuffled >= 4) ||
      (prevTodos.touristsFooled < 3 && world.todos.touristsFooled >= 3) ||
      (prevTodos.corgisOnCarpet < 3 && world.todos.corgisOnCarpet >= 3) ||
      (prevTodos.clockSheepWound < 3 && world.todos.clockSheepWound >= 3) ||
      (prevTodos.sandbagsDropped < 3 && world.todos.sandbagsDropped >= 3) ||
      (prevTodos.skyRingsPassed < 5 && world.todos.skyRingsPassed >= 5) ||
      (prevTodos.balloonsBumped < 3 && world.todos.balloonsBumped >= 3)
    ) {
      soundEngine.playTaskCheck();
      if (
        (!prevTodos.dunkShortbread && world.todos.dunkShortbread) ||
        (!prevTodos.dunkBerryPie && world.todos.dunkBerryPie) ||
        (!prevTodos.dunkHaggisTrophy && world.todos.dunkHaggisTrophy) ||
        (!prevTodos.pumpkinOnTable && world.todos.pumpkinOnTable) ||
        (!prevTodos.launchMegaShortbread && world.todos.launchMegaShortbread) ||
        (!prevTodos.ringSkyBell && world.todos.ringSkyBell)
      ) {
        spawnVictoryConfetti(world, world.cow.x, world.cow.y);
      }
    }
  }
}

function updateCow(
  world: WorldState,
  input: InputState,
  dt: number,
  callbacks: StepCallbacks
): void {
  const cow = world.cow;
  cow.mooTimer = Math.max(0, cow.mooTimer - dt);
  cow.mooCooldown = Math.max(0, cow.mooCooldown - dt);
  cow.chargeTimer = Math.max(0, cow.chargeTimer - dt);
  cow.chargeCooldown = Math.max(0, cow.chargeCooldown - dt);
  cow.shooPushTimer = Math.max(0, cow.shooPushTimer - dt);

  // Skip player steering & wall clamping during scripted 3D flight cinematics
  if (world.transitionMode && world.transitionMode !== 'none') {
    input.mooQueued = false;
    input.chargeQueued = false;
    return;
  }

  const moveLen = Math.hypot(input.moveX, input.moveY);
  const normX = moveLen > 1 ? input.moveX / moveLen : input.moveX;
  const normY = moveLen > 1 ? input.moveY / moveLen : input.moveY;

  if (moveLen > 0.12) {
    cow.moveDirX = normX / Math.max(0.001, Math.min(1, moveLen));
    cow.moveDirY = normY / Math.max(0.001, Math.min(1, moveLen));
  }

  if (input.chargeQueued && world.started && cow.chargeCooldown <= 0 && cow.shooPushTimer <= 0) {
    triggerCharge(world);
  }
  input.chargeQueued = false;

  const canControl = world.started;
  const isFlyingLevel = world.level === 6;
  const maxSpeed = isFlyingLevel ? 292 : 232;

  if (cow.chargeTimer > 0) {
    const chargeSpeed = isFlyingLevel ? 535 : 460;
    cow.vx = cow.chargeDirX * chargeSpeed;
    cow.vy = cow.chargeDirY * chargeSpeed;
    cow.stillTime = 0;
    cow.cowmouflaged = false;

    if (isFlyingLevel) {
      cow.barrelRoll = (1 - cow.chargeTimer / 0.27) * Math.PI * 2;
    }

    if (Math.random() < dt * (isFlyingLevel ? 34 : 26)) {
      const isStarlight = world.cowSkin === 'starlight';
      spawnParticles(world, [
        {
          kind: isStarlight ? 'confetti' : 'wool',
          x: cow.x - cow.chargeDirX * 20,
          y: cow.y - cow.chargeDirY * 20,
          z: isFlyingLevel ? (cow.flightZ ?? 58) + 8 : 8,
          vx: -cow.chargeDirX * 55 + (Math.random() - 0.5) * 35,
          vy: -cow.chargeDirY * 55 + (Math.random() - 0.5) * 35,
          vz: isFlyingLevel ? (Math.random() - 0.5) * 30 : 26,
          size: 5 + Math.random() * 4,
          maxSize: 9,
          life: 0,
          maxLife: 0.42,
          color: isStarlight
            ? Math.random() > 0.35
              ? '#ffe07d'
              : '#b8c8ff'
            : isFlyingLevel
              ? '#ffffff'
              : Math.random() > 0.4
                ? '#f2cca0'
                : '#dce2c0',
          rot: Math.random() * 6,
          vrot: 6,
        },
      ]);
    }
  } else if (cow.shooPushTimer <= 0) {
    if (isFlyingLevel) {
      cow.barrelRoll = 0;
    }
    const targetVx = canControl ? normX * maxSpeed : 0;
    const targetVy = canControl ? normY * maxSpeed : 0;
    const accel = isFlyingLevel ? (moveLen > 0.08 ? 7.5 : 5.2) : moveLen > 0.08 ? 14 : 11;
    cow.vx += (targetVx - cow.vx) * Math.min(1, accel * dt);
    cow.vy += (targetVy - cow.vy) * Math.min(1, accel * dt);
  } else {
    cow.vx *= Math.pow(0.08, dt);
    cow.vy *= Math.pow(0.08, dt);
  }

  cow.x += cow.vx * dt;
  cow.y += cow.vy * dt;

  // Smooth 360-degree 3D yaw rotation + aerial banking on Level 6!
  const speed = Math.hypot(cow.vx, cow.vy);
  const prevYaw = cow.yaw;
  if (speed > 18) {
    const targetYaw = Math.atan2(cow.vy, cow.vx);
    cow.yaw = dampAngle(cow.yaw, targetYaw, isFlyingLevel ? 9.5 : 14, dt);
    if (Math.abs(cow.vx) > 12) {
      cow.facing = cow.vx > 0 ? 1 : -1;
    }
  }
  cow.visualFlip = Math.cos(cow.yaw) >= 0 ? 1 : -1;

  if (isFlyingLevel) {
    let yawDiff = cow.yaw - prevYaw;
    while (yawDiff > Math.PI) yawDiff -= Math.PI * 2;
    while (yawDiff < -Math.PI) yawDiff += Math.PI * 2;
    const desiredBank = clamp((yawDiff / Math.max(0.008, dt)) * 0.14, -0.52, 0.52);
    cow.bankAngle = (cow.bankAngle ?? 0) + (desiredBank - (cow.bankAngle ?? 0)) * Math.min(1, dt * 8);
    const boostLift = cow.chargeTimer > 0 ? 18 : 0;
    cow.flightZ = 58 + Math.sin(world.time * 3.2) * 8 + boostLift;
  }

  // Sparkling golden starlight trail when Starlight Moon-Cow skin is equipped!
  if (world.cowSkin === 'starlight' && speed > 40 && Math.random() < dt * 11) {
    spawnParticles(world, [
      {
        kind: 'confetti',
        x: cow.x - Math.cos(cow.yaw) * 18 + (Math.random() - 0.5) * 16,
        y: cow.y - Math.sin(cow.yaw) * 18 + (Math.random() - 0.5) * 16,
        z: isFlyingLevel ? (cow.flightZ ?? 58) + 8 : 16 + Math.random() * 14,
        vx: (Math.random() - 0.5) * 28,
        vy: (Math.random() - 0.5) * 28,
        vz: 12 + Math.random() * 18,
        size: 4 + Math.random() * 3,
        maxSize: 7,
        life: 0,
        maxLife: 0.55,
        color: Math.random() > 0.3 ? '#ffe07d' : '#c6d6ff',
        rot: Math.random() * 6,
        vrot: 6,
      },
    ]);
  }

  // Show helpful lock hint when bumping closed Level 2 / Level 3 exit gates
  if ((world.level === 2 || world.level === 3) && !world.gate.unlocked) {
    if (dist(cow.x, cow.y, world.gate.x, world.gate.y) < 105 && world.gate.hintTimer <= 0) {
      world.gate.hintTimer = 2.0;
      soundEngine.playTinBounce(0.42);
    }
  }

  // Allow Angus to trot seamlessly through unlocked Exit Gates on Level 1 (East), Level 2 (East), & Level 3 (South)!
  const walkingThroughEastGate =
    (world.level === 1 || world.level === 2) &&
    world.gate.unlocked &&
    world.gate.openProgress > 0.45 &&
    Math.abs(cow.y - world.gate.y) < 76;

  const walkingThroughSouthGate =
    world.level === 3 &&
    world.gate.unlocked &&
    world.gate.openProgress > 0.45 &&
    Math.abs(cow.x - world.gate.x) < 76;

  if (walkingThroughEastGate) {
    cow.x = clamp(cow.x, WALL_MIN_X + 22, WALL_MAX_X + 115);
    if (cow.x > WALL_MAX_X + 35 && !world.gate.enteredNextLevel) {
      world.gate.enteredNextLevel = true;
      if (world.level === 1) {
        callbacks.onEnterLevel2?.();
        callbacks.onEnterNextLevel?.(2);
      } else {
        callbacks.onEnterNextLevel?.(3);
      }
    }
  } else {
    cow.x = clamp(cow.x, WALL_MIN_X + 22, WALL_MAX_X - 22);
  }

  if (walkingThroughSouthGate) {
    cow.y = clamp(cow.y, WALL_MIN_Y + 22, WALL_MAX_Y + 115);
    if (cow.y > WALL_MAX_Y + 35 && !world.gate.enteredNextLevel) {
      world.gate.enteredNextLevel = true;
      callbacks.onEnterNextLevel?.(4);
    }
  } else {
    cow.y = clamp(cow.y, WALL_MIN_Y + 22, WALL_MAX_Y - 22);
  }

  if (world.level !== 6) {
    [cow.x, cow.y] = pushOutOfCottageBase(cow.x, cow.y, world.cottage, 24);
    [cow.x, cow.y] = pushOutOfPond(cow.x, cow.y, world.pond, 16);
  }

  // Level 2 Bandstand collision + crash mischief!
  if (world.level === 2) {
    const bs = world.bandstand;
    const dBs = dist(cow.x, cow.y, bs.x, bs.y);
    if (dBs < 120 && cow.chargeTimer > 0) {
      crashBandstand(world);
    }
    [cow.x, cow.y] = pushOutOfTrunk(cow.x, cow.y, bs.x, bs.y, 82);
  }

  // Levels 3, 4, 5, 6 Interactive Centerpiece Gadget + Costume Station Pickup!
  if (world.level >= 3) {
    const g = world.gadget;
    const dG = dist(cow.x, cow.y, g.x, g.y);
    if (dG < (world.level === 6 ? 132 : 118) && cow.chargeTimer > 0) {
      activateLevelGadget(world);
    }
    [cow.x, cow.y] = pushOutOfTrunk(cow.x, cow.y, g.x, g.y, 68);

    // Costume Station pickup (walk close or bonk/moo near!)
    if (!g.costumeTaken && world.started) {
      const dCost = dist(cow.x, cow.y, g.costumeX, g.costumeY);
      if (dCost < 78) {
        equipLevelDisguise(world);
      }
    }
  }

  // Level 6: Golden Sky Rings & Tartan Hot-Air Balloons!
  if (world.level === 6) {
    for (const ring of world.skyRings) {
      ring.spinBoost = Math.max(0, ring.spinBoost - dt * 1.4);
      if (!ring.passed && world.started && dist(cow.x, cow.y, ring.x, ring.y) < 88) {
        ring.passed = true;
        ring.spinBoost = 1.0;
        world.todos.skyRingsPassed = world.skyRings.filter((r) => r.passed).length;
        soundEngine.playSkyRingChime(world.todos.skyRingsPassed);
        world.screenShake = Math.max(world.screenShake, 4.5);
        world.hitStopTimer = Math.max(world.hitStopTimer, 0.036);
        spawnWoolBurst(world, ring.x, ring.y, 14, ['#ffe07d', '#fff8d4', '#5fd9a6'], 1.05);
      }
    }

    for (const b of world.skyBalloons) {
      b.wobble = Math.max(0, b.wobble - dt * 2.1);
      // Gentle elastic spring back toward home sky coordinate
      const springX = (b.homeX + Math.sin(world.time * 0.7 + b.bobPhase) * 32 - b.x) * 1.6;
      const springY = (b.homeY + Math.cos(world.time * 0.6 + b.bobPhase) * 26 - b.y) * 1.6;
      b.vx += springX * dt;
      b.vy += springY * dt;
      b.vx *= Math.pow(0.22, dt);
      b.vy *= Math.pow(0.22, dt);
      b.x += b.vx * dt;
      b.y += b.vy * dt;

      const dB = dist(cow.x, cow.y, b.x, b.y);
      if (dB < 84 && world.started) {
        const awayA = Math.atan2(b.y - cow.y, b.x - cow.x);
        const pushForce = cow.chargeTimer > 0 ? 340 : 195;
        b.vx = Math.cos(awayA) * pushForce;
        b.vy = Math.sin(awayA) * pushForce;
        if (b.wobble < 0.4) {
          b.wobble = 1.0;
          soundEngine.playBalloonBounce();
          world.screenShake = Math.max(world.screenShake, 5);
          world.hitStopTimer = Math.max(world.hitStopTimer, 0.034);
          spawnWoolBurst(world, b.x, b.y, 10, ['#b6342c', '#f4d274', '#3b8c8a', '#ffffff'], 0.9);
        }
        if (!b.bumped) {
          b.bumped = true;
          world.todos.balloonsBumped = world.skyBalloons.filter((u) => u.bumped).length;
        }
      }
    }
  }

  for (const t of world.trees) {
    const prevX = cow.x;
    [cow.x, cow.y] = pushOutOfTrunk(cow.x, cow.y, t.x, t.y, 22 * t.scale);
    if (cow.chargeTimer > 0 && Math.abs(cow.x - prevX) > 1) {
      t.shiver = 1.0;
    }
  }

  if (world.level === 1) {
    const cl = world.clothesline;
    for (const px of [cl.leftX, cl.rightX]) {
      const dPost = dist(cow.x, cow.y, px, cl.y);
      if (dPost < 28) {
        if (cow.chargeTimer > 0 && cl.sweaterHanging) {
          pullDownSweater(world, cow.chargeDirX, cow.chargeDirY);
        }
        [cow.x, cow.y] = pushOutOfTrunk(cow.x, cow.y, px, cl.y, 18);
      }
    }
  }

  for (const h of world.hideSpots) {
    const dx = cow.x - h.x;
    const dy = cow.y - h.y;
    const d = Math.hypot(dx, dy);
    const minD = h.rx * 0.56;
    if (d < minD && d > 0.001) {
      const push = (minD - d) * 0.65;
      cow.x += (dx / d) * push;
      cow.y += (dy / d) * push;
      h.wobble = Math.max(h.wobble, cow.chargeTimer > 0 ? 1.0 : 0.4);
    }
  }

  // Charging into the Farmer / Fair Judge knocks his hat off!
  if (cow.chargeTimer > 0 && !world.farmer.insideCottage) {
    const dFarmer = dist(cow.x, cow.y, world.farmer.x, world.farmer.y);
    if (dFarmer < 56) {
      const awayA = Math.atan2(world.farmer.y - cow.y, world.farmer.x - cow.x);
      world.farmer.vx += Math.cos(awayA) * 210;
      world.farmer.vy += Math.sin(awayA) * 210;
      world.farmer.jumpZ = Math.max(world.farmer.jumpZ, 2);
      world.farmer.jumpVz = Math.max(world.farmer.jumpVz, 185);
      world.screenShake = Math.max(world.screenShake, 8);
      cow.chargeTimer = 0;
      cow.vx = -Math.cos(awayA) * 80;
      cow.vy = -Math.sin(awayA) * 80;

      spawnWoolBurst(world, world.farmer.x, world.farmer.y, 10, ['#f4ebd8', '#d4822c', '#6c624b'], 0.9);

      if (world.farmer.hasCap) {
        knockFarmerCapOff(world, awayA, true);
      } else {
        world.farmer.annoyedTimer = 2.6;
        world.farmer.calloutText = world.level === 2 ? 'MIND MY COAT!' : 'HEY!! WATCH IT!';
        world.farmer.calloutTimer = 1.6;
        soundEngine.playAnnoyedGrumble();
        spawnSweatDrops(world, world.farmer.x, world.farmer.y, 4);
      }
    }
  }

  if (speed > 24) {
    cow.walkCycle += dt * (speed / 26);
    cow.stillTime = 0;
    if (!isFlyingLevel) {
      cow.stepTimer += dt * (speed / 120);
      if (cow.stepTimer >= 0.32) {
        cow.stepTimer = 0;
        soundEngine.playFootstep(true);
        spawnParticles(world, [
          {
            kind: 'wool',
            x: cow.x - Math.cos(cow.yaw) * 14,
            y: cow.y - Math.sin(cow.yaw) * 14,
            z: 2,
            vx: -cow.vx * 0.12 + (Math.random() - 0.5) * 16,
            vy: -cow.vy * 0.12 + (Math.random() - 0.5) * 16,
            vz: 14,
            size: 4,
            maxSize: 6,
            life: 0,
            maxLife: 0.32,
            color: '#dce2c0',
            rot: 0,
            vrot: 2,
          },
        ]);
      }
    } else if (Math.random() < dt * 12) {
      // Soft cloud-slipstream puffs trailing behind Angus's biplane wings
      spawnParticles(world, [
        {
          kind: 'wool',
          x: cow.x - Math.cos(cow.yaw) * 26 + (Math.random() - 0.5) * 18,
          y: cow.y - Math.sin(cow.yaw) * 26 + (Math.random() - 0.5) * 18,
          z: (cow.flightZ ?? 58) + 6,
          vx: -cow.vx * 0.18,
          vy: -cow.vy * 0.18,
          vz: 4,
          size: 5,
          maxSize: 9,
          life: 0,
          maxLife: 0.45,
          color: '#ffffff',
          rot: Math.random() * 6,
          vrot: 2,
        },
      ]);
    }
  } else {
    cow.stillTime += dt;
  }

  // Cowmouflage near hay bales or heather bushes
  let nearestHide: WorldState['hideSpots'][number] | null = null;
  let nearestDist = 9999;
  for (const h of world.hideSpots) {
    const d = dist(cow.x, cow.y, h.x, h.y);
    if (d < 88 && d < nearestDist) {
      nearestDist = d;
      nearestHide = h;
    }
  }

  const wasHidden = cow.cowmouflaged;
  const shouldHide =
    world.started &&
    nearestHide !== null &&
    cow.stillTime > 0.18 &&
    cow.mooTimer <= 0.05 &&
    cow.chargeTimer <= 0 &&
    cow.shooPushTimer <= 0;

  cow.cowmouflaged = shouldHide;
  cow.hideKind = shouldHide && nearestHide ? nearestHide.kind : null;
  cow.hideSpotId = shouldHide && nearestHide ? nearestHide.id : null;

  if (shouldHide && !wasHidden && nearestHide) {
    nearestHide.wobble = 0.85;
    soundEngine.playCowmouflage();
    const palette =
      nearestHide.kind === 'hay' || nearestHide.kind === 'rope'
        ? ['#e6a847', '#d4822c', '#f4d384']
        : nearestHide.kind === 'topiary'
          ? ['#3f7842', '#64a35c', '#f4d274']
          : nearestHide.kind === 'cloud'
            ? ['#ffffff', '#e6f2fa', '#cde3f5']
            : ['#9f6ea8', '#7c5387', '#d2a2d8'];
    spawnWoolBurst(world, cow.x, cow.y, 7, palette, 0.55);
    if (!world.todos.cowmouflage) {
      world.todos.cowmouflage = true;
    }
  }

  // Hold-to-charge Mega-Moo inhale!
  if (world.started && input.mooHeld && cow.mooCooldown <= 0) {
    cow.mooCharge = Math.min(1, cow.mooCharge + dt * 1.45);
    if (cow.mooCharge > 0.3 && Math.random() < dt * 14) {
      spawnWoolBurst(world, cow.x, cow.y, 1, ['#ffe07d', '#fff8d4'], 0.45);
    }
    if (cow.mooCharge >= 1) {
      cow.mooCharge = 0;
      input.mooHeld = false;
      input.mooQueued = false;
      triggerMoo(world, wasHidden || shouldHide, true);
    }
  } else if (world.started && !input.mooHeld && cow.mooCharge > 0) {
    const mega = cow.mooCharge >= 0.58;
    cow.mooCharge = 0;
    if (cow.mooCooldown <= 0) {
      input.mooQueued = false;
      triggerMoo(world, wasHidden || shouldHide, mega);
    }
  } else if (input.mooQueued && cow.mooCooldown <= 0) {
    if (world.started) {
      triggerMoo(world, wasHidden || shouldHide, false);
    } else {
      // Playful Main Menu preview Moo!
      cow.mooTimer = 0.72;
      cow.mooCooldown = 0.55;
      world.screenShake = Math.max(world.screenShake, 4.5);
      soundEngine.playMoo(false);
      spawnParticles(world, [
        {
          kind: 'mooRing',
          x: cow.x,
          y: cow.y - 6,
          z: 22 + (cow.flightZ ?? 0),
          vx: 0,
          vy: 0,
          vz: 0,
          size: 18,
          maxSize: 135,
          life: 0,
          maxLife: 0.48,
          color:
            world.cowSkin === 'starlight' || world.cowSkin === 'golden' ? '#ffe07d' : '#fff4d6',
          rot: 0,
          vrot: 0,
        },
      ]);
      spawnWoolBurst(
        world,
        cow.x,
        cow.y,
        8,
        world.cowSkin === 'starlight'
          ? ['#ffe07d', '#8697dc', '#ffffff']
          : world.cowSkin === 'golden'
            ? ['#ffe07d', '#fff8d4', '#e5b23e']
            : ['#f4ebd8', '#c86428', '#f2cf78'],
        0.75
      );
    }
  }
  input.mooQueued = false;
}

function crashBandstand(world: WorldState): void {
  const bs = world.bandstand;
  if (bs.drumWobble > 0.65) return;
  bs.drumWobble = 1.0;
  bs.crashedOnce = true;
  world.screenShake = Math.max(world.screenShake, 10);
  world.hitStopTimer = Math.max(world.hitStopTimer, 0.044);
  soundEngine.playBandstandCrash();
  spawnWoolBurst(world, bs.x, bs.y, 14, ['#b6342c', '#f4d274', '#2c5c43', '#f4ebd8'], 1.15);

  if (!world.todos.crashBandstand) {
    world.todos.crashBandstand = true;
  }

  const judge = world.farmer;
  if (judge.mode === 'PATROL' && dist(judge.x, judge.y, bs.x, bs.y) < 620) {
    judge.annoyedTimer = 2.6;
    judge.calloutText = 'MY BANDSTAND!!';
    judge.calloutTimer = 2.0;
    spawnSweatDrops(world, judge.x, judge.y, 5);
  }

  // React Level 2 villagers near the Bandstand!
  for (const v of world.villagers) {
    if (v.role === 'piper') {
      v.panicTimer = 3.2;
      v.jumpZ = 2;
      v.jumpVz = 230;
      v.calloutText = 'ME BAGPIPES!!';
      v.calloutTimer = 2.4;
      spawnSweatDrops(world, v.x, v.y, 4);
    } else if (v.role === 'kid') {
      v.cheerTimer = 2.8;
      v.jumpZ = 2;
      v.jumpVz = 210;
      v.calloutText = 'BIG BOOM!!';
      v.calloutTimer = 2.0;
    }
  }
}

function triggerCharge(world: WorldState): void {
  const cow = world.cow;
  cow.chargeTimer = 0.27;
  cow.chargeCooldown = 0.6;
  cow.cowmouflaged = false;
  cow.stillTime = 0;

  const len = Math.hypot(cow.moveDirX, cow.moveDirY);
  if (len > 0.2) {
    cow.chargeDirX = cow.moveDirX / len;
    cow.chargeDirY = cow.moveDirY / len;
  } else {
    cow.chargeDirX = Math.cos(cow.yaw);
    cow.chargeDirY = Math.sin(cow.yaw);
  }
  cow.yaw = Math.atan2(cow.chargeDirY, cow.chargeDirX);

  world.screenShake = Math.max(world.screenShake, 4);
  soundEngine.playCharge();
  spawnWoolBurst(world, cow.x, cow.y, 8, ['#e8d4b2', '#d97836', '#f4ebd8'], 0.8);
}

function knockFarmerCapOff(world: WorldState, impulseAngle: number, annoyFarmer: boolean): void {
  const farmer = world.farmer;
  if (!farmer.hasCap) return;

  farmer.hasCap = false;
  world.cap.wornByFarmer = false;
  world.cap.knockedOnce = true;

  const capAngle = impulseAngle + (Math.random() > 0.5 ? 0.5 : -0.5);
  world.cap.x = farmer.x;
  world.cap.y = farmer.y;
  world.cap.z = 54;
  world.cap.vx = Math.cos(capAngle) * 145;
  world.cap.vy = Math.sin(capAngle) * 145;
  world.cap.vz = 175;
  world.cap.vrot = (Math.random() > 0.5 ? 1 : -1) * 10;
  clampPropSpeed(world.cap);
  soundEngine.playCapBoop();

  if (world.level === 1 && !world.todos.knockCap) {
    world.todos.knockCap = true;
  } else if (world.level === 4 && !world.todos.knockLadyWig) {
    world.todos.knockLadyWig = true;
  }

  if (
    annoyFarmer &&
    farmer.mode !== 'STARTLED' &&
    farmer.mode !== 'PANIC' &&
    farmer.mode !== 'DISMAY' &&
    farmer.mode !== 'RETREAT_HOME'
  ) {
    farmer.annoyedTimer = 3.2;
    farmer.mode = 'FIX_CAP';
    farmer.fixTimer = 0;
    farmer.calloutText =
      world.level === 2
        ? 'MY TOQUE!! KEEP IT DRY!!'
        : world.level === 3
          ? 'ME CAPTAIN HAT!!'
          : world.level === 4
            ? 'MY POWDERED WIG!!'
            : world.level === 5
              ? 'MY FLIGHT GOGGLES!!'
              : 'MY CAP!!';
    farmer.calloutTimer = 1.9;
    soundEngine.playAnnoyedGrumble();
    spawnSweatDrops(world, farmer.x, farmer.y, 5);
  }
}

function activateLevelGadget(world: WorldState): void {
  const g = world.gadget;
  if (g.wobble > 0.65) return;
  g.wobble = 1.0;
  g.activated = true;
  world.screenShake = Math.max(world.screenShake, 11);

  if (world.level === 3) {
    // Topple the Highland Games Caber Log!
    soundEngine.playCaberCrash();
    spawnWoolBurst(world, g.x, g.y, 16, ['#7d4b2d', '#b6342c', '#f4d274', '#2c5c43'], 1.15);
    world.todos.toppleCaber = true;
    if (world.farmer.mode === 'PATROL') {
      world.farmer.annoyedTimer = 2.6;
      world.farmer.calloutText = 'TIMBERRR!! ME CABER!!';
      world.farmer.calloutTimer = 2.3;
      spawnSweatDrops(world, world.farmer.x, world.farmer.y, 5);
    }
    for (const v of world.villagers) {
      if (v.role === 'piper' || v.role === 'tourist') {
        v.panicTimer = 2.8;
        v.jumpZ = 2;
        v.jumpVz = 225;
        v.calloutText = v.role === 'piper' ? 'OCH! WATCH THE LOG!' : 'WHAT A PHOTO!!';
        v.calloutTimer = 2.3;
      }
    }
  } else if (world.level === 4) {
    // Ring the Castle Brass Dinner Gong — Royal Corgis erupt into zoomies!
    soundEngine.playGong();
    soundEngine.playCorgiBark();
    spawnWoolBurst(world, g.x, g.y, 16, ['#f8d568', '#8d1f32', '#fff8eb'], 1.15);
    world.todos.ringGong = true;
    if (world.farmer.mode === 'PATROL') {
      world.farmer.annoyedTimer = 2.6;
      world.farmer.calloutText = 'WHO RANG THE TEA GONG?!';
      world.farmer.calloutTimer = 2.4;
      spawnSweatDrops(world, world.farmer.x, world.farmer.y, 5);
    }
    for (const v of world.villagers) {
      if (v.role === 'corgi') {
        if (!v.onRedCarpet) {
          v.followingCow = true;
          v.calloutText = 'YAP!! LEAD US TO THE CARPET!!';
        } else {
          v.calloutText = 'YAP!! DINNER TIME!!';
        }
        v.cheerTimer = 1.6;
        v.jumpZ = 2;
        v.jumpVz = 240;
        v.calloutTimer = 3.0;
      } else if (v.role === 'guard') {
        v.panicTimer = 2.8;
        v.calloutText = 'CORGIS ON THE LOOSE!!';
        v.calloutTimer = 2.4;
      }
    }
  } else if (world.level === 5) {
    // Blast the Giant Brass Airship Foghorn!
    soundEngine.playFoghorn();
    g.deckTiltVel = 0.85;
    spawnWoolBurst(world, g.x, g.y, 18, ['#ffffff', '#f8d568', '#b6342c', '#9fd3f0'], 1.2);
    world.todos.blastFoghorn = true;
    if (world.farmer.mode === 'PATROL') {
      world.farmer.annoyedTimer = 2.8;
      world.farmer.jumpZ = 2;
      world.farmer.jumpVz = 240;
      world.farmer.calloutText = 'MY EARDRUMS!! BLAST IT!';
      world.farmer.calloutTimer = 2.5;
      spawnSweatDrops(world, world.farmer.x, world.farmer.y, 6);
    }
    for (const v of world.villagers) {
      v.jumpZ = 2;
      v.jumpVz = 235;
      if (v.role === 'clocksheep') {
        v.cheerTimer = 3.0;
        v.calloutText = 'BEEP-BAAA!!';
        v.calloutTimer = 2.4;
      } else {
        v.panicTimer = 3.0;
        v.calloutText = v.role === 'kid' ? 'TOOT TOOOOT!!' : 'HOLD YOUR HATS!!';
        v.calloutTimer = 2.4;
      }
    }
  } else if (world.level === 6) {
    // Ring the North Cloud-Spire Brass Sky-Bell!
    soundEngine.playGong();
    spawnWoolBurst(world, g.x, g.y, 18, ['#ffe07d', '#fff8d4', '#b8c8ff', '#ffffff'], 1.25);
    world.todos.ringSkyBell = true;
    if (world.farmer.mode === 'PATROL') {
      world.farmer.annoyedTimer = 2.6;
      world.farmer.calloutText = 'WHO RANG THE SKY-BELL?!';
      world.farmer.calloutTimer = 2.5;
      spawnSweatDrops(world, world.farmer.x, world.farmer.y, 5);
    }
  }
}

function windClockworkSheep(world: WorldState, v: VillagerState): void {
  if (v.woundUp) return;
  v.woundUp = true;
  v.cheerTimer = 4.0;
  v.jumpZ = 2;
  v.jumpVz = 225;
  v.calloutText = 'TURBO BAAA!!';
  v.calloutTimer = 2.6;
  world.screenShake = Math.max(world.screenShake, 5);
  soundEngine.playClockworkWind();
  spawnWoolBurst(world, v.x, v.y, 12, ['#f8d568', '#ffffff', '#c78c36'], 0.9);
  world.todos.clockSheepWound = world.villagers.filter(
    (u) => u.role === 'clocksheep' && u.woundUp
  ).length;
}

function equipLevelDisguise(world: WorldState): void {
  const g = world.gadget;
  if (g.costumeTaken) return;
  g.costumeTaken = true;
  world.screenShake = Math.max(world.screenShake, 5);
  soundEngine.playDressUp();

  if (world.level === 3) {
    world.cow.disguise = 'nessie';
    world.todos.wearNessie = true;
    spawnWoolBurst(world, world.cow.x, world.cow.y, 16, ['#2f8f72', '#f8d568', '#d97836'], 0.95);
  } else if (world.level === 4) {
    world.cow.disguise = 'royal';
    world.todos.wearRoyal = true;
    spawnWoolBurst(world, world.cow.x, world.cow.y, 16, ['#8d1f32', '#f8d568', '#ffffff'], 0.95);
  } else if (world.level === 5) {
    world.cow.disguise = 'aviator';
    world.todos.wearAviator = true;
    spawnWoolBurst(world, world.cow.x, world.cow.y, 16, ['#7d4b2d', '#ffffff', '#f8d568'], 0.95);
  }
}

function pullDownSweater(world: WorldState, dirX: number, dirY: number): void {
  const cl = world.clothesline;
  if (!cl.sweaterHanging) return;

  cl.sweaterHanging = false;
  cl.pulledOnce = true;
  cl.sway = 1.25;
  cl.sweaterX = cl.leftX + (cl.rightX - cl.leftX) * 0.36;
  cl.sweaterY = cl.y + 16;
  cl.sweaterZ = 52;
  cl.sweaterVx = (dirX || 0.3) * 120 + (Math.random() - 0.5) * 35;
  cl.sweaterVy = Math.max(70, dirY * 105 + 80);
  cl.sweaterVz = 125;
  cl.sweaterVrot = (Math.random() > 0.5 ? 1 : -1) * 8;

  world.screenShake = Math.max(world.screenShake, 6);
  soundEngine.playClothSnap();
  spawnWoolBurst(world, cl.sweaterX, cl.y, 12, ['#2c5c43', '#b6342c', '#f4d274', '#f4ebd8'], 0.9);

  if (!world.todos.pullSweater) {
    world.todos.pullSweater = true;
  }

  const farmer = world.farmer;
  if (farmer.mode === 'PATROL' && dist(farmer.x, farmer.y, cl.sweaterX, cl.y) < 820) {
    farmer.annoyedTimer = 3.2;
    farmer.mode = 'FIX_LAUNDRY';
    farmer.fixTimer = 0;
    farmer.calloutText = 'MY SWEATER!!';
    farmer.calloutTimer = 2.0;
    soundEngine.playAnnoyedGrumble();
    spawnSweatDrops(world, farmer.x, farmer.y, 4);
  }
}

function equipMissusDisguise(world: WorldState): void {
  const cl = world.clothesline;
  if (!cl.dressHanging || world.cow.disguisedAsMissus) return;

  cl.dressHanging = false;
  cl.sway = 1.2;
  world.cow.disguisedAsMissus = true;
  world.cow.disguise = 'missus';
  world.todos.wearDisguise = true;
  world.screenShake = Math.max(world.screenShake, 5);
  soundEngine.playDressUp();
  spawnWoolBurst(world, world.cow.x, world.cow.y, 16, ['#e595a8', '#fff5e6', '#f2c75c', '#d97836'], 0.95);
}

function triggerMoo(world: WorldState, fromCowmouflage: boolean, mega = false): void {
  const cow = world.cow;
  const farmer = world.farmer;
  const radiusMult = mega ? 1.72 : 1.0;

  cow.mooTimer = mega ? 0.78 : 0.56;
  cow.mooCooldown = mega ? 0.85 : 0.62;
  cow.megaMooTimer = mega ? 0.85 : 0;
  cow.cowmouflaged = false;
  cow.stillTime = 0;
  world.screenShake = Math.max(world.screenShake, mega ? 11 : fromCowmouflage ? 6 : 3.5);
  if (mega) {
    world.hitStopTimer = Math.max(world.hitStopTimer, 0.042);
  }

  // Hard Mode Level 6 personality: Baron Von Wool sweeps toward clouds you just mooed from!
  if (world.level === 6 && world.hardMode && fromCowmouflage && farmer.mode === 'PATROL') {
    farmer.investigateX = cow.x;
    farmer.investigateY = cow.y;
    farmer.investigateTimer = 4.2;
    farmer.calloutText = 'WHO MOOED IN THAT CLOUD?!';
    farmer.calloutTimer = 2.0;
  }

  const headX = cow.x + Math.cos(cow.yaw) * 24;
  const headY = cow.y + Math.sin(cow.yaw) * 24;

  spawnParticles(world, [
    {
      kind: 'mooRing',
      x: headX,
      y: headY,
      z: 24 + (cow.flightZ ?? 0),
      vx: 0,
      vy: 0,
      vz: 0,
      size: 16,
      maxSize: (fromCowmouflage ? 182 : 148) * radiusMult,
      life: 0,
      maxLife: mega ? 0.64 : 0.48,
      color: mega ? '#ffe07d' : fromCowmouflage ? '#f4c55b' : '#f4ebd8',
      rot: 0,
      vrot: 0,
    },
    {
      kind: 'mooRing',
      x: headX,
      y: headY,
      z: 24 + (cow.flightZ ?? 0),
      vx: 0,
      vy: 0,
      vz: 0,
      size: 8,
      maxSize: (fromCowmouflage ? 124 : 98) * radiusMult,
      life: -0.09,
      maxLife: mega ? 0.56 : 0.44,
      color: mega ? '#fff4c8' : '#e58e49',
      rot: 0,
      vrot: 0,
    },
  ]);

  spawnWoolBurst(
    world,
    headX,
    headY,
    mega ? 22 : fromCowmouflage ? 14 : 9,
    mega
      ? ['#ffe07d', '#fff8d6', '#e58e49', '#f4ebd8']
      : ['#d97836', '#f2cca0', '#b8541c', '#f4ebd8'],
    mega ? 1.35 : fromCowmouflage ? 1.05 : 0.8
  );

  for (const t of world.trees) {
    if (dist(cow.x, cow.y, t.x, t.y) < 280 * radiusMult) t.shiver = 1.0;
  }
  for (const h of world.hideSpots) {
    if (dist(cow.x, cow.y, h.x, h.y) < 195 * radiusMult) h.wobble = 1.0;
  }

  if (world.level === 1) {
    const clMidX = (world.clothesline.leftX + world.clothesline.rightX) * 0.5;
    if (dist(cow.x, cow.y, clMidX, world.clothesline.y) < 130) {
      world.clothesline.sway = 1.0;
    }
  } else if (world.level === 2) {
    if (dist(cow.x, cow.y, world.bandstand.x, world.bandstand.y) < 155) {
      crashBandstand(world);
    }
  } else if (world.level >= 3) {
    const g = world.gadget;
    if (dist(cow.x, cow.y, g.x, g.y) < 155) {
      activateLevelGadget(world);
    }
    // Check Disguise Finale Moo on the Level 3/4/5 Finale Stage!
    const dFin = dist(cow.x, cow.y, g.finaleX, g.finaleY);
    if (dFin < 145 && !g.finalePerformed) {
      if (world.level === 3 && cow.disguise === 'nessie') {
        g.finalePerformed = true;
        world.todos.nessieHoax = true;
        spawnVictoryConfetti(world, cow.x, cow.y);
        for (const v of world.villagers) {
          v.cheerTimer = 4.0;
          v.jumpZ = 2;
          v.jumpVz = 230;
          v.calloutText = v.role === 'tourist' ? 'IT’S NESSIE!! SNAP A PIC!!' : 'THE LOCH MONSTER!!';
          v.calloutTimer = 3.4;
        }
        farmer.calloutText = 'BLIMEY! NESSIE IS REAL?!';
        farmer.calloutTimer = 3.2;
      } else if (world.level === 4 && cow.disguise === 'royal') {
        g.finalePerformed = true;
        world.todos.royalMoo = true;
        spawnVictoryConfetti(world, cow.x, cow.y);
        for (const v of world.villagers) {
          v.cheerTimer = 4.0;
          v.jumpZ = 2;
          v.jumpVz = 220;
          v.calloutText =
            v.role === 'corgi'
              ? 'YAP! HAIL QUEEN COO!'
              : v.role === 'guard'
                ? 'LONG LIVE HER MOO-JESTY!'
                : 'SO REGAL!!';
          v.calloutTimer = 3.4;
        }
        farmer.calloutText = 'YOUR... YOUR FLUFFY MAJESTY?!';
        farmer.calloutTimer = 3.2;
      } else if (world.level === 5 && cow.disguise === 'aviator') {
        g.finalePerformed = true;
        world.todos.skyFinale = true;
        g.deckTiltVel = -0.65;
        spawnVictoryConfetti(world, cow.x, cow.y);
        for (const v of world.villagers) {
          v.cheerTimer = 4.5;
          v.jumpZ = 2;
          v.jumpVz = 240;
          v.calloutText =
            v.role === 'clocksheep'
              ? 'BAAA-RILLIANT FLIGHT!!'
              : 'THE COW JUMPED THE MOON!!';
          v.calloutTimer = 3.6;
        }
        farmer.calloutText = 'IMPOSSIBLE! AERODYNAMIC COO!!';
        farmer.calloutTimer = 3.4;
      } else if (world.level === 6) {
        g.finalePerformed = true;
        world.todos.moonLeapFinale = true;
        spawnVictoryConfetti(world, cow.x, cow.y);
        farmer.calloutText = 'THE COW JUMPED OVER THE MOON!!';
        farmer.calloutTimer = 3.8;
      }
    }

    // Level 6: Sky-Moo shockwave also bounces nearby Hot-Air Balloons!
    if (world.level === 6) {
      for (const b of world.skyBalloons) {
        const dB = dist(cow.x, cow.y, b.x, b.y);
        if (dB < 175) {
          const awayA = Math.atan2(b.y - cow.y, b.x - cow.x);
          b.vx = Math.cos(awayA) * 285;
          b.vy = Math.sin(awayA) * 285;
          b.wobble = 1.0;
          soundEngine.playBalloonBounce();
          spawnWoolBurst(world, b.x, b.y, 10, ['#b6342c', '#f4d274', '#3b8c8a', '#ffffff'], 0.9);
          if (!b.bumped) {
            b.bumped = true;
            world.todos.balloonsBumped = world.skyBalloons.filter((u) => u.bumped).length;
          }
        }
      }
    }
  }

  // Gentle controlled Moo-nudge on nearby loose props (Mega-Moo blasts farther!)
  const pushMult = mega ? 1.55 : 1.0;
  if (!world.tin.heldByFarmer && !world.tin.inPond) {
    const dtin = dist(cow.x, cow.y, world.tin.x, world.tin.y);
    if (dtin < 96 * radiusMult) {
      const a = Math.atan2(world.tin.y - cow.y, world.tin.x - cow.x);
      world.tin.vx = Math.cos(a) * 165 * pushMult;
      world.tin.vy = Math.sin(a) * 165 * pushMult;
      world.tin.vz = Math.max(world.tin.vz, 95 * pushMult);
      world.tin.vrot += (Math.random() - 0.5) * 8;
      clampPropSpeed(world.tin);
      soundEngine.playTinBounce(0.85);
    }
  }
  if (!world.cap.wornByFarmer && !world.cap.inPond) {
    const dcap = dist(cow.x, cow.y, world.cap.x, world.cap.y);
    if (dcap < 98 * radiusMult) {
      const a = Math.atan2(world.cap.y - cow.y, world.cap.x - cow.x);
      world.cap.vx = Math.cos(a) * 150 * pushMult;
      world.cap.vy = Math.sin(a) * 150 * pushMult;
      world.cap.vz = Math.max(world.cap.vz, 95 * pushMult);
      world.cap.vrot += (Math.random() - 0.5) * 9;
      clampPropSpeed(world.cap);
      soundEngine.playCapBoop();
    }
  }
  for (const v of world.veggies) {
    if (v.inPond) continue;
    const dv = dist(cow.x, cow.y, v.x, v.y);
    if (v.giant) {
      if (dv < 126 * radiusMult && !world.todos.pumpkinOnTable) {
        const a = Math.atan2(v.y - cow.y, v.x - cow.x);
        v.vx = Math.cos(a) * 84 * (mega ? 1.35 : 1.0);
        v.vy = Math.sin(a) * 84 * (mega ? 1.35 : 1.0);
        v.vz = 0;
        v.rollHeading = a;
        soundEngine.playVeggieBoop(0.55);
      }
      continue;
    }
    if (dv < 98 * radiusMult) {
      const a = Math.atan2(v.y - cow.y, v.x - cow.x);
      v.vx = Math.cos(a) * 155 * pushMult;
      v.vy = Math.sin(a) * 155 * pushMult;
      v.vz = Math.max(v.vz, 90 * pushMult);
      v.vrot += (Math.random() - 0.5) * 8;
      clampPropSpeed(v);
      soundEngine.playVeggieBoop(0.75);
    }
  }

  const farmerDist = dist(cow.x, cow.y, farmer.x, farmer.y);
  const startleRadius = (fromCowmouflage ? 205 : 162) * (mega ? 1.38 : 1.0);
  const canStartle =
    !farmer.insideCottage &&
    farmerDist < startleRadius &&
    (farmer.mode === 'PATROL' ||
      farmer.mode === 'RETRIEVE' ||
      farmer.mode === 'FIX_CAP' ||
      farmer.mode === 'FIX_LAUNDRY' ||
      (farmer.mode === 'DISMAY' && fromCowmouflage) ||
      (farmer.mode === 'SHOO' && fromCowmouflage));

  if (mega) {
    soundEngine.playMegaMoo();
  } else {
    soundEngine.playMoo(canStartle || fromCowmouflage);
  }

  if (canStartle) {
    startleFarmer(world, fromCowmouflage);
  }

  // Startle, photobomb, herd, or wind up nearby Villagers / Tourists / Corgis / Clockwork Sheep!
  for (const v of world.villagers) {
    const dv = dist(cow.x, cow.y, v.x, v.y);
    if (dv < 225 * (mega ? 1.45 : 1.0)) {
      v.jumpZ = Math.max(v.jumpZ, 2);
      v.jumpVz = Math.max(v.jumpVz, 200);

      // Level 2: Ruffle 4 bustling Fairgoers with a Moo!
      if (world.level === 2 && !v.ruffled) {
        v.ruffled = true;
        world.todos.fairgoersRuffled = world.villagers.filter((u) => u.ruffled).length;
      }

      if (v.role === 'tourist' && world.level === 3) {
        if (cow.disguise === 'nessie') {
          v.fooledByNessie = true;
          v.cheerTimer = 3.2;
          v.calloutText = "IT'S NESSIE!! SNAP A PIC!!";
          v.calloutTimer = 2.8;
          soundEngine.playCameraSnap();
          spawnWoolBurst(world, v.x, v.y, 12, ['#ffffff', '#fff7d6', '#9fd3f0'], 0.95);
          world.todos.touristsFooled = world.villagers.filter(
            (u) => u.role === 'tourist' && u.fooledByNessie
          ).length;
        } else {
          v.panicTimer = 1.6;
          v.calloutText = "Cute cow... where's Nessie?";
          v.calloutTimer = 2.5;
          soundEngine.playVillagerGasp(false);
        }
      } else if (v.role === 'kid') {
        v.cheerTimer = 2.5;
        v.calloutText = 'A FLUFFY COO!!';
        v.calloutTimer = 2.2;
        soundEngine.playVillagerGasp(true);
      } else if (v.role === 'corgi') {
        if (!v.onRedCarpet) {
          v.followingCow = true;
          v.calloutText = 'YAP! FOLLOWING YOU!';
        } else {
          v.calloutText = 'YAP YAP!!';
        }
        v.cheerTimer = 1.6;
        v.calloutTimer = 2.2;
        soundEngine.playCorgiBark();
      } else if (v.role === 'clocksheep') {
        if (!v.woundUp) {
          windClockworkSheep(world, v);
        } else {
          v.cheerTimer = 2.4;
          v.calloutText = 'WHIRR-BAAA!';
          v.calloutTimer = 2.0;
          soundEngine.playClockworkWind();
        }
      } else {
        v.panicTimer = 2.6;
        v.calloutText =
          v.role === 'piper'
            ? 'OCH! ME TUNES!'
            : v.role === 'baker'
              ? 'JUDGE!! A LOOSE COO!'
              : v.role === 'elder'
                ? 'BLESS ME KILT!'
                : v.role === 'guard'
                  ? cow.disguise === 'royal'
                    ? 'SALUTE, YOUR MOO-JESTY!'
                    : 'HALT, FLUFFY BEAST!'
                  : 'GOODNESS GRACIOUS!';
        v.calloutTimer = 2.3;
        soundEngine.playVillagerGasp(false);
        spawnSweatDrops(world, v.x, v.y, 4);

        if (v.role === 'baker' && farmer.mode === 'PATROL' && !cow.cowmouflaged) {
          farmer.mode = 'SHOO';
          farmer.modeTimer = 3.4;
          farmer.calloutText = 'HOLD ON, MAIRI! COMING!';
          farmer.calloutTimer = 2.0;
          soundEngine.playShoo();
        }
      }
    }
  }
}

function startleFarmer(world: WorldState, ambushBonus: boolean): void {
  const farmer = world.farmer;
  const cow = world.cow;

  farmer.mode = 'STARTLED';
  farmer.modeTimer = world.hardMode ? 0.56 : 0.72;
  farmer.suspicion = 0;
  farmer.suspicionPlucked = false;
  farmer.fixTimer = 0;
  farmer.jumpZ = 1;
  farmer.jumpVz = ambushBonus ? 280 : 240;
  farmer.calloutText = ambushBonus ? 'OCH!!' : 'GAH!';
  farmer.calloutTimer = 1.4;
  world.screenShake = 9;
  world.hitStopTimer = Math.max(world.hitStopTimer, 0.044);
  world.startledFarmerOnce = true;

  if (world.level === 3 && ambushBonus && !world.todos.ambushCaptain) {
    world.todos.ambushCaptain = true;
    farmer.calloutText = 'BLIMEY! AMBUSHED BY A BUSH?!';
    farmer.calloutTimer = 2.4;
  } else if (world.level === 6 && ambushBonus && !world.todos.ambushSkyBaron) {
    world.todos.ambushSkyBaron = true;
    farmer.calloutText = 'MY PROPELLER!! AMBUSHED BY A CLOUD?!';
    farmer.calloutTimer = 2.6;
  }

  soundEngine.playStartleGrunt();
  spawnSweatDrops(world, farmer.x, farmer.y, 8);

  const awayAngle = Math.atan2(farmer.y - cow.y, farmer.x - cow.x);

  if (farmer.hasTin) {
    farmer.hasTin = false;
    world.tin.heldByFarmer = false;
    const toPondAngle = Math.atan2(world.pond.y - farmer.y, world.pond.x - farmer.x);
    const mixAngle = awayAngle * 0.4 + toPondAngle * 0.6;
    world.tin.x = farmer.x + Math.cos(mixAngle) * 24;
    world.tin.y = farmer.y + Math.sin(mixAngle) * 24;
    world.tin.z = 32;
    world.tin.vx = Math.cos(mixAngle) * 115;
    world.tin.vy = Math.sin(mixAngle) * 115;
    world.tin.vz = 155;
    world.tin.vrot = (Math.random() > 0.5 ? 1 : -1) * 7;
    clampPropSpeed(world.tin);
  }

  if (farmer.hasCap) {
    knockFarmerCapOff(world, awayAngle, false);
  }
}

function canFarmerSeeCow(world: WorldState): boolean {
  const farmer = world.farmer;
  const cow = world.cow;
  if (!world.started || cow.cowmouflaged || farmer.insideCottage) return false;

  const dx = cow.x - farmer.x;
  const dy = cow.y - farmer.y;
  const d = Math.hypot(dx, dy);
  const cowSpeed = Math.hypot(cow.vx, cow.vy);

  const baseRange =
    world.level === 6 ? (cowSpeed > 28 ? 225 : 165) : cowSpeed > 28 ? 200 : 140;
  const sightRange = baseRange * (world.hardMode ? 1.3 : 1.0);
  if (d > sightRange) return false;

  const angleToCow = Math.atan2(dy, dx);
  let diff = angleToCow - farmer.lookAngle;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;

  return Math.abs(diff) < (world.hardMode ? 0.84 : 0.72);
}

function handleCowCaught(
  world: WorldState,
  callbacks: StepCallbacks,
  customReason?: string
): void {
  const cow = world.cow;
  const farmer = world.farmer;

  // Puff of wool at caught spot
  spawnWoolBurst(world, cow.x, cow.y, 14, ['#d97836', '#f2cca0', '#f4ebd8', '#b6342c'], 1.1);
  soundEngine.playCaughtBusted();

  world.caughtCount += 1;
  world.caughtTimer = 2.3;
  world.screenShake = 11;

  // Tangible comedic setbacks (keeps checked-off tasks intact, resets active loose heist!)
  const reclaimed: string[] = [];
  if (!world.tin.heldByFarmer && !world.tin.inPond) {
    farmer.hasTin = true;
    world.tin.heldByFarmer = true;
    world.tin.vx = 0;
    world.tin.vy = 0;
    world.tin.vz = 0;
    reclaimed.push(
      world.level === 2
        ? 'Prize Pie reclaimed'
        : world.level === 3
          ? 'Haggis Trophy reclaimed'
          : world.level === 4
            ? 'Royal Tea reclaimed'
            : world.level === 5
              ? 'Mega Shortbread reclaimed'
              : 'Shortbread reclaimed'
    );
  }
  if (!farmer.hasCap && !world.cap.inPond) {
    farmer.hasCap = true;
    world.cap.wornByFarmer = true;
    world.cap.vx = 0;
    world.cap.vy = 0;
    world.cap.vz = 0;
    reclaimed.push(
      world.level === 2
        ? 'Toque snatched back'
        : world.level === 3
          ? 'Captain Hat reclaimed'
          : world.level === 4
            ? 'Powdered Wig reclaimed'
            : world.level === 5
              ? 'Goggles reclaimed'
              : 'Cap snatched back'
    );
  }

  // On Levels 1 & 5, nudge one loose un-dunked prop closest to target back toward its spawn patch!
  if (world.level === 1 || world.level === 5) {
    let closestVeggie: VeggieProp | null = null;
    let closestDist = 9999;
    for (const v of world.veggies) {
      if (v.inPond) continue;
      const d = dist(v.x, v.y, world.pond.x, world.pond.y);
      if (d < closestDist && d < 620) {
        closestDist = d;
        closestVeggie = v;
      }
    }
    if (closestVeggie) {
      closestVeggie.x = world.garden.x + world.garden.w * 0.5 + (Math.random() - 0.5) * 90;
      closestVeggie.y = world.garden.y + world.garden.h * 0.5 + (Math.random() - 0.5) * 60;
      closestVeggie.vx = 0;
      closestVeggie.vy = 0;
      closestVeggie.z = 0;
      closestVeggie.vz = 0;
    }
  }

  // Respawn Angus at each level's bespoke entrance!
  if (world.level === 1) {
    cow.x = 340;
    cow.y = 565;
    cow.yaw = 0;
  } else if (world.level === 2) {
    cow.x = 1050;
    cow.y = 1140;
    cow.yaw = -Math.PI * 0.5;
  } else if (world.level === 3) {
    cow.x = 310;
    cow.y = 690;
    cow.yaw = 0;
  } else if (world.level === 4) {
    cow.x = 1050;
    cow.y = 1175;
    cow.yaw = -Math.PI * 0.5;
  } else if (world.level === 5) {
    cow.x = 515;
    cow.y = 700;
    cow.yaw = 0;
  } else {
    cow.x = 365;
    cow.y = 700;
    cow.yaw = 0;
    cow.flightZ = 58;
  }
  cow.vx = 0;
  cow.vy = 0;
  cow.chargeTimer = 0;
  cow.cowmouflaged = false;
  cow.shooPushTimer = 0.72;
  spawnWoolBurst(world, cow.x, cow.y, 10, ['#f4ebd8', '#dce2c0', '#d97836'], 0.85);

  const hideTip =
    world.level === 3
      ? 'Use Cowmouflage in rope coils or heather!'
      : world.level === 4
        ? 'Pose still on a Royal Topiary Plinth or wear the Crown!'
        : world.level === 5 || world.level === 6
          ? 'Hover still inside a fluffy Wool Cloud!'
          : 'Use Cowmouflage in hay or heather.';

  const reason =
    customReason ??
    (reclaimed.length > 0 ? `Shooed to the entrance · ${reclaimed[0]}!` : `Shooed back! ${hideTip}`);
  world.caughtReason = reason;

  farmer.mode = 'PATROL';
  farmer.modeTimer = 0;
  farmer.annoyedTimer = 2.4;
  farmer.calloutText =
    world.level === 2
      ? 'CAUGHT YE! OUT TO THE GATE!'
      : world.level === 3
        ? 'OFF MY PIER, STOWAWAY!'
        : world.level === 4
          ? 'GUARDS! REMOVE THIS BOVINE!'
          : world.level === 5
            ? 'BACK TO CARGO HOLD, COO!'
            : world.level === 6
              ? 'OUT OF MY AIRSPACE, FLYING COO!'
              : 'BUSTED! BACK TO THE CORNER!';
  farmer.calloutTimer = 2.8;

  callbacks.onCaught?.(reason, world.caughtCount);
}

function updateFarmer(world: WorldState, dt: number, callbacks: StepCallbacks): void {
  const farmer = world.farmer;
  const cow = world.cow;

  farmer.calloutTimer = Math.max(0, farmer.calloutTimer - dt);
  farmer.annoyedTimer = Math.max(0, farmer.annoyedTimer - dt);
  farmer.peekTimer = Math.max(0, farmer.peekTimer - dt);
  if (farmer.calloutTimer <= 0) {
    farmer.calloutText = null;
  }

  if (farmer.jumpZ > 0 || farmer.jumpVz > 0) {
    farmer.jumpZ += farmer.jumpVz * dt;
    farmer.jumpVz -= 780 * dt;
    if (farmer.jumpZ <= 0) {
      farmer.jumpZ = 0;
      farmer.jumpVz = 0;
    }
  }

  // Handle Level 1 Finale: Farmer is resting inside the cottage!
  if (farmer.mode === 'INSIDE_COTTAGE') {
    const doorX = world.cottage.x + world.cottage.w * 0.5;
    const doorY = world.cottage.porchY + 18;
    farmer.x = doorX;
    farmer.y = doorY;
    farmer.vx = 0;
    farmer.vy = 0;
    farmer.lookAngle = Math.PI * 0.5;
    farmer.yaw = Math.PI * 0.5;

    const dCowDoor = dist(cow.x, cow.y, doorX, doorY + 26);
    if (dCowDoor < 96 && farmer.peekTimer <= 0.1) {
      farmer.peekTimer = 2.6;
      if (!cow.disguisedAsMissus) {
        // Farmer sees through un-disguised Angus!
        farmer.annoyedTimer = 2.0;
        farmer.calloutText = 'NO COOS IN THE HOOSE!!';
        farmer.calloutTimer = 2.2;
        soundEngine.playShoo();
        const pushA = Math.atan2(cow.y - doorY, cow.x - doorX);
        cow.vx = Math.cos(pushA) * 240;
        cow.vy = Math.sin(pushA) * 240;
        cow.shooPushTimer = 0.25;
      } else if (!world.todos.getGateKey && !world.key.visible) {
        // Hilarious Mistaken Identity!! Farmer thinks Angus is Mrs. McWool!
        farmer.calloutText = "Oh, lovey! Lookin' shaggy—here's the Key!";
        farmer.calloutTimer = 4.6;
        soundEngine.playKeyJingle();
        spawnWoolBurst(world, doorX, doorY + 28, 12, ['#f8d568', '#e595a8', '#fff5e6'], 0.8);

        world.key.visible = true;
        world.key.carriedByCow = false;
        world.key.x = doorX;
        world.key.y = doorY + 34;
        world.key.z = 36;
        world.key.vx = (Math.random() - 0.5) * 45;
        world.key.vy = 95;
        world.key.vz = 155;
        world.key.vrot = 9;
      } else {
        farmer.calloutText = 'Have fun at the Fair, dear!';
        farmer.calloutTimer = 2.4;
      }
    }
    return;
  }

  // Only enter DISMAY once (fixes Level 3 softlock where dunking trophy before ambush locked Captain at pier!)
  if (
    world.level !== 4 &&
    world.tin.inPond &&
    !farmer.dismayedOnce &&
    farmer.mode !== 'DISMAY' &&
    farmer.mode !== 'RETREAT_HOME'
  ) {
    farmer.dismayedOnce = true;
    farmer.mode = 'DISMAY';
    farmer.modeTimer = 3.8;
    farmer.calloutText =
      world.level === 2
        ? 'MY PRIZE PIE!!'
        : world.level === 3
          ? 'ME GOLDEN HAGGIS!!'
          : world.level === 5
            ? 'MY MEGA SHORTBREAD!!'
            : 'MY SHORTBREAD!';
    farmer.calloutTimer = 4.2;
    farmer.annoyedTimer = 4.2;
    spawnSweatDrops(world, farmer.x, farmer.y, 7);
  }

  const patrolMult = world.hardMode ? 1.24 : 1.0;
  const chaseMult = world.hardMode ? 1.28 : 1.0;
  const recoverMult = world.hardMode ? 1.33 : 1.0;

  let targetVx = 0;
  let targetVy = 0;

  if (farmer.mode === 'RETREAT_HOME') {
    const doorX = world.cottage.x + world.cottage.w * 0.5;
    const doorY = world.cottage.porchY + 36;
    const dx = doorX - farmer.x;
    const dy = doorY - farmer.y;
    const d = Math.hypot(dx, dy);
    if (d > 26) {
      const spd = 135;
      targetVx = (dx / d) * spd;
      targetVy = (dy / d) * spd;
      farmer.lookAngle = Math.atan2(dy, dx);
    } else {
      farmer.mode = 'INSIDE_COTTAGE';
      farmer.insideCottage = true;
      farmer.vx = 0;
      farmer.vy = 0;
      farmer.calloutText = 'Need a nice cuppa tea...';
      farmer.calloutTimer = 2.6;
      soundEngine.playClothSnap();
      return;
    }
  } else if (farmer.mode === 'PATROL') {
    // Hard Mode Level 6: Baron Von Wool actively sweeps toward clouds Angus just mooed from!
    const investigatingCloud =
      world.level === 6 &&
      world.hardMode &&
      (farmer.investigateTimer ?? 0) > 0 &&
      farmer.investigateX !== undefined &&
      farmer.investigateY !== undefined;

    if (investigatingCloud) {
      farmer.investigateTimer = Math.max(0, (farmer.investigateTimer ?? 0) - dt);
      const ix = farmer.investigateX! - farmer.x;
      const iy = farmer.investigateY! - farmer.y;
      const id = Math.hypot(ix, iy);
      if (id < 56) {
        farmer.investigateTimer = 0;
      } else {
        const spd = 175 * patrolMult;
        targetVx = (ix / id) * spd;
        targetVy = (iy / id) * spd;
        farmer.lookAngle = Math.atan2(iy, ix);
      }
    } else {
      const wp = world.patrolWaypoints[farmer.waypointIndex];
      const dx = wp.x - farmer.x;
      const dy = wp.y - farmer.y;
      const d = Math.hypot(dx, dy);

      if (d < (world.level === 6 ? 42 : 22)) {
        farmer.waypointIndex = (farmer.waypointIndex + 1) % world.patrolWaypoints.length;
      } else {
        const spd = (world.level === 6 ? 148 : 92) * patrolMult;
        targetVx = (dx / d) * spd;
        targetVy = (dy / d) * spd;
        farmer.lookAngle = Math.atan2(dy, dx);
      }
    }

    // Level 4 Statue Stealth: fool Lady McFluff by freezing on a Royal Topiary Plinth!
    if (
      world.level === 4 &&
      cow.cowmouflaged &&
      cow.hideKind === 'topiary' &&
      !world.todos.fooledGuardAsStatue &&
      dist(farmer.x, farmer.y, cow.x, cow.y) < 250
    ) {
      world.todos.fooledGuardAsStatue = true;
      farmer.calloutText = 'Exquisite topiary shrub!';
      farmer.calloutTimer = 2.8;
      spawnWoolBurst(world, cow.x, cow.y, 10, ['#f8d568', '#64a35c', '#ffffff'], 0.8);
    }

    if (
      world.level !== 6 &&
      !farmer.hasCap &&
      !world.cap.inPond &&
      dist(farmer.x, farmer.y, world.cap.x, world.cap.y) < 560
    ) {
      farmer.suspicion = 0;
      farmer.suspicionPlucked = false;
      farmer.mode = 'FIX_CAP';
      farmer.annoyedTimer = 2.6;
      farmer.calloutText = world.level === 2 ? 'MY TOQUE!!' : 'MY CAP!!';
      farmer.calloutTimer = 1.6;
      soundEngine.playAnnoyedGrumble();
    } else if (
      world.level === 1 &&
      !world.clothesline.sweaterHanging &&
      dist(farmer.x, farmer.y, world.clothesline.sweaterX, world.clothesline.sweaterY) < 540
    ) {
      farmer.suspicion = 0;
      farmer.suspicionPlucked = false;
      farmer.mode = 'FIX_LAUNDRY';
      farmer.annoyedTimer = 2.6;
      farmer.calloutText = 'MY SWEATER!!';
      farmer.calloutTimer = 1.8;
      soundEngine.playAnnoyedGrumble();
    } else if (canFarmerSeeCow(world)) {
      // Yellow '?' Double-Take Suspicion Meter before flipping into full SHOO chase!
      const doubleTakeDur = world.hardMode ? 0.28 : 0.44;
      if (!farmer.suspicionPlucked) {
        farmer.suspicionPlucked = true;
        soundEngine.playSuspicionPluck();
      }
      farmer.suspicion = Math.min(1, farmer.suspicion + dt / doubleTakeDur);
      farmer.lookAngle = Math.atan2(cow.y - farmer.y, cow.x - farmer.x);
      targetVx *= 0.35;
      targetVy *= 0.35;

      if (farmer.suspicion >= 1) {
        farmer.suspicion = 0;
        farmer.suspicionPlucked = false;
        farmer.mode = 'SHOO';
        farmer.modeTimer = world.hardMode ? 4.4 : 3.8;
        farmer.annoyedTimer = 1.6;
        farmer.calloutText =
          world.level === 2
            ? 'OI! STOP THAT COO!'
            : world.level === 6
              ? 'TALLY-HO! ROGUE FLYING COO!'
              : 'OI! STOP RIGHT THERE!';
        farmer.calloutTimer = 2.0;
        soundEngine.playShoo();
        spawnSweatDrops(world, farmer.x, farmer.y, 4);
      }
    } else if (farmer.suspicion > 0) {
      farmer.suspicion = Math.max(0, farmer.suspicion - dt * 1.45);
      if (farmer.suspicion <= 0.02) {
        farmer.suspicion = 0;
        farmer.suspicionPlucked = false;
      }
    }
  } else if (farmer.mode === 'FIX_CAP') {
    if (farmer.hasCap || world.cap.inPond) {
      farmer.mode = 'PATROL';
      if (world.cap.inPond) {
        farmer.calloutText = 'ME SOGGY TOQUE!!';
        farmer.calloutTimer = 2.2;
      }
    } else {
      const dx = world.cap.x - farmer.x;
      const dy = world.cap.y - farmer.y;
      const d = Math.hypot(dx, dy);
      if (d > 28) {
        const spd = 114 * patrolMult;
        targetVx = (dx / d) * spd;
        targetVy = (dy / d) * spd;
        farmer.lookAngle = Math.atan2(dy, dx);
        farmer.annoyedTimer = Math.max(farmer.annoyedTimer, 0.4);
      } else {
        farmer.fixTimer += dt * recoverMult;
        farmer.annoyedTimer = Math.max(farmer.annoyedTimer, 0.5);
        if (farmer.fixTimer > 1.15) {
          farmer.hasCap = true;
          world.cap.wornByFarmer = true;
          farmer.fixTimer = 0;
          farmer.mode = 'PATROL';
          farmer.calloutText = 'Hmph! Better.';
          farmer.calloutTimer = 1.3;
          soundEngine.playCapBoop();
        }
      }
    }
  } else if (farmer.mode === 'FIX_LAUNDRY') {
    const cl = world.clothesline;
    if (cl.sweaterHanging) {
      farmer.mode = 'PATROL';
    } else {
      const dx = cl.sweaterX - farmer.x;
      const dy = cl.sweaterY - farmer.y;
      const d = Math.hypot(dx, dy);
      if (d > 36) {
        const spd = 108 * patrolMult;
        targetVx = (dx / d) * spd;
        targetVy = (dy / d) * spd;
        farmer.lookAngle = Math.atan2(dy, dx);
        farmer.annoyedTimer = Math.max(farmer.annoyedTimer, 0.4);
      } else {
        farmer.fixTimer += dt * recoverMult;
        farmer.annoyedTimer = Math.max(farmer.annoyedTimer, 0.5);
        if (farmer.fixTimer > 1.85) {
          cl.sweaterHanging = true;
          cl.sweaterX = cl.leftX + (cl.rightX - cl.leftX) * 0.36;
          cl.sweaterY = cl.y;
          cl.sweaterZ = 52;
          cl.sweaterVx = 0;
          cl.sweaterVy = 0;
          cl.sweaterVz = 0;
          cl.sweaterRot = 0;
          cl.sway = 0.6;
          farmer.fixTimer = 0;
          farmer.mode = 'PATROL';
          farmer.calloutText = 'There! Pinned.';
          farmer.calloutTimer = 1.4;
          soundEngine.playClothSnap();
        }
      }
    }
  } else if (farmer.mode === 'SHOO') {
    farmer.modeTimer -= dt;
    farmer.annoyedTimer = Math.max(farmer.annoyedTimer, 0.35);
    const dx = cow.x - farmer.x;
    const dy = cow.y - farmer.y;
    const d = Math.hypot(dx, dy);
    farmer.lookAngle = Math.atan2(dy, dx);

    if (cow.cowmouflaged) {
      farmer.mode = 'PATROL';
      farmer.calloutText =
        world.level === 6 ? 'Eh?! Vanished into the clouds!' : "Eh? Where'd that coo go?!";
      farmer.calloutTimer = 2.0;
    } else if (d > (world.hardMode ? 430 : 350) || farmer.modeTimer <= 0) {
      farmer.mode = 'PATROL';
      farmer.calloutText = 'Hmph! Stay out of sight!';
      farmer.calloutTimer = 1.6;
    } else {
      const spd = (world.level === 6 ? 215 : 172) * chaseMult;
      targetVx = (dx / Math.max(1, d)) * spd;
      targetVy = (dy / Math.max(1, d)) * spd;

      farmer.sweatTimer += dt;
      if (farmer.sweatTimer > 0.32) {
        farmer.sweatTimer = 0;
        spawnSweatDrops(world, farmer.x, farmer.y, 1);
      }

      if (d < (world.level === 6 ? 68 : 54) && cow.chargeTimer <= 0 && world.caughtTimer <= 0) {
        handleCowCaught(world, callbacks);
      }
    }
  } else if (farmer.mode === 'STARTLED') {
    farmer.modeTimer -= dt * recoverMult;
    const away = Math.atan2(farmer.y - cow.y, farmer.x - cow.x);
    targetVx = Math.cos(away) * 62;
    targetVy = Math.sin(away) * 62;

    farmer.sweatTimer += dt;
    if (farmer.sweatTimer > 0.16) {
      farmer.sweatTimer = 0;
      spawnSweatDrops(world, farmer.x, farmer.y, 2);
    }
    if (farmer.modeTimer <= 0) {
      farmer.mode = 'PANIC';
      farmer.modeTimer = world.level === 6 ? 3.2 : 4.6;
      farmer.calloutText =
        world.level === 2
          ? 'A COW AT THE FAIR!'
          : world.level === 6
            ? 'MAYDAY! TAILSPINNING!!'
            : 'HELP! A COO!';
      farmer.calloutTimer = 1.9;
    }
  } else if (farmer.mode === 'PANIC') {
    farmer.modeTimer -= dt * recoverMult;
    const away = Math.atan2(farmer.y - cow.y, farmer.x - cow.x);
    const wiggle = Math.sin(world.time * 6.5) * 1.05;
    const spd = (world.level === 6 ? 185 : 142) * patrolMult;
    targetVx = Math.cos(away + wiggle) * spd;
    targetVy = Math.sin(away + wiggle) * spd;
    farmer.lookAngle = Math.atan2(targetVy, targetVx);

    farmer.sweatTimer += dt;
    if (farmer.sweatTimer > 0.24) {
      farmer.sweatTimer = 0;
      spawnSweatDrops(world, farmer.x, farmer.y, 2);
    }

    if (farmer.modeTimer <= 0) {
      if (world.level === 6) {
        farmer.mode = 'PATROL';
        farmer.calloutText = 'Stabilized! Back on patrol!';
        farmer.calloutTimer = 1.8;
      } else {
        farmer.mode = 'RETRIEVE';
        farmer.calloutText = world.level === 2 ? 'My pie!' : 'My tin!';
        farmer.calloutTimer = 1.5;
      }
    }
  } else if (farmer.mode === 'RETRIEVE') {
    const tx = world.tin.x;
    const ty = world.tin.y;
    const dx = tx - farmer.x;
    const dy = ty - farmer.y;
    const d = Math.hypot(dx, dy);

    if (d > 1) {
      const spd = 102 * patrolMult;
      targetVx = (dx / d) * spd;
      targetVy = (dy / d) * spd;
      farmer.lookAngle = Math.atan2(dy, dx);
    }

    if (
      !farmer.hasCap &&
      !world.cap.inPond &&
      dist(farmer.x, farmer.y, world.cap.x, world.cap.y) < 38
    ) {
      farmer.hasCap = true;
      world.cap.wornByFarmer = true;
      soundEngine.playCapBoop();
    }

    if (d < 38 && world.tin.z < 14 && !world.tin.inPond) {
      farmer.hasTin = true;
      world.tin.heldByFarmer = true;
      farmer.mode = 'PATROL';
      farmer.calloutText = 'Phew! Safe!';
      farmer.calloutTimer = 1.4;
      soundEngine.playTinBounce(0.5);
    }
  } else if (farmer.mode === 'DISMAY') {
    const shoreX =
      world.level === 1 || world.level === 3 || world.level === 4
        ? world.pond.dock.x + 56
        : world.pond.x - world.pond.rx - 44;
    const shoreY =
      world.level === 1 || world.level === 3 || world.level === 4
        ? world.pond.dock.y + 36
        : world.pond.y;
    const dx = shoreX - farmer.x;
    const dy = shoreY - farmer.y;
    const d = Math.hypot(dx, dy);
    if (d > 18) {
      targetVx = (dx / d) * 124;
      targetVy = (dy / d) * 124;
      farmer.lookAngle = Math.atan2(dy, dx);
    } else {
      farmer.lookAngle = Math.atan2(world.tin.y - farmer.y, world.tin.x - farmer.x);
    }
    farmer.sweatTimer += dt;
    if (farmer.sweatTimer > 0.52) {
      farmer.sweatTimer = 0;
      spawnSweatDrops(world, farmer.x, farmer.y, 1);
    }
    // On Level 3, if ambushCaptain isn't done yet, Captain MacMist resumes patrolling after dismaying!
    if (world.level === 3 && !world.todos.ambushCaptain) {
      farmer.modeTimer -= dt;
      if (farmer.modeTimer <= 0) {
        farmer.mode = 'PATROL';
        farmer.calloutText = "WHERE'S THAT SNEAKY COO?!";
        farmer.calloutTimer = 2.6;
      }
    }
  }

  farmer.vx += (targetVx - farmer.vx) * Math.min(1, (world.level === 6 ? 5.5 : 9) * dt);
  farmer.vy += (targetVy - farmer.vy) * Math.min(1, (world.level === 6 ? 5.5 : 9) * dt);
  farmer.x += farmer.vx * dt;
  farmer.y += farmer.vy * dt;

  farmer.x = clamp(farmer.x, WALL_MIN_X + 20, WALL_MAX_X - 20);
  farmer.y = clamp(farmer.y, WALL_MIN_Y + 20, WALL_MAX_Y - 20);
  if (world.level !== 6) {
    [farmer.x, farmer.y] = pushOutOfCottageBase(farmer.x, farmer.y, world.cottage, 22);
    [farmer.x, farmer.y] = pushOutOfPond(farmer.x, farmer.y, world.pond, 16);
  }
  if (world.level === 2) {
    [farmer.x, farmer.y] = pushOutOfTrunk(farmer.x, farmer.y, world.bandstand.x, world.bandstand.y, 86);
  } else if (world.level >= 3) {
    [farmer.x, farmer.y] = pushOutOfTrunk(farmer.x, farmer.y, world.gadget.x, world.gadget.y, 72);
  }

  for (const t of world.trees) {
    [farmer.x, farmer.y] = pushOutOfTrunk(farmer.x, farmer.y, t.x, t.y, 22 * t.scale);
  }
  if (world.level !== 6) {
    for (const h of world.hideSpots) {
      const dx = farmer.x - h.x;
      const dy = farmer.y - h.y;
      const d = Math.hypot(dx, dy);
      const minD = h.rx * 0.72;
      if (d < minD && d > 0.001) {
        farmer.x += (dx / d) * (minD - d) * 0.6;
        farmer.y += (dy / d) * (minD - d) * 0.6;
      }
    }
  }

  farmer.yaw = dampAngle(farmer.yaw, farmer.lookAngle, world.level === 6 ? 7 : 12, dt);
  if (Math.abs(farmer.vx) > 8) {
    farmer.facing = farmer.vx > 0 ? 1 : -1;
  }
  farmer.visualFlip = Math.cos(farmer.yaw) >= 0 ? 1 : -1;

  const spd = Math.hypot(farmer.vx, farmer.vy);
  if (world.level !== 6 && spd > 18 && farmer.jumpZ <= 1) {
    farmer.walkCycle += dt * (spd / 16);
    farmer.stepTimer += dt * (spd / 95);
    if (farmer.stepTimer >= 0.36) {
      farmer.stepTimer = 0;
      soundEngine.playFootstep(false);
    }
  }
}

function updateVillagers(
  world: WorldState,
  dt: number,
  callbacks: StepCallbacks
): void {
  const cow = world.cow;
  const judge = world.farmer;

  for (const v of world.villagers) {
    v.calloutTimer = Math.max(0, v.calloutTimer - dt);
    v.panicTimer = Math.max(0, v.panicTimer - dt);
    v.cheerTimer = Math.max(0, v.cheerTimer - dt);
    v.alertCooldown = Math.max(0, v.alertCooldown - dt);
    if (v.calloutTimer <= 0) v.calloutText = null;

    if (v.jumpZ > 0 || v.jumpVz > 0) {
      v.jumpZ += v.jumpVz * dt;
      v.jumpVz -= 740 * dt;
      if (v.jumpZ <= 0) {
        v.jumpZ = 0;
        v.jumpVz = 0;
      }
    }

    let targetVx = 0;
    let targetVy = 0;
    const dCow = dist(v.x, v.y, cow.x, cow.y);

    // Level 5: Charging into a Clockwork Sheep overwinds its brass key!
    if (
      world.level === 5 &&
      v.role === 'clocksheep' &&
      !v.woundUp &&
      dCow < 66 &&
      cow.chargeTimer > 0
    ) {
      windClockworkSheep(world, v);
    }

    if (v.panicTimer > 0) {
      const away = Math.atan2(v.y - cow.y, v.x - cow.x);
      const wiggle = Math.sin(world.time * 7 + v.homeX) * 0.65;
      const spd = 118;
      targetVx = Math.cos(away + wiggle) * spd;
      targetVy = Math.sin(away + wiggle) * spd;
    } else if (v.role === 'clocksheep' && v.woundUp) {
      // Turbo-wound Clockwork Sheep zoom in wild orbits around the Center Sky Hatch!
      const orbitIdx = v.homeX < 900 ? 0 : v.homeX > 1200 ? 1 : 2;
      const orbitR = 265 + orbitIdx * 48;
      const orbitAngle = world.time * (1.35 + orbitIdx * 0.25) + orbitIdx * 2.1;
      const goalX = world.pond.x + Math.cos(orbitAngle) * orbitR;
      const goalY = world.pond.y + Math.sin(orbitAngle) * orbitR * 0.88;
      const dx = goalX - v.x;
      const dy = goalY - v.y;
      const d = Math.hypot(dx, dy);
      if (d > 6) {
        targetVx = (dx / d) * 205;
        targetVy = (dy / d) * 205;
      }
      if (v.jumpZ <= 0.1 && Math.random() < dt * 2.4) {
        v.jumpVz = 140;
      }
      // Playfully bump Prof. Woolsworth if zooming right past!
      if (dist(v.x, v.y, judge.x, judge.y) < 62 && v.alertCooldown <= 0) {
        v.alertCooldown = 3.5;
        v.calloutText = 'BEEP-BAAA!!';
        v.calloutTimer = 1.6;
        judge.jumpZ = Math.max(judge.jumpZ, 2);
        judge.jumpVz = Math.max(judge.jumpVz, 160);
        spawnWoolBurst(world, v.x, v.y, 6, ['#f8d568', '#ffffff'], 0.7);
      }
    } else if (v.role === 'corgi' && v.onRedCarpet) {
      // Corgi happily prances on the Royal Red Carpet!
      const carpetHomeX = 1050 + (v.homeX < 900 ? -68 : v.homeX > 1200 ? 68 : 0);
      const carpetHomeY = 540 + (v.homeY > 750 ? 95 : 0);
      const dx = carpetHomeX - v.x;
      const dy = carpetHomeY - v.y;
      const d = Math.hypot(dx, dy);
      if (d > 48) {
        targetVx = (dx / d) * 110;
        targetVy = (dy / d) * 110;
      } else {
        const prance = world.time * 3.8 + v.homeX * 0.02;
        targetVx = Math.cos(prance) * 42;
        targetVy = Math.sin(prance) * 42;
      }
      if (v.jumpZ <= 0.1 && Math.random() < dt * 2.2) {
        v.jumpVz = 135;
      }
    } else if (v.role === 'corgi' && v.followingCow) {
      // Herded Corgi trots happily behind Angus toward the Red Carpet!
      if (dCow > 68) {
        const dx = cow.x - v.x;
        const dy = cow.y - v.y;
        targetVx = (dx / dCow) * 178;
        targetVy = (dy / dCow) * 178;
      }
      if (v.jumpZ <= 0.1 && Math.random() < dt * 2.8) {
        v.jumpVz = 130;
      }
      // Check arrival on the Center Red Carpet Throne Room!
      if (Math.abs(v.x - 1050) < 145 && v.y > 390 && v.y < 775) {
        v.onRedCarpet = true;
        v.followingCow = false;
        v.cheerTimer = 4.2;
        v.jumpZ = 2;
        v.jumpVz = 215;
        v.calloutText = 'YAP! ROYAL CARPET CLAIMED!';
        v.calloutTimer = 2.8;
        soundEngine.playCorgiBark();
        spawnWoolBurst(world, v.x, v.y, 10, ['#f8d568', '#8d1f32', '#ffffff'], 0.85);
        world.todos.corgisOnCarpet = world.villagers.filter(
          (u) => u.role === 'corgi' && u.onRedCarpet
        ).length;
      }
    } else if (v.role === 'guard' && world.level === 4) {
      // Level 4 Royal Bearskin Guard marches back & forth along patrol route with a live vision cone!
      const goalX = v.patrolReturning ? v.homeX : (v.patrolTargetX ?? v.homeX);
      const goalY = v.patrolReturning ? v.homeY : (v.patrolTargetY ?? v.homeY);
      const dx = goalX - v.x;
      const dy = goalY - v.y;
      const d = Math.hypot(dx, dy);
      if (d < 20) {
        v.patrolReturning = !v.patrolReturning;
      } else {
        const guardSpd = world.hardMode ? 96 : 76;
        targetVx = (dx / d) * guardSpd;
        targetVy = (dy / d) * guardSpd;
      }

      // Topiary Statue Stealth check!
      if (
        cow.cowmouflaged &&
        cow.hideKind === 'topiary' &&
        dCow < 250 &&
        !world.todos.fooledGuardAsStatue
      ) {
        world.todos.fooledGuardAsStatue = true;
        v.calloutText = 'Exquisite topiary shrub!';
        v.calloutTimer = 2.8;
        spawnWoolBurst(world, cow.x, cow.y, 10, ['#f8d568', '#64a35c', '#ffffff'], 0.8);
      } else if (cow.disguise === 'royal' && dCow < 155 && v.alertCooldown <= 0) {
        v.alertCooldown = 5.0;
        v.calloutText = 'At ease, Your Moo-jesty!';
        v.calloutTimer = 2.4;
      } else if (
        world.started &&
        !world.victory &&
        !cow.cowmouflaged &&
        cow.disguise !== 'royal' &&
        world.caughtTimer <= 0 &&
        dCow < (world.hardMode ? 224 : 172)
      ) {
        // Live Vision Cone spotting check!
        const angleToCow = Math.atan2(cow.y - v.y, cow.x - v.x);
        let diff = angleToCow - v.yaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        if (Math.abs(diff) < (world.hardMode ? 0.78 : 0.65)) {
          v.calloutText = 'HALT! INTRUDER!';
          v.calloutTimer = 2.4;
          soundEngine.playShoo();
          handleCowCaught(
            world,
            callbacks,
            'Spotted by Royal Guard! Pose still on a Topiary Plinth or wear the Crown!'
          );
        }
      }
    } else if (v.cheerTimer > 0) {
      const toCow = Math.atan2(cow.y - v.y, cow.x - v.x);
      v.yaw = dampAngle(v.yaw, toCow, 10, dt);
      if (v.jumpZ <= 0.1 && Math.random() < dt * 2.5) {
        v.jumpVz = 145;
      }
    } else {
      v.wanderTimer -= dt;
      if (v.wanderTimer <= 0) {
        v.wanderTimer = 1.6 + Math.random() * 2.4;
        const dHome = dist(v.x, v.y, v.homeX, v.homeY);
        if (dHome > 95) {
          v.wanderAngle = Math.atan2(v.homeY - v.y, v.homeX - v.x) + (Math.random() - 0.5) * 0.5;
        } else {
          v.wanderAngle = Math.random() * Math.PI * 2;
        }
      }
      const wanderSpeed =
        v.role === 'piper' || v.role === 'guard'
          ? 20
          : v.role === 'kid' || v.role === 'corgi'
            ? 74
            : v.role === 'clocksheep'
              ? 52
              : 42;
      if (v.wanderTimer > 0.65) {
        targetVx = Math.cos(v.wanderAngle) * wanderSpeed;
        targetVy = Math.sin(v.wanderAngle) * wanderSpeed;
      }

      if (dCow < 115 && v.alertCooldown <= 0 && world.started) {
        v.alertCooldown = 5.0;
        if (cow.chargeTimer > 0) {
          v.panicTimer = 2.4;
          v.jumpVz = 195;
          v.calloutText = v.role === 'kid' ? 'WHOA! FAST COO!' : v.role === 'corgi' ? 'YAP!' : 'WATCH THE WOOL!!';
          v.calloutTimer = 2.1;
          soundEngine.playVillagerGasp(v.role === 'kid');
        } else if (v.role === 'fairgoer' && cow.cowmouflaged && cow.hideKind === 'topiary') {
          v.calloutText = 'Exquisite topiary shrub!';
          v.calloutTimer = 2.4;
        } else if (v.role === 'fairgoer' && cow.disguisedAsMissus && !cow.cowmouflaged) {
          v.calloutText = 'Lovely bonnet, dear!';
          v.calloutTimer = 2.3;
        } else if (v.role === 'tourist' && cow.disguise === 'nessie') {
          v.cheerTimer = 2.2;
          v.calloutText = 'WAIT... IS THAT NESSIE?! MOO FOR A PIC!';
          v.calloutTimer = 2.6;
        } else if (v.role === 'kid' && !cow.cowmouflaged) {
          v.cheerTimer = 1.8;
          v.calloutText = 'Hiya fluffy coo!';
          v.calloutTimer = 2.0;
        } else if (v.role === 'baker' && !cow.cowmouflaged && Math.hypot(cow.vx, cow.vy) > 95) {
          v.calloutText = 'Mind me pumpkins, coo!';
          v.calloutTimer = 2.1;
          if (judge.mode === 'PATROL' && dist(judge.x, judge.y, cow.x, cow.y) < 420) {
            judge.mode = 'SHOO';
            judge.modeTimer = 3.2;
            judge.calloutText = 'OY! LEAVE THOSE STALLS BE!';
            judge.calloutTimer = 2.0;
            soundEngine.playShoo();
          }
        }
      }
    }

    if (dCow < 46 && dCow > 0.01) {
      const nx = (v.x - cow.x) / dCow;
      const ny = (v.y - cow.y) / dCow;
      v.x += nx * (46 - dCow) * 0.7;
      v.y += ny * (46 - dCow) * 0.7;
      if (cow.chargeTimer > 0 && v.panicTimer <= 0.2 && v.role !== 'clocksheep') {
        v.panicTimer = 2.4;
        v.jumpZ = 2;
        v.jumpVz = 210;
        v.vx += nx * 160;
        v.vy += ny * 160;
        v.calloutText = v.role === 'kid' ? 'WHEEE!' : v.role === 'corgi' ? 'AROO!' : 'OOF! WATCH IT!';
        v.calloutTimer = 2.0;
        soundEngine.playVillagerGasp(v.role === 'kid');
        spawnWoolBurst(world, v.x, v.y, 7, ['#f4ebd8', '#e595a8', '#d97836'], 0.75);
      }
    }

    v.vx += (targetVx - v.vx) * Math.min(1, 7 * dt);
    v.vy += (targetVy - v.vy) * Math.min(1, 7 * dt);
    v.x = clamp(v.x + v.vx * dt, WALL_MIN_X + 35, WALL_MAX_X - 35);
    v.y = clamp(v.y + v.vy * dt, WALL_MIN_Y + 35, WALL_MAX_Y - 35);

    [v.x, v.y] = pushOutOfCottageBase(v.x, v.y, world.cottage, 22);
    [v.x, v.y] = pushOutOfPond(v.x, v.y, world.pond, 22);
    if (world.level === 2) {
      [v.x, v.y] = pushOutOfTrunk(v.x, v.y, world.bandstand.x, world.bandstand.y, 88);
    } else if (world.level >= 3) {
      [v.x, v.y] = pushOutOfTrunk(v.x, v.y, world.gadget.x, world.gadget.y, 72);
    }

    const spd = Math.hypot(v.vx, v.vy);
    if (spd > 10) {
      v.yaw = dampAngle(v.yaw, Math.atan2(v.vy, v.vx), 10, dt);
      v.walkCycle += dt * (spd / 16);
    }
  }
}

function updateTin(world: WorldState, dt: number): void {
  const tin = world.tin;
  const farmer = world.farmer;
  const cow = world.cow;

  if (tin.heldByFarmer) {
    tin.x = farmer.x + Math.cos(farmer.yaw) * 22;
    tin.y = farmer.y + Math.sin(farmer.yaw) * 22;
    tin.z = 26 + farmer.jumpZ + Math.sin(farmer.walkCycle * 1.5) * 2.2;
    tin.rot = Math.sin(farmer.walkCycle * 1.2) * 0.08;
    return;
  }

  if (tin.inPond) {
    // On Level 5 Airship, the Mega Shortbread plunges down through the open Center Sky Hatch!
    if (world.level === 5) {
      tin.x += (world.pond.x - tin.x) * Math.min(1, dt * 3.5);
      tin.y += (world.pond.y - tin.y) * Math.min(1, dt * 3.5);
      tin.dropVel = (tin.dropVel ?? 75) + 560 * dt;
      tin.dropDepth = (tin.dropDepth ?? 0) + tin.dropVel * dt;
      tin.z = 0;
      tin.rot += 7.2 * dt;
      return;
    }

    tin.bobPhase += dt * 3.1;
    // In Level 2 fountain, orbit gently around the central stone pillar!
    const targetX = world.level === 2 ? world.pond.x - 62 : world.pond.x;
    const targetY = world.level === 2 ? world.pond.y + 42 : world.pond.y + 6;
    tin.x += (targetX - tin.x) * dt * 0.38;
    tin.y += (targetY - tin.y) * dt * 0.38;
    tin.z = Math.max(0, 3 + Math.sin(tin.bobPhase) * 2.8);
    tin.rot = Math.sin(tin.bobPhase * 0.8) * 0.16;

    if (Math.random() < dt * 1.6) {
      spawnParticles(world, [
        {
          kind: 'ripple',
          x: tin.x,
          y: tin.y,
          z: 0,
          vx: 0,
          vy: 0,
          vz: 0,
          size: 14,
          maxSize: 58,
          life: 0,
          maxLife: 1.0,
          color: '#d9eff8',
          rot: 0,
          vrot: 0,
        },
      ]);
    }
    return;
  }

  clampPropSpeed(tin);
  tin.x += tin.vx * dt;
  tin.y += tin.vy * dt;
  tin.rot += tin.vrot * dt;

  // Bulletproof vertical bounce (NEVER falls under the map!)
  stepPropVertical(tin, 680, 0.38, 45, dt, (impact) => {
    soundEngine.playTinBounce(impact / 140);
  });

  const drag = tin.z <= 0.5 ? 0.04 : 0.42;
  tin.vx *= Math.pow(drag, dt);
  tin.vy *= Math.pow(drag, dt);
  tin.vrot *= Math.pow(0.06, dt);

  const dx = tin.x - cow.x;
  const dy = tin.y - cow.y;
  const d = Math.hypot(dx, dy);
  if (d < 46 && tin.z < 26) {
    const nx = d > 0.01 ? dx / d : Math.cos(cow.yaw);
    const ny = d > 0.01 ? dy / d : Math.sin(cow.yaw);
    const isCharging = cow.chargeTimer > 0;
    const cowSpd = Math.hypot(cow.vx, cow.vy);
    const impulse = isCharging ? 290 : clamp(cowSpd * 1.15, 115, 185);
    tin.vx = nx * impulse;
    tin.vy = ny * impulse;
    tin.vz = Math.max(tin.vz, isCharging ? 135 : 68);
    tin.vrot = (Math.random() > 0.5 ? 1 : -1) * (isCharging ? 11 : 5);
    tin.x = cow.x + nx * 47;
    tin.y = cow.y + ny * 47;
    clampPropSpeed(tin);
    if (isCharging) world.screenShake = Math.max(world.screenShake, 6);
    soundEngine.playTinBounce(isCharging ? 1.0 : 0.8);
    spawnWoolBurst(world, tin.x, tin.y, isCharging ? 7 : 4, ['#f4ebd8', '#e6b85c'], 0.6);
  }

  containPropInYard(tin, 18, () => soundEngine.playTinBounce(0.45));
  [tin.x, tin.y] = pushOutOfCottageBase(tin.x, tin.y, world.cottage, 18);

  for (const h of world.hideSpots) {
    const hx = tin.x - h.x;
    const hy = tin.y - h.y;
    const hd = Math.hypot(hx, hy);
    if (hd < h.rx * 0.65 && hd > 0.01) {
      tin.vx += (hx / hd) * 65;
      tin.vy += (hy / hd) * 65;
      h.wobble = Math.max(h.wobble, 0.5);
    }
  }

  if (isInsidePondWater(tin.x, tin.y, world.pond, -10) && tin.z < 28) {
    tin.inPond = true;
    tin.vx = 0;
    tin.vy = 0;
    tin.vz = 0;
    tin.z = world.level === 5 ? 0 : 4;
    tin.dropDepth = 0;
    tin.dropVel = 75;
    world.screenShake = 10;
    if (world.level === 5) {
      soundEngine.playDeckCreak();
      world.gadget.deckTiltVel = 0.65;
      spawnWoolBurst(world, tin.x, tin.y, 16, ['#ffffff', '#e6f2fa', '#f8d568'], 1.1);
      world.todos.launchMegaShortbread = true;
    } else {
      soundEngine.playSplash();
      spawnSplash(world, tin.x, tin.y);
      if (world.level === 1) world.todos.dunkShortbread = true;
      else if (world.level === 2) world.todos.dunkBerryPie = true;
      else if (world.level === 3) world.todos.dunkHaggisTrophy = true;
    }
  }
}

function updateCap(world: WorldState, dt: number): void {
  const cap = world.cap;
  const farmer = world.farmer;
  const cow = world.cow;

  if (cap.wornByFarmer) {
    cap.x = farmer.x;
    cap.y = farmer.y;
    cap.z = 54 + farmer.jumpZ;
    cap.rot = Math.sin(farmer.walkCycle * 1.3) * 0.05;
    return;
  }

  if (cap.inPond) {
    cap.bobPhase = (cap.bobPhase ?? 0) + dt * 3.0;
    const dx = cap.x - world.pond.x;
    const dy = cap.y - world.pond.y;
    const d = Math.hypot(dx, dy);
    if (world.level === 2) {
      const minR = 56;
      const maxR = world.pond.rx * 0.72;
      if (d < minR && d > 0.01) {
        cap.x += (dx / d) * 32 * dt;
        cap.y += (dy / d) * 32 * dt;
      } else if (d > maxR) {
        cap.x -= (dx / d) * 28 * dt;
        cap.y -= (dy / d) * 28 * dt;
      }
    }
    cap.z = Math.max(0, 3 + Math.sin(cap.bobPhase) * 2.5);
    cap.rot = Math.sin(cap.bobPhase * 0.8) * 0.24;
    if (Math.random() < dt * 0.7) {
      spawnParticles(world, [
        {
          kind: 'ripple',
          x: cap.x,
          y: cap.y,
          z: 0,
          vx: 0,
          vy: 0,
          vz: 0,
          size: 10,
          maxSize: 42,
          life: 0,
          maxLife: 0.9,
          color: '#d9eff8',
          rot: 0,
          vrot: 0,
        },
      ]);
    }
    return;
  }

  clampPropSpeed(cap);
  cap.x += cap.vx * dt;
  cap.y += cap.vy * dt;
  cap.rot += cap.vrot * dt;

  stepPropVertical(cap, 580, 0.32, 40, dt);

  const drag = cap.z <= 0.5 ? 0.035 : 0.45;
  cap.vx *= Math.pow(drag, dt);
  cap.vy *= Math.pow(drag, dt);
  cap.vrot *= Math.pow(0.06, dt);

  const dx = cap.x - cow.x;
  const dy = cap.y - cow.y;
  const d = Math.hypot(dx, dy);
  if (d < 40 && cap.z < 22) {
    const nx = d > 0.01 ? dx / d : Math.cos(cow.yaw);
    const ny = d > 0.01 ? dy / d : Math.sin(cow.yaw);
    const mult = cow.chargeTimer > 0 ? 245 : 135;
    cap.vx = nx * mult;
    cap.vy = ny * mult;
    cap.vz = cow.chargeTimer > 0 ? 125 : 75;
    cap.vrot = (Math.random() > 0.5 ? 1 : -1) * 9;
    cap.x = cow.x + nx * 41;
    cap.y = cow.y + ny * 41;
    clampPropSpeed(cap);
    soundEngine.playCapBoop();
  }

  containPropInYard(cap, 16);
  [cap.x, cap.y] = pushOutOfCottageBase(cap.x, cap.y, world.cottage, 14);

  // Level 2 unique objective: punt the Judge's Tall Toque right into the Central Wishing Fountain!
  if (world.level === 2) {
    if (isInsidePondWater(cap.x, cap.y, world.pond, -4) && cap.z < 30) {
      cap.inPond = true;
      cap.vx = 0;
      cap.vy = 0;
      cap.vz = 0;
      cap.z = 3;
      world.todos.judgeHatInFountain = true;
      world.screenShake = Math.max(world.screenShake, 8);
      soundEngine.playSplash();
      spawnSplash(world, cap.x, cap.y);
      farmer.calloutText = 'ME TALL TOQUE!! SOGGY!!';
      farmer.calloutTimer = 2.8;
    }
  } else {
    [cap.x, cap.y] = pushOutOfPond(cap.x, cap.y, world.pond, 4);
  }
}

function updateClothesline(world: WorldState, dt: number): void {
  const cl = world.clothesline;
  const cow = world.cow;

  // Check if Angus dresses up in Mrs. McWool's floral shawl & bonnet from the clothesline!
  if (cl.dressHanging && !cow.disguisedAsMissus) {
    const dressX = cl.leftX + (cl.rightX - cl.leftX) * 0.68;
    const dDress = dist(cow.x, cow.y, dressX, cl.y);
    // Allow dressing up effortlessly during Finale (just walk near!), or anytime by charging/mooing near it!
    if (
      (world.todos.finaleUnlocked && dDress < 82) ||
      (dDress < 62 && (cow.chargeTimer > 0 || cow.mooTimer > 0.12))
    ) {
      equipMissusDisguise(world);
    }
  }

  if (cl.sweaterHanging) {
    const swX = cl.leftX + (cl.rightX - cl.leftX) * 0.36;
    const dCow = dist(cow.x, cow.y, swX, cl.y);
    if (dCow < 62 && (cow.chargeTimer > 0 || cow.mooTimer > 0.15)) {
      pullDownSweater(world, cow.chargeDirX || Math.cos(cow.yaw), cow.chargeDirY || Math.sin(cow.yaw));
    } else if (dCow < 38 && Math.hypot(cow.vx, cow.vy) > 165) {
      cl.sway = Math.max(cl.sway, 0.8);
    }
    return;
  }

  const sweaterBody = {
    x: cl.sweaterX,
    y: cl.sweaterY,
    z: cl.sweaterZ,
    vx: cl.sweaterVx,
    vy: cl.sweaterVy,
    vz: cl.sweaterVz,
    vrot: cl.sweaterVrot,
  };
  clampPropSpeed(sweaterBody);
  sweaterBody.x += sweaterBody.vx * dt;
  sweaterBody.y += sweaterBody.vy * dt;
  cl.sweaterRot += sweaterBody.vrot * dt;

  stepPropVertical(sweaterBody, 480, 0.25, 35, dt);

  const drag = sweaterBody.z <= 0.5 ? 0.03 : 0.45;
  sweaterBody.vx *= Math.pow(drag, dt);
  sweaterBody.vy *= Math.pow(drag, dt);
  sweaterBody.vrot *= Math.pow(0.06, dt);

  const dx = sweaterBody.x - cow.x;
  const dy = sweaterBody.y - cow.y;
  const d = Math.hypot(dx, dy);
  if (d < 44 && sweaterBody.z < 20) {
    const nx = d > 0.01 ? dx / d : Math.cos(cow.yaw);
    const ny = d > 0.01 ? dy / d : Math.sin(cow.yaw);
    const mult = cow.chargeTimer > 0 ? 225 : 120;
    sweaterBody.vx = nx * mult;
    sweaterBody.vy = ny * mult;
    sweaterBody.vz = cow.chargeTimer > 0 ? 105 : 60;
    sweaterBody.vrot = (Math.random() > 0.5 ? 1 : -1) * 7;
    sweaterBody.x = cow.x + nx * 45;
    sweaterBody.y = cow.y + ny * 45;
    soundEngine.playCapBoop();
  }

  containPropInYard(sweaterBody, 22);
  [sweaterBody.x, sweaterBody.y] = pushOutOfPond(sweaterBody.x, sweaterBody.y, world.pond, 6);

  cl.sweaterX = sweaterBody.x;
  cl.sweaterY = sweaterBody.y;
  cl.sweaterZ = sweaterBody.z;
  cl.sweaterVx = sweaterBody.vx;
  cl.sweaterVy = sweaterBody.vy;
  cl.sweaterVz = sweaterBody.vz;
  cl.sweaterVrot = sweaterBody.vrot;
}

function updateKeyAndGate(
  world: WorldState,
  dt: number,
  callbacks: StepCallbacks
): void {
  const key = world.key;
  const cow = world.cow;
  const gate = world.gate;

  if (key.visible && !key.carriedByCow) {
    clampPropSpeed(key);
    key.x += key.vx * dt;
    key.y += key.vy * dt;
    key.rot += key.vrot * dt;

    stepPropVertical(key, 620, 0.42, 42, dt, () => soundEngine.playKeyJingle());

    const drag = key.z <= 0.5 ? 0.04 : 0.45;
    key.vx *= Math.pow(drag, dt);
    key.vy *= Math.pow(drag, dt);
    key.vrot *= Math.pow(0.08, dt);
    containPropInYard(key, 16);

    // Pick up key automatically when Angus walks near it!
    if (dist(cow.x, cow.y, key.x, key.y) < 62 && key.z < 28) {
      key.carriedByCow = true;
      cow.hasGateKey = true;
      world.todos.getGateKey = true;
      soundEngine.playKeyJingle();
      spawnWoolBurst(world, cow.x, cow.y, 10, ['#f8d568', '#fff5e6', '#d97836'], 0.7);
    }
  } else if (key.carriedByCow) {
    key.x = cow.x + Math.cos(cow.yaw) * 26;
    key.y = cow.y + Math.sin(cow.yaw) * 26;
    key.z = 18;
  }

  // Gate interaction on the East Stone Wall
  const dGate = dist(cow.x, cow.y, gate.x, gate.y);
  if (dGate < 115 && !gate.unlocked) {
    if (cow.hasGateKey) {
      gate.unlocked = true;
      key.visible = false;
      key.carriedByCow = false;
      cow.hasGateKey = false;
      world.todos.unlockGate = true;
      world.screenShake = 8;
      world.hitStopTimer = Math.max(world.hitStopTimer, 0.044);
      soundEngine.playGateUnlock();
      soundEngine.playVictoryFanfare();
      spawnVictoryConfetti(world, gate.x - 36, gate.y);
      callbacks.onTodosChange?.({ ...world.todos });
      callbacks.onChapterCleared?.(world.elapsedPlayTime, 1, world.caughtCount);
    } else if (gate.hintTimer <= 0) {
      gate.hintTimer = 1.9;
      soundEngine.playTinBounce(0.45);
    }
  }
}

function updateVeggies(world: WorldState, dt: number): void {
  const cow = world.cow;
  let dunkedCount = 0;

  for (const v of world.veggies) {
    const isGoalVeggie =
      world.level === 1
        ? v.kind === 'turnip'
        : world.level === 2
          ? v.kind === 'pumpkin'
          : world.level === 3
            ? v.kind === 'thermos'
            : world.level === 4
              ? v.kind === 'teapot'
              : v.kind === 'sandbag';
    if (v.inPond) {
      if (isGoalVeggie) dunkedCount++;
      // On Level 5 Airship, sandbags tumble down through the open Center Sky Hatch toward the clouds below!
      if (world.level === 5) {
        v.x += (world.pond.x - v.x) * Math.min(1, dt * 3.4);
        v.y += (world.pond.y - v.y) * Math.min(1, dt * 3.4);
        v.dropVel = (v.dropVel ?? 65) + 560 * dt;
        v.dropDepth = (v.dropDepth ?? 0) + v.dropVel * dt;
        v.z = 0;
        v.rot += 6.2 * dt;
        continue;
      }

      v.bobPhase += dt * 2.8;
      // Keep veggies floating nicely in the corduroy water ring (not stuck inside fountain center pillar)
      const dx = v.x - world.pond.x;
      const dy = v.y - world.pond.y;
      const d = Math.hypot(dx, dy);
      if (world.level === 2) {
        const minR = 54;
        const maxR = world.pond.rx * 0.72;
        if (d < minR && d > 0.01) {
          v.x += (dx / d) * 32 * dt;
          v.y += (dy / d) * 32 * dt;
        } else if (d > maxR) {
          v.x -= (dx / d) * 28 * dt;
          v.y -= (dy / d) * 28 * dt;
        }
      } else if (d > world.pond.rx * 0.55) {
        v.x -= (dx / d) * 28 * dt;
        v.y -= (dy / d) * 22 * dt;
      }
      v.z = Math.max(0, 3 + Math.sin(v.bobPhase) * 2.6);
      v.rot = Math.sin(v.bobPhase * 0.7) * 0.22;

      if (Math.random() < dt * 0.55) {
        spawnParticles(world, [
          {
            kind: 'ripple',
            x: v.x,
            y: v.y,
            z: 0,
            vx: 0,
            vy: 0,
            vz: 0,
            size: 10,
            maxSize: 38,
            life: 0,
            maxLife: 0.9,
            color: '#d9eff8',
            rot: 0,
            vrot: 0,
          },
        ]);
      }
      continue;
    }

    // ── Level 2 Colossal Giant Prize Pumpkin — slow, weighty physical rolling! ──
    if (v.giant) {
      if (world.todos.pumpkinOnTable) {
        // Settle proudly in the center of the Judge's Judging Carpet once delivered
        v.x += (world.gadget.finaleX - v.x) * Math.min(1, dt * 3.5);
        v.y += (world.gadget.finaleY - v.y) * Math.min(1, dt * 3.5);
        v.vx *= Math.pow(0.04, dt);
        v.vy *= Math.pow(0.04, dt);
        v.z = 0;
        continue;
      }

      const prevSpd = Math.hypot(v.vx, v.vy);
      v.x += v.vx * dt;
      v.y += v.vy * dt;
      v.z = 0;
      v.vz = 0;

      const rollSpd = Math.hypot(v.vx, v.vy);
      if (rollSpd > 6) {
        v.rollAngle = (v.rollAngle ?? 0) + (rollSpd * dt) / 36;
        v.rollHeading = Math.atan2(v.vy, v.vx);
      }

      // Heavier rolling momentum drag
      v.vx *= Math.pow(0.14, dt);
      v.vy *= Math.pow(0.14, dt);

      const dx = v.x - cow.x;
      const dy = v.y - cow.y;
      const d = Math.hypot(dx, dy);
      if (d < 66) {
        const nx = d > 0.01 ? dx / d : Math.cos(cow.yaw);
        const ny = d > 0.01 ? dy / d : Math.sin(cow.yaw);
        const isCharging = cow.chargeTimer > 0;
        const cowSpd = Math.hypot(cow.vx, cow.vy);
        const impulse = isCharging ? 132 : clamp(cowSpd * 0.56, 48, 86);
        v.vx = nx * impulse;
        v.vy = ny * impulse;
        v.rollHeading = Math.atan2(ny, nx);
        v.x = cow.x + nx * 67;
        v.y = cow.y + ny * 67;
        if (isCharging) {
          world.screenShake = Math.max(world.screenShake, 5);
          soundEngine.playVeggieBoop(0.95);
          spawnWoolBurst(world, v.x, v.y, 7, ['#de7322', '#f7b254', '#528044'], 0.6);
        } else if (prevSpd < 28) {
          soundEngine.playVeggieBoop(0.5);
        }
      }

      containPropInYard(v, 44, () => soundEngine.playVeggieBoop(0.45));
      [v.x, v.y] = pushOutOfCottageBase(v.x, v.y, world.cottage, 44);
      [v.x, v.y] = pushOutOfPond(v.x, v.y, world.pond, 44);
      [v.x, v.y] = pushOutOfTrunk(v.x, v.y, world.bandstand.x, world.bandstand.y, 102);

      if (dist(v.x, v.y, world.gadget.finaleX, world.gadget.finaleY) < 122) {
        world.todos.pumpkinOnTable = true;
        world.screenShake = Math.max(world.screenShake, 8);
        spawnVictoryConfetti(world, v.x, v.y);
        world.farmer.calloutText = 'BEST IN SHOW?! A COO ROLLED IT!!';
        world.farmer.calloutTimer = 3.2;
      }
      continue;
    }

    clampPropSpeed(v);
    v.x += v.vx * dt;
    v.y += v.vy * dt;
    v.rot += v.vrot * dt;

    // Bulletproof vertical bounce — items NEVER fall under the map!
    stepPropVertical(v, 660, 0.42, 48, dt, (impact) => {
      soundEngine.playVeggieBoop(impact / 160);
    });

    const drag = v.z <= 0.5 ? 0.055 : 0.48;
    v.vx *= Math.pow(drag, dt);
    v.vy *= Math.pow(drag, dt);
    v.vrot *= Math.pow(0.08, dt);

    const dx = v.x - cow.x;
    const dy = v.y - cow.y;
    const d = Math.hypot(dx, dy);
    if (d < 42 && v.z < 24) {
      const nx = d > 0.01 ? dx / d : Math.cos(cow.yaw);
      const ny = d > 0.01 ? dy / d : Math.sin(cow.yaw);
      const isCharging = cow.chargeTimer > 0;
      const cowSpd = Math.hypot(cow.vx, cow.vy);
      const impulse = isCharging ? 305 : clamp(cowSpd * 1.15, 115, 190);
      v.vx = nx * impulse;
      v.vy = ny * impulse;
      v.vz = Math.max(v.vz, isCharging ? 142 : 70);
      v.vrot = (Math.random() > 0.5 ? 1 : -1) * (isCharging ? 11 : 6);
      v.x = cow.x + nx * 43;
      v.y = cow.y + ny * 43;
      clampPropSpeed(v);
      if (isCharging) world.screenShake = Math.max(world.screenShake, 5);
      soundEngine.playVeggieBoop(isCharging ? 1.1 : 0.8);
      spawnWoolBurst(
        world,
        v.x,
        v.y,
        isCharging ? 6 : 3,
        v.kind === 'pumpkin'
          ? ['#de7322', '#f7b254', '#528044']
          : v.kind === 'turnip'
            ? ['#9c5da6', '#f2ead8', '#689c54']
            : ['#689c54', '#a4cc7a'],
        0.55
      );
    }

    containPropInYard(v, 18, () => soundEngine.playVeggieBoop(0.45));
    [v.x, v.y] = pushOutOfCottageBase(v.x, v.y, world.cottage, 18);
    if (world.level === 2) {
      [v.x, v.y] = pushOutOfTrunk(v.x, v.y, world.bandstand.x, world.bandstand.y, 82);
    } else if (world.level >= 3) {
      [v.x, v.y] = pushOutOfTrunk(v.x, v.y, world.gadget.x, world.gadget.y, 68);
    }

    if (isInsidePondWater(v.x, v.y, world.pond, -6) && v.z < 28) {
      v.inPond = true;
      v.vx = 0;
      v.vy = 0;
      v.vz = 0;
      v.z = world.level === 5 ? 0 : 3;
      v.dropDepth = 0;
      v.dropVel = 65;
      if (isGoalVeggie) dunkedCount++;
      world.screenShake = Math.max(world.screenShake, 7);

      if (world.level === 5) {
        soundEngine.playDeckCreak();
        world.gadget.deckTiltVel = (dunkedCount % 2 === 0 ? 1 : -1) * 0.72;
        spawnWoolBurst(world, v.x, v.y, 14, ['#ffffff', '#e4f2fb', '#d4b483'], 1.0);
      } else {
        soundEngine.playSplash();
        spawnSplash(world, v.x, v.y);
      }

      if (world.level === 2) {
        for (const vil of world.villagers) {
          if (vil.role === 'elder') {
            vil.panicTimer = 2.2;
            vil.jumpZ = 2;
            vil.jumpVz = 190;
            vil.calloutText = 'SPLASHED ME KILT!';
            vil.calloutTimer = 2.4;
            soundEngine.playVillagerGasp(false);
          }
        }
      } else if (world.level === 3) {
        for (const vil of world.villagers) {
          if (vil.role === 'elder') {
            vil.panicTimer = 2.0;
            vil.calloutText = 'ME HOT COCOA!!';
            vil.calloutTimer = 2.2;
            soundEngine.playVillagerGasp(false);
          }
        }
      } else if (world.level === 4) {
        for (const vil of world.villagers) {
          if (vil.role === 'fairgoer') {
            vil.panicTimer = 2.0;
            vil.calloutText = 'NOT THE GOOD CHINA!!';
            vil.calloutTimer = 2.2;
            soundEngine.playVillagerGasp(false);
          }
        }
      }
    }
  }

  if (world.level === 1) world.todos.turnipsInPond = dunkedCount;
  else if (world.level === 5) world.todos.sandbagsDropped = dunkedCount;
}

function updateParticles(world: WorldState, dt: number): void {
  for (let i = world.particles.length - 1; i >= 0; i--) {
    const p = world.particles[i];
    p.life += dt;
    if (p.life < 0) continue;
    if (p.life >= p.maxLife) {
      world.particles.splice(i, 1);
      continue;
    }

    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.z += p.vz * dt;
    p.rot += p.vrot * dt;

    if (p.kind === 'wool') {
      p.vx *= Math.pow(0.18, dt);
      p.vy *= Math.pow(0.18, dt);
      p.vz -= 140 * dt;
      if (p.z < 0) {
        p.z = 0;
        p.vz = 0;
      }
    } else if (p.kind === 'sweat' || p.kind === 'splash') {
      p.vz -= 460 * dt;
      if (p.z < 0) {
        p.z = 0;
        p.vz = 0;
        p.vx *= 0.4;
        p.vy *= 0.4;
      }
    } else if (p.kind === 'confetti') {
      p.vx *= Math.pow(0.35, dt);
      p.vy *= Math.pow(0.35, dt);
      p.vz -= 210 * dt;
      if (p.z < 0) {
        p.z = 0;
        p.vz = 0;
      }
    } else if (p.kind === 'smoke') {
      p.vx *= Math.pow(0.8, dt);
    }
  }
}
