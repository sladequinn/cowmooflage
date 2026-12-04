import { soundEngine } from '../audio/soundEngine';
import type {
  DustMote,
  FencePost,
  InputState,
  LevelId,
  Particle,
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
    crashBandstand: false,
    knockJudgeHat: false,
    pumpkinsInFountain: 0,
    dunkBerryPie: false,
  };
}

export function createInitialWorld(started = false, level: LevelId = 1): WorldState {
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

  if (level === 2) {
    return createLevel2World(started, dustMotes);
  }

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
      hasGateKey: false,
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
  };
}

function createLevel2Villagers(): VillagerState[] {
  return [
    {
      id: 'v-piper',
      name: 'Pip the Piper',
      role: 'piper',
      x: 1515,
      y: 472,
      homeX: 1515,
      homeY: 472,
      vx: 0,
      vy: 0,
      yaw: Math.PI * 0.65,
      walkCycle: 0,
      jumpZ: 0,
      jumpVz: 0,
      wanderAngle: 2.1,
      wanderTimer: 2.4,
      panicTimer: 0,
      cheerTimer: 0,
      alertCooldown: 0,
      calloutText: null,
      calloutTimer: 0,
      scale: 0.98,
    },
    {
      id: 'v-baker',
      name: 'Mairi the Baker',
      role: 'baker',
      x: 590,
      y: 865,
      homeX: 590,
      homeY: 865,
      vx: 0,
      vy: 0,
      yaw: Math.PI * 0.45,
      walkCycle: 0,
      jumpZ: 0,
      jumpVz: 0,
      wanderAngle: 0.6,
      wanderTimer: 1.8,
      panicTimer: 0,
      cheerTimer: 0,
      alertCooldown: 0,
      calloutText: null,
      calloutTimer: 0,
      scale: 0.94,
    },
    {
      id: 'v-elder',
      name: 'Old Hamish',
      role: 'elder',
      x: 1380,
      y: 940,
      homeX: 1380,
      homeY: 940,
      vx: 0,
      vy: 0,
      yaw: 0.1,
      walkCycle: 0,
      jumpZ: 0,
      jumpVz: 0,
      wanderAngle: 1.2,
      wanderTimer: 2.1,
      panicTimer: 0,
      cheerTimer: 0,
      alertCooldown: 0,
      calloutText: null,
      calloutTimer: 0,
      scale: 0.96,
    },
    {
      id: 'v-fairgoer',
      name: 'Fiona',
      role: 'fairgoer',
      x: 935,
      y: 575,
      homeX: 935,
      homeY: 575,
      vx: 0,
      vy: 0,
      yaw: 2.4,
      walkCycle: 0,
      jumpZ: 0,
      jumpVz: 0,
      wanderAngle: 0.2,
      wanderTimer: 1.4,
      panicTimer: 0,
      cheerTimer: 0,
      alertCooldown: 0,
      calloutText: null,
      calloutTimer: 0,
      scale: 0.94,
    },
    {
      id: 'v-kid',
      name: 'Wee Rory',
      role: 'kid',
      x: 730,
      y: 660,
      homeX: 730,
      homeY: 660,
      vx: 0,
      vy: 0,
      yaw: -0.4,
      walkCycle: 0,
      jumpZ: 0,
      jumpVz: 0,
      wanderAngle: -1.1,
      wanderTimer: 1.2,
      panicTimer: 0,
      cheerTimer: 0,
      alertCooldown: 0,
      calloutText: null,
      calloutTimer: 0,
      scale: 0.74,
    },
  ];
}

