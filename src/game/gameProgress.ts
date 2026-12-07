import type { LevelId, TodoProgress, WorldState } from './types';

export type RosetteTier = 'none' | 'bronze' | 'silver' | 'gold';

export interface ChapterRecord {
  bestTimeNormal: number | null;
  bestTimeHard: number | null;
  neverSpotted: boolean;
  thistleFound: boolean;
}

export type ProgressMap = Record<LevelId, ChapterRecord>;

export interface SavedCheckpoint {
  version: 1;
  level: LevelId;
  hardMode: boolean;
  savedAt: number;
  elapsedPlayTime: number;
  completedTasks: number;
  totalTasks: number;
  world: WorldState;
}

export type CheckpointMap = Partial<Record<LevelId, SavedCheckpoint>>;

const PROGRESS_STORAGE_KEY = 'cowmouflage_progress_v1';
const CHECKPOINTS_STORAGE_KEY = 'cowmouflage_checkpoints_v1';
const LAST_LEVEL_STORAGE_KEY = 'cowmouflage_last_level_v1';

/** Realistic, rewarding speedrun par times (seconds) for Gold & Silver rosettes per chapter */
export const CHAPTER_PARS: Record<LevelId, { gold: number; silver: number }> = {
  1: { gold: 48, silver: 78 },
  2: { gold: 55, silver: 88 },
  3: { gold: 52, silver: 84 },
  4: { gold: 58, silver: 92 },
  5: { gold: 55, silver: 88 },
  6: { gold: 42, silver: 68 },
};

export function createEmptyProgress(): ProgressMap {
  return {
    1: { bestTimeNormal: null, bestTimeHard: null, neverSpotted: false, thistleFound: false },
    2: { bestTimeNormal: null, bestTimeHard: null, neverSpotted: false, thistleFound: false },
    3: { bestTimeNormal: null, bestTimeHard: null, neverSpotted: false, thistleFound: false },
    4: { bestTimeNormal: null, bestTimeHard: null, neverSpotted: false, thistleFound: false },
    5: { bestTimeNormal: null, bestTimeHard: null, neverSpotted: false, thistleFound: false },
    6: { bestTimeNormal: null, bestTimeHard: null, neverSpotted: false, thistleFound: false },
  };
}

export function loadProgress(): ProgressMap {
  const base = createEmptyProgress();
  try {
    const raw = window.localStorage.getItem(PROGRESS_STORAGE_KEY);
    if (!raw) return base;
    const parsed = JSON.parse(raw) as Partial<Record<string, Partial<ChapterRecord>>>;
    ([1, 2, 3, 4, 5, 6] as LevelId[]).forEach((lvl) => {
      const rec = parsed[String(lvl)];
      if (rec && typeof rec === 'object') {
        base[lvl] = {
          bestTimeNormal:
            typeof rec.bestTimeNormal === 'number' && Number.isFinite(rec.bestTimeNormal)
              ? rec.bestTimeNormal
              : null,
          bestTimeHard:
            typeof rec.bestTimeHard === 'number' && Number.isFinite(rec.bestTimeHard)
              ? rec.bestTimeHard
              : null,
          neverSpotted: Boolean(rec.neverSpotted),
          thistleFound: Boolean(rec.thistleFound),
        };
      }
    });
  } catch {
    // ignore storage errors
  }
  return base;
}

export function saveProgress(progress: ProgressMap): void {
  try {
    window.localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // ignore storage errors
  }
}

export function getRosetteForTime(level: LevelId, seconds: number | null): RosetteTier {
  if (seconds === null || !Number.isFinite(seconds)) return 'none';
  const par = CHAPTER_PARS[level];
  if (seconds <= par.gold) return 'gold';
  if (seconds <= par.silver) return 'silver';
  return 'bronze';
}

export function getBestChapterRosette(level: LevelId, rec: ChapterRecord): RosetteTier {
  const best =
    rec.bestTimeNormal !== null && rec.bestTimeHard !== null
      ? Math.min(rec.bestTimeNormal, rec.bestTimeHard)
      : rec.bestTimeNormal ?? rec.bestTimeHard;
  return getRosetteForTime(level, best);
}

export function countFoundThistles(progress: ProgressMap): number {
  return ([1, 2, 3, 4, 5, 6] as LevelId[]).reduce(
    (sum, lvl) => sum + (progress[lvl].thistleFound ? 1 : 0),
    0
  );
}

export function isGoldenFleeceUnlocked(progress: ProgressMap): boolean {
  return countFoundThistles(progress) >= 6;
}

