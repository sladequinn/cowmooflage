import type { LevelId } from './types';

export type RosetteTier = 'none' | 'bronze' | 'silver' | 'gold';

export interface ChapterRecord {
  bestTimeNormal: number | null;
  bestTimeHard: number | null;
  neverSpotted: boolean;
  thistleFound: boolean;
}

export type ProgressMap = Record<LevelId, ChapterRecord>;

const PROGRESS_STORAGE_KEY = 'cowmouflage_progress_v1';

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