/** LEVEL 2: THE HIGHLAND VILLAGE FAIR ("THE BONNIE FAIRGROUND") */
function createLevel2World(started: boolean, dustMotes: DustMote[]): WorldState {
  // Judge's Trestle Table footprint in NW corner
  const cottage = {
    x: 340,
    y: 255,
    w: 196,
    h: 82,
    porchY: 337,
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

  // Pumpkin & Wool Market Stall area (SW)
  const garden = {
    x: 360,
    y: 865,
    w: 440,
    h: 275,
  };

  // Stone Village Wishing Fountain (SE)
  const pond = {
    x: 1585,
    y: 925,
    rx: 162,
    ry: 162,
    dock: {
      x: -500,
      y: -500,
      w: 0,
      h: 0,
    },
  };

  const bandstand = {
    x: 1545,
    y: 355,
    drumWobble: 0,
    crashedOnce: false,
  };

  const hideSpots = [
    { id: 'l2-hay-1', kind: 'hay' as const, x: 745, y: 405, rx: 48, ry: 27, wobble: 0 },
    { id: 'l2-heather-1', kind: 'heather' as const, x: 1095, y: 365, rx: 50, ry: 29, wobble: 0 },
    { id: 'l2-hay-2', kind: 'hay' as const, x: 985, y: 665, rx: 48, ry: 27, wobble: 0 },
    { id: 'l2-heather-2', kind: 'heather' as const, x: 1265, y: 615, rx: 50, ry: 29, wobble: 0 },
    { id: 'l2-hay-3', kind: 'hay' as const, x: 875, y: 985, rx: 48, ry: 27, wobble: 0 },
    { id: 'l2-heather-3', kind: 'heather' as const, x: 1245, y: 1035, rx: 50, ry: 29, wobble: 0 },
    { id: 'l2-hay-4', kind: 'hay' as const, x: 355, y: 695, rx: 46, ry: 26, wobble: 0 },
    { id: 'l2-heather-4', kind: 'heather' as const, x: 1755, y: 625, rx: 50, ry: 29, wobble: 0 },
  ];

  const trees = [
    { id: 'lt1', x: 185, y: 230, scale: 1.08, kind: 'birch' as const, phase: 0.4, shiver: 0 },
    { id: 'lt2', x: 205, y: 495, scale: 0.98, kind: 'pine' as const, phase: 1.3, shiver: 0 },
    { id: 'lt3', x: 925, y: 210, scale: 1.04, kind: 'birch' as const, phase: 2.2, shiver: 0 },
    { id: 'lt4', x: 1875, y: 245, scale: 1.1, kind: 'pine' as const, phase: 3.1, shiver: 0 },
    { id: 'lt5', x: 1915, y: 540, scale: 1.0, kind: 'birch' as const, phase: 0.8, shiver: 0 },
    { id: 'lt6', x: 1895, y: 1175, scale: 1.06, kind: 'pine' as const, phase: 1.9, shiver: 0 },
    { id: 'lt7', x: 1295, y: 1225, scale: 1.02, kind: 'birch' as const, phase: 4.5, shiver: 0 },
    { id: 'lt8', x: 215, y: 1175, scale: 1.04, kind: 'pine' as const, phase: 3.4, shiver: 0 },
  ];

  const veggies: VeggieProp[] = [
    { id: 'pump-1', kind: 'pumpkin', x: 465, y: 955, z: 0, vx: 0, vy: 0, vz: 0, rot: 0.1, vrot: 0, inPond: false, bobPhase: 0.1 },
    { id: 'pump-2', kind: 'pumpkin', x: 585, y: 945, z: 0, vx: 0, vy: 0, vz: 0, rot: -0.15, vrot: 0, inPond: false, bobPhase: 1.2 },
    { id: 'pump-3', kind: 'pumpkin', x: 705, y: 965, z: 0, vx: 0, vy: 0, vz: 0, rot: 0.08, vrot: 0, inPond: false, bobPhase: 2.3 },
    { id: 'pump-4', kind: 'pumpkin', x: 535, y: 1075, z: 0, vx: 0, vy: 0, vz: 0, rot: -0.12, vrot: 0, inPond: false, bobPhase: 3.4 },
    { id: 'pump-5', kind: 'pumpkin', x: 675, y: 1085, z: 0, vx: 0, vy: 0, vz: 0, rot: 0.18, vrot: 0, inPond: false, bobPhase: 4.5 },
    { id: 'l2-cab-1', kind: 'cabbage', x: 445, y: 1075, z: 0, vx: 0, vy: 0, vz: 0, rot: 0.04, vrot: 0, inPond: false, bobPhase: 0.7 },
    { id: 'l2-cab-2', kind: 'cabbage', x: 765, y: 1045, z: 0, vx: 0, vy: 0, vz: 0, rot: -0.06, vrot: 0, inPond: false, bobPhase: 2.0 },
  ];

  const patrolWaypoints = [
    { x: 650, y: 495 },
    { x: 1125, y: 495 },
    { x: 1385, y: 635 },
    { x: 1275, y: 925 },
    { x: 965, y: 845 },
    { x: 625, y: 745 },
  ];

  const judgeStart = { x: 1125, y: 495 };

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
    gate: { x: WALL_MIN_X, y: 660, unlocked: true, openProgress: 1, hintTimer: 0, enteredNextLevel: false },
    key: { visible: false, carriedByCow: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, rot: 0, vrot: 0 },
    bandstand,
    garden,
    pond,
    hideSpots,
    trees,
    fencePosts: [],
    veggies,
    dustMotes,
    patrolWaypoints,
    cow: {
      x: 270,
      y: 660,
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
      disguisedAsMissus: true, // Arrives at the Village Fair proudly wearing Mrs. McWool's bonnet!
      hasGateKey: false,
    },
    farmer: {
      x: judgeStart.x,
      y: judgeStart.y,
      vx: 0,
      vy: 0,
      facing: -1,
      yaw: Math.PI,
      visualFlip: -1,
      lookAngle: Math.PI,
      mode: 'PATROL',
      modeTimer: 0,
      fixTimer: 0,
      annoyedTimer: 0,
      waypointIndex: 2,
      walkCycle: 0,
      stepTimer: 0,
      jumpZ: 0,
      jumpVz: 0,
      hasTin: true, // Carries the Prize Berry Pie!
      hasCap: true, // Wears the Tall White Judge Toque!
      insideCottage: false,
      peekTimer: 0,
      sweatTimer: 0,
      calloutText: 'Welcome to the Fair!',
      calloutTimer: 2.2,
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
    },
    particles: [],
    villagers: createLevel2Villagers(),
    todos: createInitialTodos(2),
    smokeTimer: 0,
    startledFarmerOnce: false,
    caughtTimer: 0,
    caughtCount: 0,
    caughtReason: null,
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
    todos.knockJudgeHat &&
    todos.pumpkinsInFountain >= 3 &&
    todos.cowmouflage &&
    todos.dunkBerryPie
  );
}