export function countCompletedTodos(todos: TodoProgress): { done: number; total: number } {
  if (todos.level === 1) {
    const core = [
      todos.cowmouflage,
      todos.knockCap,
      todos.pullSweater,
      todos.turnipsInPond >= 3,
      todos.dunkShortbread,
    ];
    const finale = todos.finaleUnlocked
      ? [todos.wearDisguise, todos.getGateKey, todos.unlockGate]
      : [];
    const all = [...core, ...finale];
    return { done: all.filter(Boolean).length, total: all.length };
  }
  if (todos.level === 2) {
    const all = [
      todos.crashBandstand,
      todos.fairgoersRuffled >= 4,
      todos.pumpkinOnTable,
      todos.judgeHatInFountain,
      todos.dunkBerryPie,
    ];
    return { done: all.filter(Boolean).length, total: all.length };
  }
  if (todos.level === 3) {
    const core = [
      todos.toppleCaber,
      todos.ambushCaptain,
      todos.touristsFooled >= 3,
      todos.dunkHaggisTrophy,
    ];
    const finale =
      todos.finaleUnlocked || todos.wearNessie ? [todos.wearNessie, todos.nessieHoax] : [];
    const all = [...core, ...finale];
    return { done: all.filter(Boolean).length, total: all.length };
  }
  if (todos.level === 4) {
    const core = [
      todos.ringGong,
      todos.corgisOnCarpet >= 3,
      todos.fooledGuardAsStatue,
      todos.knockLadyWig,
    ];
    const finale =
      todos.finaleUnlocked || todos.wearRoyal ? [todos.wearRoyal, todos.royalMoo] : [];
    const all = [...core, ...finale];
    return { done: all.filter(Boolean).length, total: all.length };
  }
  if (todos.level === 5) {
    const core = [
      todos.blastFoghorn,
      todos.clockSheepWound >= 3,
      todos.sandbagsDropped >= 3,
      todos.launchMegaShortbread,
    ];
    const finale =
      todos.finaleUnlocked || todos.wearAviator ? [todos.wearAviator, todos.skyFinale] : [];
    const all = [...core, ...finale];
    return { done: all.filter(Boolean).length, total: all.length };
  }
  const core = [
    todos.skyRingsPassed >= 5,
    todos.balloonsBumped >= 3,
    todos.ambushSkyBaron,
    todos.ringSkyBell,
  ];
  const finale = todos.finaleUnlocked ? [todos.moonLeapFinale] : [];
  const all = [...core, ...finale];
  return { done: all.filter(Boolean).length, total: all.length };
}

export function loadCheckpoints(): CheckpointMap {
  const result: CheckpointMap = {};
  try {
    const raw = window.localStorage.getItem(CHECKPOINTS_STORAGE_KEY);
    if (!raw) return result;
    const parsed = JSON.parse(raw) as Partial<Record<string, SavedCheckpoint>>;
    ([1, 2, 3, 4, 5, 6] as LevelId[]).forEach((lvl) => {
      const cp = parsed[String(lvl)];
      if (
        cp &&
        cp.version === 1 &&
        cp.level === lvl &&
        cp.world &&
        cp.world.level === lvl &&
        typeof cp.world.cow?.x === 'number' &&
        typeof cp.world.todos?.level === 'number'
      ) {
        result[lvl] = cp;
      }
    });
  } catch {
    // ignore storage errors
  }
  return result;
}

export function saveCheckpoints(map: CheckpointMap): void {
  try {
    window.localStorage.setItem(CHECKPOINTS_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // ignore storage quota errors
  }
}

export function buildCheckpointFromWorld(world: WorldState): SavedCheckpoint | null {
  if (!world.started || world.victory || world.gate.enteredNextLevel) return null;
  if (world.transitionMode && world.transitionMode !== 'none') return null;

  const { done, total } = countCompletedTodos(world.todos);
  // Deep-clone pure JSON world state and clear transient visual FX & velocities
  const snapshot = JSON.parse(JSON.stringify(world)) as WorldState;
  snapshot.particles = [];
  snapshot.hitStopTimer = 0;
  snapshot.screenShake = 0;
  snapshot.peekOverview = false;
  snapshot.cow.vx = 0;
  snapshot.cow.vy = 0;
  snapshot.cow.mooCharge = 0;
  snapshot.cow.megaMooTimer = 0;

  return {
    version: 1,
    level: world.level,
    hardMode: world.hardMode,
    savedAt: Date.now(),
    elapsedPlayTime: world.elapsedPlayTime,
    completedTasks: done,
    totalTasks: total,
    world: snapshot,
  };
}

export function loadLastLevel(maxUnlockedLevel: LevelId, checkpoints: CheckpointMap): LevelId {
  // First prefer the most recently saved active mid-chapter checkpoint
  let latestCp: SavedCheckpoint | null = null;
  ([1, 2, 3, 4, 5, 6] as LevelId[]).forEach((lvl) => {
    const cp = checkpoints[lvl];
    if (cp && lvl <= maxUnlockedLevel) {
      if (!latestCp || cp.savedAt > latestCp.savedAt) {
        latestCp = cp;
      }
    }
  });
  if (latestCp) {
    return (latestCp as SavedCheckpoint).level;
  }

  try {
    const raw = window.localStorage.getItem(LAST_LEVEL_STORAGE_KEY);
    const parsed = raw ? Number.parseInt(raw, 10) : 0;
    if (Number.isFinite(parsed) && parsed >= 1 && parsed <= maxUnlockedLevel) {
      return parsed as LevelId;
    }
  } catch {
    // ignore storage errors
  }
  return maxUnlockedLevel;
}

export function saveLastLevel(level: LevelId): void {
  try {
    window.localStorage.setItem(LAST_LEVEL_STORAGE_KEY, String(level));
  } catch {
    // ignore storage errors
  }
}