export interface StepCallbacks {
  onTodosChange?: (todos: TodoProgress) => void;
  onVictory?: (elapsedSeconds: number, level: LevelId) => void;
  onEnterLevel2?: () => void;
  onCaught?: (reason: string, count: number) => void;
}

export function stepWorld(
  world: WorldState,
  input: InputState,
  rawDt: number,
  callbacks: StepCallbacks = {}
): void {
  const dt = Math.min(rawDt, 0.05);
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

  const prevTodos = { ...world.todos };

  updateCow(world, input, dt, callbacks);
  updateFarmer(world, dt, callbacks);
  if (world.villagers.length > 0) {
    updateVillagers(world, dt);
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
    prevTodos.knockJudgeHat !== world.todos.knockJudgeHat ||
    prevTodos.pumpkinsInFountain !== world.todos.pumpkinsInFountain ||
    prevTodos.dunkBerryPie !== world.todos.dunkBerryPie;

  if (todosChanged) {
    callbacks.onTodosChange?.({ ...world.todos });

    if (world.level === 2 && isLevel2Complete(world.todos) && !world.victory) {
      world.victory = true;
      world.victoryTime = world.elapsedPlayTime;
      soundEngine.playVictoryFanfare();
      spawnVictoryConfetti(world, world.cow.x, world.cow.y);
      spawnVictoryConfetti(world, world.pond.x, world.pond.y);
      callbacks.onVictory?.(world.elapsedPlayTime, 2);
    } else if (
      prevTodos.cowmouflage !== world.todos.cowmouflage ||
      prevTodos.knockCap !== world.todos.knockCap ||
      prevTodos.pullSweater !== world.todos.pullSweater ||
      prevTodos.dunkShortbread !== world.todos.dunkShortbread ||
      prevTodos.wearDisguise !== world.todos.wearDisguise ||
      prevTodos.getGateKey !== world.todos.getGateKey ||
      prevTodos.crashBandstand !== world.todos.crashBandstand ||
      prevTodos.knockJudgeHat !== world.todos.knockJudgeHat ||
      prevTodos.dunkBerryPie !== world.todos.dunkBerryPie ||
      (prevTodos.turnipsInPond < 3 && world.todos.turnipsInPond >= 3) ||
      (prevTodos.pumpkinsInFountain < 3 && world.todos.pumpkinsInFountain >= 3)
    ) {
      soundEngine.playTaskCheck();
      if (!prevTodos.dunkShortbread && world.todos.dunkShortbread) {
        spawnVictoryConfetti(world, world.tin.x, world.tin.y);
      }
      if (!prevTodos.dunkBerryPie && world.todos.dunkBerryPie) {
        spawnVictoryConfetti(world, world.tin.x, world.tin.y);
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
  const maxSpeed = 232;

  if (cow.chargeTimer > 0) {
    const chargeSpeed = 460;
    cow.vx = cow.chargeDirX * chargeSpeed;
    cow.vy = cow.chargeDirY * chargeSpeed;
    cow.stillTime = 0;
    cow.cowmouflaged = false;

    if (Math.random() < dt * 26) {
      spawnParticles(world, [
        {
          kind: 'wool',
          x: cow.x - cow.chargeDirX * 20,
          y: cow.y - cow.chargeDirY * 20,
          z: 8,
          vx: -cow.chargeDirX * 55 + (Math.random() - 0.5) * 35,
          vy: -cow.chargeDirY * 55 + (Math.random() - 0.5) * 35,
          vz: 26,
          size: 5 + Math.random() * 4,
          maxSize: 9,
          life: 0,
          maxLife: 0.34,
          color: Math.random() > 0.4 ? '#f2cca0' : '#dce2c0',
          rot: Math.random() * 6,
          vrot: 4,
        },
      ]);
    }
  } else if (cow.shooPushTimer <= 0) {
    const targetVx = canControl ? normX * maxSpeed : 0;
    const targetVy = canControl ? normY * maxSpeed : 0;
    const accel = moveLen > 0.08 ? 14 : 11;
    cow.vx += (targetVx - cow.vx) * Math.min(1, accel * dt);
    cow.vy += (targetVy - cow.vy) * Math.min(1, accel * dt);
  } else {
    cow.vx *= Math.pow(0.08, dt);
    cow.vy *= Math.pow(0.08, dt);
  }

  cow.x += cow.vx * dt;
  cow.y += cow.vy * dt;

  // Smooth 360-degree 3D yaw rotation
  const speed = Math.hypot(cow.vx, cow.vy);
  if (speed > 18) {
    const targetYaw = Math.atan2(cow.vy, cow.vx);
    cow.yaw = dampAngle(cow.yaw, targetYaw, 14, dt);
    if (Math.abs(cow.vx) > 12) {
      cow.facing = cow.vx > 0 ? 1 : -1;
    }
  }
  cow.visualFlip = Math.cos(cow.yaw) >= 0 ? 1 : -1;

  // Allow Angus to walk right out through the UNLOCKED East Meadow Gate in Level 1!
  const walkingThroughOpenGate =
    world.level === 1 &&
    world.gate.unlocked &&
    world.gate.openProgress > 0.45 &&
    Math.abs(cow.y - world.gate.y) < 72;

  if (walkingThroughOpenGate) {
    cow.x = clamp(cow.x, WALL_MIN_X + 22, WALL_MAX_X + 115);
    if (cow.x > WALL_MAX_X + 35 && !world.gate.enteredNextLevel) {
      world.gate.enteredNextLevel = true;
      callbacks.onEnterLevel2?.();
    }
  } else {
    cow.x = clamp(cow.x, WALL_MIN_X + 22, WALL_MAX_X - 22);
  }
  cow.y = clamp(cow.y, WALL_MIN_Y + 22, WALL_MAX_Y - 22);
  [cow.x, cow.y] = pushOutOfCottageBase(cow.x, cow.y, world.cottage, 24);
  [cow.x, cow.y] = pushOutOfPond(cow.x, cow.y, world.pond, 16);

  // Level 2 Bandstand collision + crash mischief!
  if (world.level === 2) {
    const bs = world.bandstand;
    const dBs = dist(cow.x, cow.y, bs.x, bs.y);
    if (dBs < 120 && cow.chargeTimer > 0) {
      crashBandstand(world);
    }
    [cow.x, cow.y] = pushOutOfTrunk(cow.x, cow.y, bs.x, bs.y, 82);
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
      nearestHide.kind === 'hay'
        ? ['#e6a847', '#d4822c', '#f4d384']
        : ['#9f6ea8', '#7c5387', '#d2a2d8'];
    spawnWoolBurst(world, cow.x, cow.y, 7, palette, 0.55);
    if (!world.todos.cowmouflage) {
      world.todos.cowmouflage = true;
    }
  }

  if (input.mooQueued && world.started && cow.mooCooldown <= 0) {
    triggerMoo(world, wasHidden || shouldHide);
  }
  input.mooQueued = false;
}

function crashBandstand(world: WorldState): void {
  const bs = world.bandstand;
  if (bs.drumWobble > 0.65) return;
  bs.drumWobble = 1.0;
  bs.crashedOnce = true;
  world.screenShake = Math.max(world.screenShake, 10);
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
  }
  if (world.level === 2 && !world.todos.knockJudgeHat) {
    world.todos.knockJudgeHat = true;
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
    farmer.calloutText = world.level === 2 ? 'MY TOQUE!!' : 'MY CAP!!';
    farmer.calloutTimer = 1.9;
    soundEngine.playAnnoyedGrumble();
    spawnSweatDrops(world, farmer.x, farmer.y, 5);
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
  world.todos.wearDisguise = true;
  world.screenShake = Math.max(world.screenShake, 5);
  soundEngine.playDressUp();
  spawnWoolBurst(world, world.cow.x, world.cow.y, 16, ['#e595a8', '#fff5e6', '#f2c75c', '#d97836'], 0.95);
}

function triggerMoo(world: WorldState, fromCowmouflage: boolean): void {
  const cow = world.cow;
  const farmer = world.farmer;

  cow.mooTimer = 0.56;
  cow.mooCooldown = 0.62;
  cow.cowmouflaged = false;
  cow.stillTime = 0;
  world.screenShake = Math.max(world.screenShake, fromCowmouflage ? 6 : 3.5);

  const headX = cow.x + Math.cos(cow.yaw) * 24;
  const headY = cow.y + Math.sin(cow.yaw) * 24;

  spawnParticles(world, [
    {
      kind: 'mooRing',
      x: headX,
      y: headY,
      z: 24,
      vx: 0,
      vy: 0,
      vz: 0,
      size: 16,
      maxSize: fromCowmouflage ? 182 : 148,
      life: 0,
      maxLife: 0.48,
      color: fromCowmouflage ? '#f4c55b' : '#f4ebd8',
      rot: 0,
      vrot: 0,
    },
    {
      kind: 'mooRing',
      x: headX,
      y: headY,
      z: 24,
      vx: 0,
      vy: 0,
      vz: 0,
      size: 8,
      maxSize: fromCowmouflage ? 124 : 98,
      life: -0.09,
      maxLife: 0.44,
      color: '#e58e49',
      rot: 0,
      vrot: 0,
    },
  ]);

  spawnWoolBurst(
    world,
    headX,
    headY,
    fromCowmouflage ? 14 : 9,
    ['#d97836', '#f2cca0', '#b8541c', '#f4ebd8'],
    fromCowmouflage ? 1.05 : 0.8
  );

  for (const t of world.trees) {
    if (dist(cow.x, cow.y, t.x, t.y) < 280) t.shiver = 1.0;
  }
  for (const h of world.hideSpots) {
    if (dist(cow.x, cow.y, h.x, h.y) < 195) h.wobble = 1.0;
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
  }

  // Gentle controlled Moo-nudge on nearby loose props
  if (!world.tin.heldByFarmer && !world.tin.inPond) {
    const dtin = dist(cow.x, cow.y, world.tin.x, world.tin.y);
    if (dtin < 96) {
      const a = Math.atan2(world.tin.y - cow.y, world.tin.x - cow.x);
      world.tin.vx = Math.cos(a) * 165;
      world.tin.vy = Math.sin(a) * 165;
      world.tin.vz = Math.max(world.tin.vz, 95);
      world.tin.vrot += (Math.random() - 0.5) * 8;
      clampPropSpeed(world.tin);
      soundEngine.playTinBounce(0.85);
    }
  }
  if (!world.cap.wornByFarmer) {
    const dcap = dist(cow.x, cow.y, world.cap.x, world.cap.y);
    if (dcap < 98) {
      const a = Math.atan2(world.cap.y - cow.y, world.cap.x - cow.x);
      world.cap.vx = Math.cos(a) * 150;
      world.cap.vy = Math.sin(a) * 150;
      world.cap.vz = Math.max(world.cap.vz, 95);
      world.cap.vrot += (Math.random() - 0.5) * 9;
      clampPropSpeed(world.cap);
      soundEngine.playCapBoop();
    }
  }
  for (const v of world.veggies) {
    if (v.inPond) continue;
    const dv = dist(cow.x, cow.y, v.x, v.y);
    if (dv < 98) {
      const a = Math.atan2(v.y - cow.y, v.x - cow.x);
      v.vx = Math.cos(a) * 155;
      v.vy = Math.sin(a) * 155;
      v.vz = Math.max(v.vz, 90);
      v.vrot += (Math.random() - 0.5) * 8;
      clampPropSpeed(v);
      soundEngine.playVeggieBoop(0.75);
    }
  }

  const farmerDist = dist(cow.x, cow.y, farmer.x, farmer.y);
  const startleRadius = fromCowmouflage ? 205 : 162;
  const canStartle =
    !farmer.insideCottage &&
    farmerDist < startleRadius &&
    (farmer.mode === 'PATROL' ||
      farmer.mode === 'RETRIEVE' ||
      farmer.mode === 'FIX_CAP' ||
      farmer.mode === 'FIX_LAUNDRY' ||
      (farmer.mode === 'SHOO' && fromCowmouflage));

  soundEngine.playMoo(canStartle || fromCowmouflage);

  if (canStartle) {
    startleFarmer(world, fromCowmouflage);
  }

  // Startle or delight nearby Level 2 fairgoers!
  for (const v of world.villagers) {
    const dv = dist(cow.x, cow.y, v.x, v.y);
    if (dv < 205) {
      v.jumpZ = Math.max(v.jumpZ, 2);
      v.jumpVz = Math.max(v.jumpVz, 200);
      if (v.role === 'kid') {
        v.cheerTimer = 2.5;
        v.calloutText = 'A FLUFFY COO!!';
        v.calloutTimer = 2.2;
        soundEngine.playVillagerGasp(true);
      } else {
        v.panicTimer = 2.6;
        v.calloutText =
          v.role === 'piper'
            ? 'OCH! ME TUNES!'
            : v.role === 'baker'
              ? 'JUDGE!! A LOOSE COO!'
              : v.role === 'elder'
                ? 'BLESS ME KILT!'
                : 'GOODNESS GRACIOUS!';
        v.calloutTimer = 2.3;
        soundEngine.playVillagerGasp(false);
        spawnSweatDrops(world, v.x, v.y, 4);

        // Baker alerts the Judge if Angus Moos right in her market stall!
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
  farmer.modeTimer = 0.72;
  farmer.fixTimer = 0;
  farmer.jumpZ = 1;
  farmer.jumpVz = ambushBonus ? 280 : 240;
  farmer.calloutText = ambushBonus ? 'OCH!!' : 'GAH!';
  farmer.calloutTimer = 1.4;
  world.screenShake = 9;
  world.startledFarmerOnce = true;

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

  const sightRange = cowSpeed > 28 ? 200 : 140;
  if (d > sightRange) return false;

  const angleToCow = Math.atan2(dy, dx);
  let diff = angleToCow - farmer.lookAngle;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;

  return Math.abs(diff) < 0.72;
}

function handleCowCaught(world: WorldState, callbacks: StepCallbacks): void {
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
    reclaimed.push(world.level === 2 ? 'Prize Pie reclaimed' : 'Shortbread reclaimed');
  }
  if (!farmer.hasCap) {
    farmer.hasCap = true;
    world.cap.wornByFarmer = true;
    world.cap.vx = 0;
    world.cap.vy = 0;
    world.cap.vz = 0;
    reclaimed.push(world.level === 2 ? 'Toque snatched back' : 'Cap snatched back');
  }

  // Nudge one loose un-dunked veggie closest to the pond back toward the garden/market!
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

  // Boot Angus back to the yard / fair entrance corner!
  if (world.level === 1) {
    cow.x = 340;
    cow.y = 565;
    cow.yaw = 0;
  } else {
    cow.x = 270;
    cow.y = 660;
    cow.yaw = 0;
  }
  cow.vx = 0;
  cow.vy = 0;
  cow.chargeTimer = 0;
  cow.cowmouflaged = false;
  cow.shooPushTimer = 0.72;
  spawnWoolBurst(world, cow.x, cow.y, 10, ['#f4ebd8', '#dce2c0', '#d97836'], 0.85);

  const reason =
    reclaimed.length > 0
      ? `Shooed to the gate · ${reclaimed[0]}!`
      : 'Shooed back to the corner! Use Cowmouflage in hay or heather.';
  world.caughtReason = reason;

  farmer.mode = 'PATROL';
  farmer.modeTimer = 0;
  farmer.annoyedTimer = 2.4;
  farmer.calloutText =
    world.level === 2 ? 'CAUGHT YE! OUT TO THE GATE!' : 'BUSTED! BACK TO THE CORNER!';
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

  // Only enter DISMAY if NOT retreating home for the Level 1 finale
  if (
    world.tin.inPond &&
    farmer.mode !== 'DISMAY' &&
    farmer.mode !== 'RETREAT_HOME'
  ) {
    farmer.mode = 'DISMAY';
    farmer.calloutText = world.level === 2 ? 'MY PRIZE PIE!!' : 'MY SHORTBREAD!';
    farmer.calloutTimer = 4.5;
    farmer.annoyedTimer = 4.5;
    spawnSweatDrops(world, farmer.x, farmer.y, 7);
  }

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
    const wp = world.patrolWaypoints[farmer.waypointIndex];
    const dx = wp.x - farmer.x;
    const dy = wp.y - farmer.y;
    const d = Math.hypot(dx, dy);

    if (d < 22) {
      farmer.waypointIndex = (farmer.waypointIndex + 1) % world.patrolWaypoints.length;
    } else {
      const spd = 92;
      targetVx = (dx / d) * spd;
      targetVy = (dy / d) * spd;
      farmer.lookAngle = Math.atan2(dy, dx);
    }

    if (!farmer.hasCap && dist(farmer.x, farmer.y, world.cap.x, world.cap.y) < 560) {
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
      farmer.mode = 'FIX_LAUNDRY';
      farmer.annoyedTimer = 2.6;
      farmer.calloutText = 'MY SWEATER!!';
      farmer.calloutTimer = 1.8;
      soundEngine.playAnnoyedGrumble();
    } else if (canFarmerSeeCow(world)) {
      farmer.mode = 'SHOO';
      farmer.modeTimer = 3.8;
      farmer.annoyedTimer = 1.6;
      farmer.calloutText =
        world.level === 2 ? 'OI! STOP THAT COO!' : 'OI! STOP RIGHT THERE!';
      farmer.calloutTimer = 2.0;
      soundEngine.playShoo();
      spawnSweatDrops(world, farmer.x, farmer.y, 4);
    }
  } else if (farmer.mode === 'FIX_CAP') {
    if (farmer.hasCap) {
      farmer.mode = 'PATROL';
    } else {
      const dx = world.cap.x - farmer.x;
      const dy = world.cap.y - farmer.y;
      const d = Math.hypot(dx, dy);
      if (d > 28) {
        const spd = 114;
        targetVx = (dx / d) * spd;
        targetVy = (dy / d) * spd;
        farmer.lookAngle = Math.atan2(dy, dx);
        farmer.annoyedTimer = Math.max(farmer.annoyedTimer, 0.4);
      } else {
        farmer.fixTimer += dt;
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
        const spd = 108;
        targetVx = (dx / d) * spd;
        targetVy = (dy / d) * spd;
        farmer.lookAngle = Math.atan2(dy, dx);
        farmer.annoyedTimer = Math.max(farmer.annoyedTimer, 0.4);
      } else {
        farmer.fixTimer += dt;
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
      farmer.calloutText = "Eh? Where'd that coo go?!";
      farmer.calloutTimer = 2.0;
    } else if (d > 340 || farmer.modeTimer <= 0) {
      farmer.mode = 'PATROL';
      farmer.calloutText = 'Hmph! Stay out of sight!';
      farmer.calloutTimer = 1.6;
    } else {
      const spd = 172;
      targetVx = (dx / Math.max(1, d)) * spd;
      targetVy = (dy / Math.max(1, d)) * spd;

      farmer.sweatTimer += dt;
      if (farmer.sweatTimer > 0.32) {
        farmer.sweatTimer = 0;
        spawnSweatDrops(world, farmer.x, farmer.y, 1);
      }

      if (d < 54 && cow.chargeTimer <= 0 && world.caughtTimer <= 0) {
        handleCowCaught(world, callbacks);
      }
    }
  } else if (farmer.mode === 'STARTLED') {
    farmer.modeTimer -= dt;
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
      farmer.modeTimer = 4.6;
      farmer.calloutText = world.level === 2 ? 'A COW AT THE FAIR!' : 'HELP! A COO!';
      farmer.calloutTimer = 1.9;
    }
  } else if (farmer.mode === 'PANIC') {
    farmer.modeTimer -= dt;
    const away = Math.atan2(farmer.y - cow.y, farmer.x - cow.x);
    const wiggle = Math.sin(world.time * 6.5) * 1.05;
    const spd = 142;
    targetVx = Math.cos(away + wiggle) * spd;
    targetVy = Math.sin(away + wiggle) * spd;
    farmer.lookAngle = Math.atan2(targetVy, targetVx);

    farmer.sweatTimer += dt;
    if (farmer.sweatTimer > 0.24) {
      farmer.sweatTimer = 0;
      spawnSweatDrops(world, farmer.x, farmer.y, 2);
    }

    if (farmer.modeTimer <= 0) {
      farmer.mode = 'RETRIEVE';
      farmer.calloutText = world.level === 2 ? 'My pie!' : 'My tin!';
      farmer.calloutTimer = 1.5;
    }
  } else if (farmer.mode === 'RETRIEVE') {
    const tx = world.tin.x;
    const ty = world.tin.y;
    const dx = tx - farmer.x;
    const dy = ty - farmer.y;
    const d = Math.hypot(dx, dy);

    if (d > 1) {
      const spd = 102;
      targetVx = (dx / d) * spd;
      targetVy = (dy / d) * spd;
      farmer.lookAngle = Math.atan2(dy, dx);
    }

    if (!farmer.hasCap && dist(farmer.x, farmer.y, world.cap.x, world.cap.y) < 38) {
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
    const shoreX = world.level === 1 ? world.pond.dock.x + 56 : world.pond.x - world.pond.rx - 44;
    const shoreY = world.level === 1 ? world.pond.dock.y + 36 : world.pond.y;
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
  }

  farmer.vx += (targetVx - farmer.vx) * Math.min(1, 9 * dt);
  farmer.vy += (targetVy - farmer.vy) * Math.min(1, 9 * dt);
  farmer.x += farmer.vx * dt;
  farmer.y += farmer.vy * dt;

  farmer.x = clamp(farmer.x, WALL_MIN_X + 20, WALL_MAX_X - 20);
  farmer.y = clamp(farmer.y, WALL_MIN_Y + 20, WALL_MAX_Y - 20);
  [farmer.x, farmer.y] = pushOutOfCottageBase(farmer.x, farmer.y, world.cottage, 22);
  [farmer.x, farmer.y] = pushOutOfPond(farmer.x, farmer.y, world.pond, 16);
  if (world.level === 2) {
    [farmer.x, farmer.y] = pushOutOfTrunk(farmer.x, farmer.y, world.bandstand.x, world.bandstand.y, 86);
  }

  for (const t of world.trees) {
    [farmer.x, farmer.y] = pushOutOfTrunk(farmer.x, farmer.y, t.x, t.y, 22 * t.scale);
  }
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

  farmer.yaw = dampAngle(farmer.yaw, farmer.lookAngle, 12, dt);
  if (Math.abs(farmer.vx) > 8) {
    farmer.facing = farmer.vx > 0 ? 1 : -1;
  }
  farmer.visualFlip = Math.cos(farmer.yaw) >= 0 ? 1 : -1;

  const spd = Math.hypot(farmer.vx, farmer.vy);
  if (spd > 18 && farmer.jumpZ <= 1) {
    farmer.walkCycle += dt * (spd / 16);
    farmer.stepTimer += dt * (spd / 95);
    if (farmer.stepTimer >= 0.36) {
      farmer.stepTimer = 0;
      soundEngine.playFootstep(false);
    }
  }
}

function updateVillagers(world: WorldState, dt: number): void {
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

    if (v.panicTimer > 0) {
      const away = Math.atan2(v.y - cow.y, v.x - cow.x);
      const wiggle = Math.sin(world.time * 7 + v.homeX) * 0.65;
      const spd = 118;
      targetVx = Math.cos(away + wiggle) * spd;
      targetVy = Math.sin(away + wiggle) * spd;
    } else if (v.cheerTimer > 0) {
      // Hop in place excitedly facing Angus
      const toCow = Math.atan2(cow.y - v.y, cow.x - v.x);
      v.yaw = dampAngle(v.yaw, toCow, 10, dt);
      if (v.jumpZ <= 0.1 && Math.random() < dt * 2.5) {
        v.jumpVz = 145;
      }
    } else {
      // Cozy strolling around their fairground post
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
      const wanderSpeed = v.role === 'piper' ? 18 : v.role === 'kid' ? 68 : 42;
      if (v.wanderTimer > 0.65) {
        targetVx = Math.cos(v.wanderAngle) * wanderSpeed;
        targetVy = Math.sin(v.wanderAngle) * wanderSpeed;
      }

      // Friendly or startled proximity chatter when Angus trots near
      if (dCow < 115 && v.alertCooldown <= 0 && world.started) {
        v.alertCooldown = 5.0;
        if (cow.chargeTimer > 0) {
          v.panicTimer = 2.4;
          v.jumpVz = 195;
          v.calloutText = v.role === 'kid' ? 'WHOA! FAST COO!' : 'WATCH THE WOOL!!';
          v.calloutTimer = 2.1;
          soundEngine.playVillagerGasp(v.role === 'kid');
        } else if (v.role === 'fairgoer' && cow.disguisedAsMissus && !cow.cowmouflaged) {
          v.calloutText = 'Lovely bonnet, dear!';
          v.calloutTimer = 2.3;
        } else if (v.role === 'kid' && !cow.cowmouflaged) {
          v.cheerTimer = 1.8;
          v.calloutText = 'Hiya fluffy coo!';
          v.calloutTimer = 2.0;
        } else if (v.role === 'baker' && !cow.cowmouflaged && Math.hypot(cow.vx, cow.vy) > 95) {
          v.calloutText = 'Mind me pumpkins, coo!';
          v.calloutTimer = 2.1;
          // If Angus sprints recklessly right past the market stall, Mairi alerts the Judge!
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

    // Gentle body separation if Angus bumps a villager
    if (dCow < 46 && dCow > 0.01) {
      const nx = (v.x - cow.x) / dCow;
      const ny = (v.y - cow.y) / dCow;
      v.x += nx * (46 - dCow) * 0.7;
      v.y += ny * (46 - dCow) * 0.7;
      if (cow.chargeTimer > 0 && v.panicTimer <= 0.2) {
        v.panicTimer = 2.4;
        v.jumpZ = 2;
        v.jumpVz = 210;
        v.vx += nx * 160;
        v.vy += ny * 160;
        v.calloutText = v.role === 'kid' ? 'WHEEE!' : 'OOF! WATCH IT!';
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
    tin.z = 4;
    world.screenShake = 10;
    soundEngine.playSplash();
    spawnSplash(world, tin.x, tin.y);
    if (world.level === 1) {
      world.todos.dunkShortbread = true;
    } else {
      world.todos.dunkBerryPie = true;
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
  [cap.x, cap.y] = pushOutOfPond(cap.x, cap.y, world.pond, 4);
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
      soundEngine.playGateUnlock();
      soundEngine.playVictoryFanfare();
      spawnVictoryConfetti(world, gate.x - 36, gate.y);
      callbacks.onTodosChange?.({ ...world.todos });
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
    const isGoalVeggie = world.level === 1 ? v.kind === 'turnip' : v.kind === 'pumpkin';
    if (v.inPond) {
      if (isGoalVeggie) dunkedCount++;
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
    }

    if (isInsidePondWater(v.x, v.y, world.pond, -6) && v.z < 28) {
      v.inPond = true;
      v.vx = 0;
      v.vy = 0;
      v.vz = 0;
      v.z = 3;
      if (isGoalVeggie) dunkedCount++;
      world.screenShake = Math.max(world.screenShake, 7);
      soundEngine.playSplash();
      spawnSplash(world, v.x, v.y);

      // Old Hamish by the fountain reacts to pumpkin splashes!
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
      }
    }
  }

  if (world.level === 1) {
    world.todos.turnipsInPond = dunkedCount;
  } else {
    world.todos.pumpkinsInFountain = dunkedCount;
  }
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
