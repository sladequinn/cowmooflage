import { useCallback, useEffect, useRef, useState } from 'react';
import { Award, Map as MapIcon, Music, Pause, RotateCcw, Sparkles, Volume2, VolumeX } from 'lucide-react';
import { soundEngine } from './audio/soundEngine';
import { EdgePointers } from './components/EdgePointers';
import type { EdgePointersHandle } from './components/EdgePointers';
import { MainMenu } from './components/MainMenu';
import { PauseModal } from './components/PauseModal';
import { SpeechOverlay } from './components/SpeechOverlay';
import type { SpeechOverlayHandle } from './components/SpeechOverlay';
import { TodoCloth } from './components/TodoCloth';
import { TouchControls } from './components/TouchControls';
import {
  buildCheckpointFromWorld,
  countFoundThistles,
  getRosetteForTime,
  isGoldenFleeceUnlocked,
  loadCheckpoints,
  loadLastLevel,
  loadProgress,
  saveCheckpoints,
  saveLastLevel,
  saveProgress,
} from './game/gameProgress';
import type { CheckpointMap, ProgressMap, RosetteTier } from './game/gameProgress';
import { createInitialTodos, createInitialWorld, stepWorld } from './game/simulation';
import { createThreeDiorama } from './game/threeScene';
import type { ThreeDioramaController } from './game/threeScene';
import type { CowSkin, InputState, LevelId, TodoProgress, WorldState } from './game/types';

interface VictorySummary {
  seconds: number;
  level: LevelId;
  caughtCount: number;
  hardMode: boolean;
  rosette: RosetteTier;
  isNewBest: boolean;
  neverSpotted: boolean;
}

function formatRosetteName(tier: RosetteTier): string {
  if (tier === 'gold') return 'Gold Rosette';
  if (tier === 'silver') return 'Silver Rosette';
  if (tier === 'bronze') return 'Bronze Rosette';
  return '';
}

const LEGACY_LEVEL2_UNLOCK_KEY = 'cowmouflage_lv2_unlocked';
const MAX_LEVEL_UNLOCK_KEY = 'cowmouflage_max_level';
const SKIN_UNLOCK_KEY = 'cowmouflage_skin_unlocked';
const ACTIVE_SKIN_KEY = 'cowmouflage_active_skin';
const HARD_UNLOCK_KEY = 'cowmouflage_hard_unlocked';
const HARD_MODE_KEY = 'cowmouflage_hard_mode';

const LEVEL_META: Record<
  LevelId,
  {
    short: string;
    menu: string;
    banner: string;
    victoryTitle: string;
    victorySubtitle: string;
    lockHint: string;
  }
> = {
  1: {
    short: 'Lv 1 · Yard',
    menu: '1 · Cottage Yard',
    banner: 'Level 1 · The Scottish Cottage Yard',
    victoryTitle: 'Cottage Yard Escaped!',
    victorySubtitle: 'Off to the Highland Village Fair',
    lockHint: '',
  },
  2: {
    short: 'Lv 2 · Fair',
    menu: '2 · Village Fair',
    banner: 'Level 2 · The Highland Village Fair!',
    victoryTitle: 'Village Fair Thoroughly Ruffled!',
    victorySubtitle: 'East Loch Gate is open! Trot through → Loch Woolness',
    lockHint: 'Unlock the East Gate in Level 1 first',
  },
  3: {
    short: 'Lv 3 · Loch',
    menu: '3 · Loch Woolness',
    banner: 'Level 3 · Loch Woolness Pier!',
    victoryTitle: 'Loch Woolness Hoax Complete!',
    victorySubtitle: 'South Castle Gate is open! Trot through → Castle McFluff',
    lockHint: 'Complete Level 2 to unlock',
  },
  4: {
    short: 'Lv 4 · Castle',
    menu: '4 · Castle McFluff',
    banner: 'Level 4 · Castle McFluff Tea Party!',
    victoryTitle: 'Long Live Her Royal Cow-ness!',
    victorySubtitle: 'The Grand Tartan Airship is now unlocked',
    lockHint: 'Complete Level 3 to unlock',
  },
  5: {
    short: 'Lv 5 · Airship',
    menu: '5 · Tartan Airship',
    banner: 'Level 5 · The Grand Tartan Airship!',
    victoryTitle: 'Cleared for Takeoff!',
    victorySubtitle: 'Soaring straight into Level 6 · Sky Highlands!',
    lockHint: 'Complete Level 4 to unlock',
  },
  6: {
    short: 'Lv 6 · Sky',
    menu: '6 · Sky Highlands',
    banner: 'Level 6 · Sky Highlands — Over the Moon!',
    victoryTitle: 'The Cow Jumped Over the Moon!',
    victorySubtitle: 'Unlocked: Starlight Moon-Cow Skin & Hard Mode!',
    lockHint: 'Complete Level 5 to unlock',
  },
};

function readMaxUnlockedLevel(): LevelId {
  try {
    const raw = window.localStorage.getItem(MAX_LEVEL_UNLOCK_KEY);
    const parsed = raw ? Number.parseInt(raw, 10) : 1;
    let maxLvl = Number.isFinite(parsed) ? Math.min(6, Math.max(1, parsed)) : 1;
    if (window.localStorage.getItem(LEGACY_LEVEL2_UNLOCK_KEY) === '1' && maxLvl < 2) {
      maxLvl = 2;
    }
    return maxLvl as LevelId;
  } catch {
    return 1;
  }
}

function readBoolStorage(key: string): boolean {
  try {
    return window.localStorage.getItem(key) === '1';
  } catch {
    return false;
  }
}

function readActiveSkin(starlightUnlocked: boolean, goldenUnlocked: boolean): CowSkin {
  try {
    const saved = window.localStorage.getItem(ACTIVE_SKIN_KEY);
    if (saved === 'golden' && goldenUnlocked) return 'golden';
    if (saved === 'starlight' && starlightUnlocked) return 'starlight';
    return 'classic';
  } catch {
    return 'classic';
  }
}

export default function App() {
  const initialProgress = loadProgress();
  const initialMaxUnlocked = readMaxUnlockedLevel();
  const initialCheckpoints = loadCheckpoints();
  const initialLevel = loadLastLevel(initialMaxUnlocked, initialCheckpoints);
  const initialSkinUnlocked = readBoolStorage(SKIN_UNLOCK_KEY);
  const initialGoldenUnlocked = isGoldenFleeceUnlocked(initialProgress);
  const initialHardUnlocked = readBoolStorage(HARD_UNLOCK_KEY);
  const initialSkin = readActiveSkin(initialSkinUnlocked, initialGoldenUnlocked);
  const initialHardMode = initialHardUnlocked && readBoolStorage(HARD_MODE_KEY);

  const mountRef = useRef<HTMLDivElement | null>(null);
  const worldRef = useRef<WorldState>(
    createInitialWorld(
      false,
      initialLevel,
      initialHardMode,
      initialSkin,
      initialProgress[initialLevel].thistleFound
    )
  );
  const dioramaRef = useRef<ThreeDioramaController | null>(null);
  const speechOverlayRef = useRef<SpeechOverlayHandle | null>(null);
  const edgePointersRef = useRef<EdgePointersHandle | null>(null);

  const keysRef = useRef<Set<string>>(new Set());
  const touchVecRef = useRef({ x: 0, y: 0 });
  const inputRef = useRef<InputState>({
    moveX: 0,
    moveY: 0,
    mooQueued: false,
    mooHeld: false,
    chargeQueued: false,
    peekOverview: false,
  });

  const [started, setStarted] = useState(false);
  const [paused, setPaused] = useState(false);
  const [mapPeek, setMapPeek] = useState(false);
  const [level, setLevel] = useState<LevelId>(initialLevel);
  const [maxUnlockedLevel, setMaxUnlockedLevel] = useState<LevelId>(initialMaxUnlocked);
  const [progress, setProgress] = useState<ProgressMap>(initialProgress);
  const [checkpoints, setCheckpoints] = useState<CheckpointMap>(initialCheckpoints);
  const [skinUnlocked, setSkinUnlocked] = useState<boolean>(initialSkinUnlocked);
  const [cowSkin, setCowSkin] = useState<CowSkin>(initialSkin);
  const [hardUnlocked, setHardUnlocked] = useState<boolean>(initialHardUnlocked);
  const [hardMode, setHardMode] = useState<boolean>(initialHardMode);

  const progressRef = useRef<ProgressMap>(initialProgress);
  const checkpointsRef = useRef<CheckpointMap>(initialCheckpoints);
  const cowSkinRef = useRef<CowSkin>(initialSkin);
  const hardModeRef = useRef<boolean>(initialHardMode);
  const skinUnlockedRef = useRef<boolean>(initialSkinUnlocked);
  const pausedRef = useRef<boolean>(false);
  const mapPeekToggleRef = useRef<boolean>(false);
  const historyGuardRef = useRef<boolean>(false);
  const lastClearResultRef = useRef<{
    level: LevelId;
    rosette: RosetteTier;
    isNewBest: boolean;
    neverSpotted: boolean;
  } | null>(null);

  const [muted, setMuted] = useState(false);
  const [musicOn, setMusicOn] = useState(true);
  const [cowmouflaged, setCowmouflaged] = useState(false);
  const [isTouchOrCompact, setIsTouchOrCompact] = useState(true);
  const [todos, setTodos] = useState<TodoProgress>(() => createInitialTodos(initialLevel));
  const [victorySummary, setVictorySummary] = useState<VictorySummary | null>(null);
  const [levelBanner, setLevelBanner] = useState<string | null>(null);
  const [thistleToast, setThistleToast] = useState<string | null>(null);
  const [caughtNotice, setCaughtNotice] = useState<{ reason: string; count: number } | null>(null);
  const [transitionFade, setTransitionFade] = useState(false);
  const transitioningRef = useRef(false);

  const goldenUnlocked = isGoldenFleeceUnlocked(progress);
  const thistlesFoundCount = countFoundThistles(progress);

  const persistCheckpoint = useCallback((world: WorldState) => {
    const cp = buildCheckpointFromWorld(world);
    if (!cp) return;
    const nextMap: CheckpointMap = {
      ...checkpointsRef.current,
      [world.level]: cp,
    };
    checkpointsRef.current = nextMap;
    setCheckpoints(nextMap);
    saveCheckpoints(nextMap);
    saveLastLevel(world.level);
  }, []);

  const clearCheckpoint = useCallback((lvl: LevelId) => {
    if (!checkpointsRef.current[lvl]) return;
    const nextMap: CheckpointMap = { ...checkpointsRef.current };
    delete nextMap[lvl];
    checkpointsRef.current = nextMap;
    setCheckpoints(nextMap);
    saveCheckpoints(nextMap);
  }, []);

  const ensureHistoryGuard = useCallback(() => {
    if (historyGuardRef.current) return;
    try {
      window.history.pushState({ cowmouflageInGame: true }, '');
      historyGuardRef.current = true;
    } catch {
      // ignore history errors in sandboxed frames
    }
  }, []);

  useEffect(() => {
    const check = () => {
      const coarse = window.matchMedia('(pointer: coarse)').matches;
      const narrow = window.innerWidth < 920;
      setIsTouchOrCompact(coarse || narrow || 'ontouchstart' in window);
    };
    check();
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, []);

  // Unlock cozy 112 BPM Scottish menu soundtrack on first user gesture anywhere on screen
  useEffect(() => {
    const primeAudio = () => {
      soundEngine.unlock();
      window.removeEventListener('pointerdown', primeAudio);
      window.removeEventListener('keydown', primeAudio);
    };
    window.addEventListener('pointerdown', primeAudio, { passive: true });
    window.addEventListener('keydown', primeAudio, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', primeAudio);
      window.removeEventListener('keydown', primeAudio);
    };
  }, []);

  // Keep Scottish folk soundtrack synced to Main Menu / Levels 1-6
  useEffect(() => {
    if (!started) {
      soundEngine.setMusicTrack('menu');
      return;
    }
    const trackMap = {
      1: 'level1',
      2: 'level2',
      3: 'level3',
      4: 'level4',
      5: 'level5',
      6: 'level6',
    } as const;
    soundEngine.setMusicTrack(trackMap[level]);
  }, [started, level]);

  const showTempBanner = useCallback((msg: string) => {
    setLevelBanner(msg);
    window.setTimeout(() => {
      setLevelBanner((curr) => (curr === msg ? null : curr));
    }, 3400);
  }, []);

  const showThistleToast = useCallback((msg: string) => {
    setThistleToast(msg);
    window.setTimeout(() => {
      setThistleToast((curr) => (curr === msg ? null : curr));
    }, 4200);
  }, []);

  const showCaughtNotice = useCallback((reason: string, count: number) => {
    setCaughtNotice({ reason, count });
    window.setTimeout(() => {
      setCaughtNotice((curr) => (curr && curr.count === count ? null : curr));
    }, 2900);
  }, []);

  const clearLiveInputs = useCallback(() => {
    keysRef.current.clear();
    touchVecRef.current.x = 0;
    touchVecRef.current.y = 0;
    inputRef.current.moveX = 0;
    inputRef.current.moveY = 0;
    inputRef.current.mooHeld = false;
    inputRef.current.mooQueued = false;
    inputRef.current.chargeQueued = false;
    inputRef.current.peekOverview = false;
    mapPeekToggleRef.current = false;
    setMapPeek(false);
  }, []);

  const recordChapterClear = useCallback(
    (elapsedSeconds: number, completedLevel: LevelId, caughtCount: number) => {
      const curr = progressRef.current;
      const prevRec = curr[completedLevel];
      const isHard = hardModeRef.current;
      const prevBest = isHard ? prevRec.bestTimeHard : prevRec.bestTimeNormal;
      const isNewBest = prevBest === null || elapsedSeconds < prevBest;
      const neverSpotted = caughtCount === 0;
      const rosette = getRosetteForTime(completedLevel, elapsedSeconds);

      const updated: ProgressMap = {
        ...curr,
        [completedLevel]: {
          ...prevRec,
          bestTimeNormal: !isHard && isNewBest ? elapsedSeconds : prevRec.bestTimeNormal,
          bestTimeHard: isHard && isNewBest ? elapsedSeconds : prevRec.bestTimeHard,
          neverSpotted: prevRec.neverSpotted || neverSpotted,
        },
      };
      progressRef.current = updated;
      setProgress(updated);
      saveProgress(updated);

      lastClearResultRef.current = {
        level: completedLevel,
        rosette,
        isNewBest,
        neverSpotted,
      };

      if (completedLevel === 1) {
        const badge = formatRosetteName(rosette);
        showTempBanner(
          `East Gate Open! ${elapsedSeconds.toFixed(1)}s · ${badge}${neverSpotted ? ' · Never Spotted!' : ''}`
        );
      }
    },
    [showTempBanner]
  );

  const handleThistleCollected = useCallback(
    (foundLevel: LevelId) => {
      const curr = progressRef.current;
      const wasUnlocked = isGoldenFleeceUnlocked(curr);
      if (curr[foundLevel].thistleFound) return;

      const updated: ProgressMap = {
        ...curr,
        [foundLevel]: {
          ...curr[foundLevel],
          thistleFound: true,
        },
      };
      progressRef.current = updated;
      setProgress(updated);
      saveProgress(updated);

      const total = countFoundThistles(updated);
      if (!wasUnlocked && total >= 6) {
        cowSkinRef.current = 'golden';
        setCowSkin('golden');
        worldRef.current.cowSkin = 'golden';
        try {
          window.localStorage.setItem(ACTIVE_SKIN_KEY, 'golden');
        } catch {
          // ignore storage errors
        }
        showThistleToast('All 6 Golden Thistles Found! Golden Fleece Coat Unlocked!');
      } else {
        showThistleToast(`Secret Golden Thistle Found! (${total}/6)`);
      }
      persistCheckpoint(worldRef.current);
    },
    [showThistleToast, persistCheckpoint]
  );

  const unlockUpTo = useCallback((target: LevelId) => {
    setMaxUnlockedLevel((prev) => {
      const next = (Math.max(prev, target) as LevelId);
      try {
        window.localStorage.setItem(MAX_LEVEL_UNLOCK_KEY, String(next));
        if (next >= 2) {
          window.localStorage.setItem(LEGACY_LEVEL2_UNLOCK_KEY, '1');
        }
      } catch {
        // ignore storage errors
      }
      return next;
    });
  }, []);

  const unlockLevel6Rewards = useCallback(() => {
    const firstTime = !skinUnlockedRef.current;
    skinUnlockedRef.current = true;
    setSkinUnlocked(true);
    setHardUnlocked(true);
    try {
      window.localStorage.setItem(SKIN_UNLOCK_KEY, '1');
      window.localStorage.setItem(HARD_UNLOCK_KEY, '1');
    } catch {
      // ignore storage errors
    }
    if (firstTime) {
      cowSkinRef.current = 'starlight';
      setCowSkin('starlight');
      worldRef.current.cowSkin = 'starlight';
      try {
        window.localStorage.setItem(ACTIVE_SKIN_KEY, 'starlight');
      } catch {
        // ignore storage errors
      }
    }
  }, []);

  const handleSelectSkin = useCallback(
    (nextSkin: CowSkin) => {
      soundEngine.unlock();
      if (nextSkin === 'starlight' && !skinUnlocked) return;
      if (nextSkin === 'golden' && !isGoldenFleeceUnlocked(progressRef.current)) return;
      cowSkinRef.current = nextSkin;
      setCowSkin(nextSkin);
      worldRef.current.cowSkin = nextSkin;
      soundEngine.playDressUp();
      try {
        window.localStorage.setItem(ACTIVE_SKIN_KEY, nextSkin);
      } catch {
        // ignore storage errors
      }
    },
    [skinUnlocked]
  );

  const handleSelectHardMode = useCallback(
    (nextHard: boolean) => {
      soundEngine.unlock();
      if (nextHard && !hardUnlocked) return;
      hardModeRef.current = nextHard;
      setHardMode(nextHard);
      worldRef.current.hardMode = nextHard;
      soundEngine.playTaskCheck();
      try {
        window.localStorage.setItem(HARD_MODE_KEY, nextHard ? '1' : '0');
      } catch {
        // ignore storage errors
      }
    },
    [hardUnlocked]
  );

  const switchLevel = useCallback(
    (nextLevel: LevelId, playFanfare = false, autoStart = true, allowResume = false) => {
      soundEngine.unlock();
      if (playFanfare) {
        soundEngine.playVictoryFanfare();
      } else {
        soundEngine.playReset();
      }
      clearLiveInputs();
      pausedRef.current = false;
      setPaused(false);
      saveLastLevel(nextLevel);

      const savedCp = allowResume ? checkpointsRef.current[nextLevel] : undefined;
      if (!allowResume) {
        clearCheckpoint(nextLevel);
      }

      let nextWorld: WorldState;
      let resumed = false;
      if (savedCp && autoStart) {
        nextWorld = JSON.parse(JSON.stringify(savedCp.world)) as WorldState;
        nextWorld.started = true;
        nextWorld.cowSkin = cowSkinRef.current;
        if (progressRef.current[nextLevel].thistleFound) {
          nextWorld.goldenThistle.collected = true;
        }
        hardModeRef.current = nextWorld.hardMode;
        setHardMode(nextWorld.hardMode);
        resumed = true;
      } else {
        nextWorld = createInitialWorld(
          autoStart,
          nextLevel,
          hardModeRef.current,
          cowSkinRef.current,
          progressRef.current[nextLevel].thistleFound
        );
      }

      worldRef.current = nextWorld;
      dioramaRef.current?.rebuildForWorld(nextWorld);
      speechOverlayRef.current?.update([]);
      edgePointersRef.current?.update([]);
      setLevel(nextLevel);
      setStarted(autoStart);
      setCowmouflaged(nextWorld.cow.cowmouflaged);
      setVictorySummary(null);
      setCaughtNotice(null);
      setTodos(nextWorld.todos);
      if (autoStart) {
        ensureHistoryGuard();
        if (resumed && savedCp) {
          showTempBanner(
            `Resumed Chapter ${nextLevel} · ${savedCp.completedTasks}/${savedCp.totalTasks} tasks`
          );
        } else {
          showTempBanner(
            hardModeRef.current
              ? `${LEVEL_META[nextLevel].banner} (Hard Mode)`
              : LEVEL_META[nextLevel].banner
          );
        }
      }
    },
    [showTempBanner, clearLiveInputs, clearCheckpoint, ensureHistoryGuard]
  );

  const unlockAndEnterNextLevel = useCallback(
    (nextLevel: LevelId) => {
      if (transitioningRef.current) return;
      transitioningRef.current = true;
      clearCheckpoint(worldRef.current.level);
      unlockUpTo(nextLevel);
      setTransitionFade(true);
      window.setTimeout(() => {
        switchLevel(nextLevel, true, true, false);
        window.setTimeout(() => {
          setTransitionFade(false);
          transitioningRef.current = false;
        }, 180);
      }, 260);
    },
    [unlockUpTo, switchLevel, clearCheckpoint]
  );

  const handleMenuSelectLevel = useCallback(
    (nextLevel: LevelId) => {
      soundEngine.unlock();
      if (nextLevel > maxUnlockedLevel) return;
      if (worldRef.current.level === nextLevel) return;
      saveLastLevel(nextLevel);
      const preview = createInitialWorld(
        false,
        nextLevel,
        hardModeRef.current,
        cowSkinRef.current,
        progressRef.current[nextLevel].thistleFound
      );
      worldRef.current = preview;
      dioramaRef.current?.rebuildForWorld(preview);
      speechOverlayRef.current?.update([]);
      edgePointersRef.current?.update([]);
      setLevel(nextLevel);
      setTodos(createInitialTodos(nextLevel));
    },
    [maxUnlockedLevel]
  );

  const startFromMenu = useCallback(
    (freshStart: boolean) => {
      soundEngine.unlock();
      clearLiveInputs();
      pausedRef.current = false;
      setPaused(false);
      const targetLevel: LevelId =
        worldRef.current.level <= maxUnlockedLevel ? worldRef.current.level : 1;
      saveLastLevel(targetLevel);

      if (freshStart) {
        clearCheckpoint(targetLevel);
      }

      const savedCp = !freshStart ? checkpointsRef.current[targetLevel] : undefined;
      let nextWorld: WorldState;
      let resumed = false;

      if (savedCp) {
        nextWorld = JSON.parse(JSON.stringify(savedCp.world)) as WorldState;
        nextWorld.started = true;
        nextWorld.cowSkin = cowSkinRef.current;
        if (progressRef.current[targetLevel].thistleFound) {
          nextWorld.goldenThistle.collected = true;
        }
        hardModeRef.current = nextWorld.hardMode;
        setHardMode(nextWorld.hardMode);
        resumed = true;
      } else {
        nextWorld = createInitialWorld(
          true,
          targetLevel,
          hardModeRef.current,
          cowSkinRef.current,
          progressRef.current[targetLevel].thistleFound
        );
      }

      worldRef.current = nextWorld;
      dioramaRef.current?.rebuildForWorld(nextWorld);
      speechOverlayRef.current?.update([]);
      edgePointersRef.current?.update([]);
      setLevel(targetLevel);
      setStarted(true);
      setCowmouflaged(nextWorld.cow.cowmouflaged);
      setVictorySummary(null);
      setCaughtNotice(null);
      setTodos(nextWorld.todos);
      ensureHistoryGuard();
      soundEngine.playMoo(false);

      if (resumed && savedCp) {
        showTempBanner(
          `Resumed Chapter ${targetLevel} · ${savedCp.completedTasks}/${savedCp.totalTasks} tasks`
        );
      } else {
        showTempBanner(
          hardModeRef.current
            ? `${LEVEL_META[targetLevel].banner} (Hard Mode)`
            : LEVEL_META[targetLevel].banner
        );
      }
    },
    [showTempBanner, maxUnlockedLevel, clearLiveInputs, clearCheckpoint, ensureHistoryGuard]
  );

  const handlePlayFromMenu = useCallback(() => {
    startFromMenu(false);
  }, [startFromMenu]);

  const handleRestartFromMenu = useCallback(() => {
    startFromMenu(true);
  }, [startFromMenu]);

  const handleReturnToMenu = useCallback(() => {
    soundEngine.unlock();
    soundEngine.playReset();
    // Auto-save active mid-chapter progress before backing out to Main Menu!
    if (worldRef.current.started) {
      persistCheckpoint(worldRef.current);
    }
    clearLiveInputs();
    pausedRef.current = false;
    setPaused(false);
    const lvl = worldRef.current.level;
    saveLastLevel(lvl);
    const preview = createInitialWorld(
      false,
      lvl,
      hardModeRef.current,
      cowSkinRef.current,
      progressRef.current[lvl].thistleFound
    );
    worldRef.current = preview;
    dioramaRef.current?.rebuildForWorld(preview);
    speechOverlayRef.current?.update([]);
    edgePointersRef.current?.update([]);
    setStarted(false);
    setCowmouflaged(false);
    setVictorySummary(null);
    setCaughtNotice(null);
    setLevelBanner(null);
    setTodos(createInitialTodos(preview.level));
  }, [clearLiveInputs, persistCheckpoint]);

  const handleTogglePause = useCallback(() => {
    if (!worldRef.current.started) return;
    const next = !pausedRef.current;
    if (next) {
      persistCheckpoint(worldRef.current);
      clearLiveInputs();
    }
    pausedRef.current = next;
    setPaused(next);
  }, [clearLiveInputs, persistCheckpoint]);

  const handleToggleMapPeek = useCallback(() => {
    if (!worldRef.current.started || pausedRef.current) return;
    const next = !mapPeekToggleRef.current;
    mapPeekToggleRef.current = next;
    setMapPeek(next);
  }, []);

  const handleTouchMooHoldChange = useCallback((held: boolean) => {
    soundEngine.unlock();
    if (!worldRef.current.started || pausedRef.current) {
      inputRef.current.mooHeld = false;
      return;
    }
    inputRef.current.mooHeld = held;
  }, []);

  const triggerPreviewMoo = useCallback(() => {
    soundEngine.unlock();
    if (worldRef.current.started) return;
    inputRef.current.mooQueued = true;
  }, []);

  const triggerCharge = useCallback(() => {
    soundEngine.unlock();
    if (!worldRef.current.started || pausedRef.current) return;
    inputRef.current.chargeQueued = true;
  }, []);

  const handleResetYard = useCallback(() => {
    switchLevel(worldRef.current.level, false, true, false);
  }, [switchLevel]);

  const handleCycleUnlockedLevel = useCallback(() => {
    if (maxUnlockedLevel <= 1) return;
    if (worldRef.current.started) {
      persistCheckpoint(worldRef.current);
    }
    const next = (((worldRef.current.level % maxUnlockedLevel) + 1) as LevelId);
    switchLevel(next, false, true, true);
  }, [switchLevel, maxUnlockedLevel, persistCheckpoint]);

  // Auto-save checkpoint on page hide / tab switch / close, plus gentle 5s periodic heartbeat
  useEffect(() => {
    const flushSave = () => {
      if (worldRef.current.started) {
        persistCheckpoint(worldRef.current);
      }
    };
    const onVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        flushSave();
      }
    };
    window.addEventListener('pagehide', flushSave);
    window.addEventListener('beforeunload', flushSave);
    document.addEventListener('visibilitychange', onVisibilityChange);

    const intervalId = window.setInterval(() => {
      if (worldRef.current.started && !pausedRef.current) {
        persistCheckpoint(worldRef.current);
      }
    }, 5000);

    return () => {
      window.removeEventListener('pagehide', flushSave);
      window.removeEventListener('beforeunload', flushSave);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.clearInterval(intervalId);
    };
  }, [persistCheckpoint]);

  // Intercept browser / mobile hardware Back button so players pause & save instead of losing their run
  useEffect(() => {
    const onPopState = () => {
      historyGuardRef.current = false;
      if (!worldRef.current.started) return;

      persistCheckpoint(worldRef.current);
      if (!pausedRef.current) {
        clearLiveInputs();
        pausedRef.current = true;
        setPaused(true);
        ensureHistoryGuard();
      } else {
        handleReturnToMenu();
      }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [persistCheckpoint, clearLiveInputs, ensureHistoryGuard, handleReturnToMenu]);

  const handleToggleMute = useCallback(() => {
    const nextMuted = soundEngine.toggleMute();
    setMuted(nextMuted);
  }, []);

  const handleToggleMusic = useCallback(() => {
    const nextEnabled = soundEngine.toggleMusic();
    setMusicOn(nextEnabled);
  }, []);

  const handleTouchMove = useCallback((x: number, y: number) => {
    soundEngine.unlock();
    touchVecRef.current.x = x;
    touchVecRef.current.y = y;
  }, []);

  // Keyboard bindings: WASD / Arrows to trot, Hold Space for Mega-Moo, Shift / E to Headbutt, Tab / Z for Tabletop Map, R to Reset, Esc to Pause
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const code = e.code;
      if (
        code === 'ArrowUp' ||
        code === 'ArrowDown' ||
        code === 'ArrowLeft' ||
        code === 'ArrowRight' ||
        code === 'Space' ||
        (code === 'Tab' && worldRef.current.started && !pausedRef.current)
      ) {
        e.preventDefault();
      }
      if (!worldRef.current.started) {
        if (code === 'Enter') {
          handlePlayFromMenu();
        } else if (code === 'Space' || code === 'KeyM') {
          if (!e.repeat) triggerPreviewMoo();
        } else if ((code === 'ArrowRight' || code === 'KeyD') && !e.repeat) {
          if (maxUnlockedLevel > 1) {
            const next = (((worldRef.current.level % maxUnlockedLevel) + 1) as LevelId);
            handleMenuSelectLevel(next);
          }
        } else if ((code === 'ArrowLeft' || code === 'KeyA') && !e.repeat) {
          if (maxUnlockedLevel > 1) {
            const prev = (
              worldRef.current.level > 1 ? worldRef.current.level - 1 : maxUnlockedLevel
            ) as LevelId;
            handleMenuSelectLevel(prev);
          }
        }
        return;
      }
      if (code === 'Escape' && !e.repeat) {
        handleTogglePause();
        return;
      }
      if (pausedRef.current) {
        return;
      }
      if (code === 'Space') {
        if (!e.repeat) {
          soundEngine.unlock();
          inputRef.current.mooHeld = true;
        }
        return;
      }
      if ((code === 'ShiftLeft' || code === 'ShiftRight' || code === 'KeyE') && !e.repeat) {
        triggerCharge();
        return;
      }
      if (code === 'KeyR' && !e.repeat) {
        handleResetYard();
        return;
      }
      keysRef.current.add(code);
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        inputRef.current.mooHeld = false;
      }
      keysRef.current.delete(e.code);
    };

    const onBlur = () => {
      clearLiveInputs();
    };

    window.addEventListener('keydown', onKeyDown, { passive: false });
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [
    triggerPreviewMoo,
    triggerCharge,
    handleResetYard,
    handlePlayFromMenu,
    handleTogglePause,
    handleMenuSelectLevel,
    clearLiveInputs,
    maxUnlockedLevel,
  ]);

  // Mount Three.js 3D needle-felted diorama + 60fps sim / 12fps stop-motion rig loop
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const diorama = createThreeDiorama(container, worldRef.current);
    dioramaRef.current = diorama;

    let stopped = false;
    let scheduledId = 0;
    let lastTime = performance.now();
    let lastHiddenFlag = false;

    const onResize = () => {
      diorama.resize(
        container.clientWidth || window.innerWidth,
        container.clientHeight || window.innerHeight
      );
    };
    window.addEventListener('resize', onResize);

    const tick = () => {
      if (stopped) return;
      const now = performance.now();
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      const isPaused = pausedRef.current && worldRef.current.started;

      if (!isPaused) {
        const keys = keysRef.current;
        let kx = 0;
        let ky = 0;
        if (keys.has('KeyA') || keys.has('ArrowLeft')) kx -= 1;
        if (keys.has('KeyD') || keys.has('ArrowRight')) kx += 1;
        if (keys.has('KeyW') || keys.has('ArrowUp')) ky -= 1;
        if (keys.has('KeyS') || keys.has('ArrowDown')) ky += 1;

        const tx = touchVecRef.current.x;
        const ty = touchVecRef.current.y;
        inputRef.current.moveX = Math.abs(tx) > 0.04 ? tx : kx;
        inputRef.current.moveY = Math.abs(ty) > 0.04 ? ty : ky;
        inputRef.current.peekOverview =
          mapPeekToggleRef.current || keys.has('Tab') || keys.has('KeyZ');

        stepWorld(worldRef.current, inputRef.current, dt, {
          onTodosChange: (next) => {
            setTodos(next);
            persistCheckpoint(worldRef.current);
          },
          onChapterCleared: (secs, completedLevel, caughtCount) => {
            clearCheckpoint(completedLevel);
            recordChapterClear(secs, completedLevel, caughtCount);
          },
          onVictory: (secs, completedLevel, caughtCount) => {
            clearCheckpoint(completedLevel);
            const clearInfo =
              lastClearResultRef.current && lastClearResultRef.current.level === completedLevel
                ? lastClearResultRef.current
                : {
                    rosette: getRosetteForTime(completedLevel, secs),
                    isNewBest: false,
                    neverSpotted: caughtCount === 0,
                  };
            setVictorySummary({
              seconds: secs,
              level: completedLevel,
              caughtCount,
              hardMode: hardModeRef.current,
              rosette: clearInfo.rosette,
              isNewBest: clearInfo.isNewBest,
              neverSpotted: clearInfo.neverSpotted,
            });
            if (completedLevel < 6) {
              unlockUpTo((completedLevel + 1) as LevelId);
            } else if (completedLevel === 6) {
              unlockLevel6Rewards();
            }
          },
          onThistleCollected: (foundLvl) => handleThistleCollected(foundLvl),
          onEnterNextLevel: (nextLvl) => unlockAndEnterNextLevel(nextLvl),
          onTransitionStart: (mode) => {
            if (mode === 'castle_to_airship') {
              clearCheckpoint(4);
              unlockUpTo(5);
              showTempBanner('Hoisting up to the Grand Tartan Airship!');
            } else if (mode === 'airship_takeoff') {
              clearCheckpoint(5);
              unlockUpTo(6);
              showTempBanner('Cleared for Takeoff! Flying into the Sky Highlands!');
            } else if (mode === 'moon_leap') {
              clearCheckpoint(6);
              showTempBanner('The Cow Jumped Over the Moon!');
            }
          },
          onCaught: (reason, count) => showCaughtNotice(reason, count),
        });

        if (worldRef.current.cow.cowmouflaged !== lastHiddenFlag) {
          lastHiddenFlag = worldRef.current.cow.cowmouflaged;
          setCowmouflaged(lastHiddenFlag);
        }
      }

      const { callouts, edgeMarkers } = diorama.syncFromWorld(
        worldRef.current,
        isPaused ? 0 : dt
      );
      speechOverlayRef.current?.update(callouts);
      edgePointersRef.current?.update(isPaused ? [] : edgeMarkers);
      diorama.render();

      scheduledId = diorama.scheduleNext(tick);
    };

    const initialSync = diorama.syncFromWorld(worldRef.current, 0.016);
    speechOverlayRef.current?.update(initialSync.callouts);
    edgePointersRef.current?.update(initialSync.edgeMarkers);
    diorama.render();
    scheduledId = diorama.scheduleNext(tick);

    return () => {
      stopped = true;
      diorama.cancelScheduled(scheduledId);
      window.removeEventListener('resize', onResize);
      diorama.dispose();
      dioramaRef.current = null;
    };
  }, [
    unlockAndEnterNextLevel,
    unlockUpTo,
    unlockLevel6Rewards,
    recordChapterClear,
    handleThistleCollected,
    showCaughtNotice,
    showTempBanner,
    persistCheckpoint,
    clearCheckpoint,
  ]);

  const nextLevelId = level < 6 ? ((level + 1) as LevelId) : null;
  const currentMeta = LEVEL_META[level];

  return (
    <main className="relative w-screen h-[100dvh] overflow-hidden bg-[#e7d8bc]">
      {/* Dedicated Empty Mount Point for Full-Viewport 3D Three.js Diorama */}
      <div
        ref={mountRef}
        className="w-full h-full touch-none-strict"
        aria-label="COWMOOFLAGE interactive 3D Scottish felt diorama"
      />

      {/* Subtle Warm Sunlit Afternoon Vignette */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-10 bg-[radial-gradient(ellipse_at_24%_18%,rgba(255,244,210,0.16)_0%,rgba(255,244,210,0)_52%,rgba(46,30,18,0.28)_100%)]"
      />

      {/* In-Game Top HUD Layer (z-20 — sits BELOW SpeechOverlay z-30!) */}
      {started && (
        <header className="pointer-events-none fixed inset-x-0 top-0 z-20 flex items-start justify-between gap-2 px-3 pt-[max(0.75rem,env(safe-area-inset-top))] sm:px-5 sm:pt-4">
          <div className="pointer-events-auto">
            <TodoCloth todos={todos} />
          </div>

          <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={handleTogglePause}
              aria-label="Pause game"
              title="Pause (Esc)"
              className="felt-card felt-stitch-border min-w-[44px] min-h-[44px] px-2.5 sm:px-3 py-2 rounded-xl flex items-center justify-center gap-1.5 text-xs sm:text-sm font-bold text-[#463120] hover:bg-[#faf3e4] active:scale-95 transition-transform whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f4ebd8]"
            >
              <Pause className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="hidden md:inline">Pause</span>
            </button>

            <button
              type="button"
              onClick={handleToggleMapPeek}
              aria-pressed={mapPeek}
              aria-label={mapPeek ? 'Close tabletop overview' : 'Open tabletop overview'}
              title="Tabletop Map Peek (Tab / Z)"
              className={`felt-card felt-stitch-border min-w-[44px] min-h-[44px] px-2.5 sm:px-3 py-2 rounded-xl flex items-center justify-center gap-1.5 text-xs sm:text-sm font-bold active:scale-95 transition-transform whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f4ebd8] ${
                mapPeek
                  ? 'bg-[#d48b1f] text-[#fff8eb] border-[#fff0c8]/80'
                  : 'text-[#463120] hover:bg-[#faf3e4]'
              }`}
            >
              <MapIcon className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline">{mapPeek ? 'Close Map' : 'Map'}</span>
            </button>

            {maxUnlockedLevel > 1 && (
              <button
                type="button"
                onClick={handleCycleUnlockedLevel}
                title="Switch unlocked level"
                className="felt-card felt-stitch-border hidden sm:flex items-center min-h-[44px] px-3 py-2 rounded-xl text-xs sm:text-sm font-bold text-[#463120] hover:bg-[#faf3e4] active:scale-95 transition-transform whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f4ebd8]"
              >
                {currentMeta.short}
                {hardMode ? ' · Hard' : ''}
              </button>
            )}

            <button
              type="button"
              onClick={handleToggleMusic}
              aria-label={musicOn ? 'Pause music' : 'Play music'}
              title={musicOn ? 'Music On' : 'Music Off'}
              className={`felt-card felt-stitch-border min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center active:scale-95 transition-transform focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f4ebd8] ${
                musicOn && !muted ? 'text-[#463120] hover:bg-[#faf3e4]' : 'text-[#8c735a] opacity-75'
              }`}
            >
              <Music className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={handleToggleMute}
              aria-label={muted ? 'Unmute audio' : 'Mute audio'}
              className="felt-card felt-stitch-border min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center text-[#463120] hover:bg-[#faf3e4] active:scale-95 transition-transform focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f4ebd8]"
            >
              {muted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
            </button>

            <button
              type="button"
              onClick={handleResetYard}
              aria-label="Restart chapter"
              className="felt-card felt-stitch-border min-w-[44px] min-h-[44px] px-2.5 sm:px-3.5 py-2 rounded-xl flex items-center justify-center gap-1.5 text-xs sm:text-sm font-bold text-[#463120] hover:bg-[#faf3e4] active:scale-95 transition-transform whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f4ebd8]"
            >
              <RotateCcw className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="hidden md:inline">Reset</span>
            </button>
          </div>
        </header>
      )}

      {/* Off-Screen Objective Compass Pointers & Tabletop Map-Peek Landmarks (z-24) */}
      <EdgePointers ref={edgePointersRef} />

      {/* Top-Layer Character Speech Bubbles (z-30 — ALWAYS overlays above To-Do List & HUD!) */}
      <SpeechOverlay ref={speechOverlayRef} />

      {/* Secret Golden Thistle Discovery Toast (z-36) */}
      {started && thistleToast && (
        <div
          role="status"
          aria-live="polite"
          className="pointer-events-none fixed inset-x-0 top-[max(5rem,env(safe-area-inset-top))] sm:top-6 z-[36] flex justify-center px-4"
        >
          <div className="rounded-2xl border-2 border-dashed border-[#ffe68a]/85 bg-[#632c80] px-5 py-2.5 text-center shadow-[0_8px_22px_rgba(32,12,48,0.45)] flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#ffe37d] shrink-0" aria-hidden="true" />
            <p className="font-storybook font-bold text-sm sm:text-base text-[#fff8e0] leading-tight">
              {thistleToast}
            </p>
          </div>
        </div>
      )}

      {/* Slapstick SPOTTED / BUSTED Consequence Stamp (z-35) */}
      {started && caughtNotice && !thistleToast && (
        <div
          role="alert"
          className="pointer-events-none fixed inset-x-0 top-[max(5.2rem,env(safe-area-inset-top))] sm:top-6 z-[35] flex justify-center px-4"
        >
          <div className="rounded-2xl border-2 border-dashed border-[#fff2d6]/80 bg-[#b32d24] px-5 py-2.5 text-center shadow-[0_8px_22px_rgba(32,12,8,0.45)] max-w-sm">
            <p className="font-storybook font-bold text-base sm:text-lg text-[#fff8eb] tracking-wide leading-tight">
              SPOTTED!
            </p>
            <p className="mt-0.5 text-xs font-semibold text-[#ffe5cc]">
              {caughtNotice.reason}
            </p>
          </div>
        </div>
      )}

      {/* Brief Level Transition Banner */}
      {started && levelBanner && !caughtNotice && !thistleToast && victorySummary === null && (
        <div
          role="status"
          aria-live="polite"
          className="pointer-events-none fixed inset-x-0 top-[max(4.6rem,env(safe-area-inset-top))] sm:top-5 z-25 flex justify-center px-4"
        >
          <div className="felt-card felt-stitch-border rounded-2xl px-4 py-2 text-center shadow-lg">
            <p className="font-storybook font-bold text-sm sm:text-base text-[#432a18] whitespace-nowrap">
              {levelBanner}
            </p>
          </div>
        </div>
      )}

      {/* Non-blocking Level Victory Ribbon with Rosette Medal, Best Time & Stealth Stamp */}
      {started && victorySummary !== null && !paused && (
        <div
          role="status"
          aria-live="polite"
          className="pointer-events-none fixed inset-x-0 top-[max(5.2rem,env(safe-area-inset-top))] sm:top-5 z-[35] flex justify-center px-4"
        >
          <div className="pointer-events-auto felt-card felt-stitch-border rounded-2xl px-4 py-3 sm:px-5 flex flex-wrap items-center justify-center gap-3.5 max-w-xl text-center shadow-xl">
            <div className="text-left min-w-0">
              <p className="font-storybook font-bold text-base sm:text-lg text-[#432a18] leading-tight">
                {currentMeta.victoryTitle}
              </p>
              <div className="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs font-semibold text-[#5a3d24] tabular-nums">
                <span className="inline-flex items-center gap-1 font-bold text-[#9a6312]">
                  <Award className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{formatRosetteName(victorySummary.rosette)}</span>
                </span>
                <span aria-hidden="true" className="text-[#96785a]">·</span>
                <span>
                  {victorySummary.seconds.toFixed(1)}s
                  {victorySummary.isNewBest ? ' (New Best!)' : ''}
                  {victorySummary.hardMode ? ' · Hard' : ''}
                </span>
                <span aria-hidden="true" className="text-[#96785a]">·</span>
                <span className={victorySummary.neverSpotted ? 'text-[#2e6338] font-bold' : ''}>
                  {victorySummary.neverSpotted
                    ? 'Never Spotted!'
                    : `Spotted ${victorySummary.caughtCount}×`}
                </span>
                <span aria-hidden="true" className="text-[#96785a]">·</span>
                <span className="text-[#783794]">Thistles {thistlesFoundCount}/6</span>
              </div>
              <p className="mt-0.5 text-[11.5px] font-medium text-[#75573c]">
                {currentMeta.victorySubtitle}
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {nextLevelId ? (
                <>
                  <button
                    type="button"
                    onClick={() => switchLevel(nextLevelId, true, true)}
                    className="felt-button-amber min-h-[44px] px-4 py-2 rounded-xl text-xs sm:text-sm font-bold text-[#fff8eb] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#432a18]"
                  >
                    Next: {LEVEL_META[nextLevelId].short} →
                  </button>
                  <button
                    type="button"
                    onClick={() => switchLevel(level, false, true)}
                    className="felt-card felt-stitch-border min-h-[44px] px-3 py-2 rounded-xl text-xs sm:text-sm font-bold text-[#463120] hover:bg-[#faf3e4] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#432a18]"
                  >
                    Replay
                  </button>
                </>
              ) : (
                <>
                  {!hardMode && (
                    <button
                      type="button"
                      onClick={() => {
                        handleSelectHardMode(true);
                        switchLevel(1, false, true);
                      }}
                      className="felt-button-amber min-h-[44px] px-4 py-2 rounded-xl text-xs sm:text-sm font-bold text-[#fff8eb] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#432a18]"
                    >
                      Try Hard Mode →
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleReturnToMenu}
                    className="felt-card felt-stitch-border min-h-[44px] px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold text-[#463120] hover:bg-[#faf3e4] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#432a18]"
                  >
                    Menu
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Proper Pause Modal (Esc / Pause Button) */}
      {started && paused && (
        <PauseModal
          level={level}
          hardMode={hardMode}
          thistleFound={progress[level].thistleFound}
          thistlesTotal={thistlesFoundCount}
          musicOn={musicOn}
          muted={muted}
          isTouchOrCompact={isTouchOrCompact}
          onResume={handleTogglePause}
          onRestart={handleResetYard}
          onReturnToMenu={handleReturnToMenu}
          onToggleMusic={handleToggleMusic}
          onToggleMute={handleToggleMute}
        />
      )}

      {/* Wicked Cool Full-Viewport Live Diorama Main Menu — COWMOOFLAGE */}
      {!started && (
        <MainMenu
          selectedLevel={level}
          maxUnlockedLevel={maxUnlockedLevel}
          cowSkin={cowSkin}
          skinUnlocked={skinUnlocked}
          goldenUnlocked={goldenUnlocked}
          progress={progress}
          checkpoints={checkpoints}
          hardMode={hardMode}
          hardUnlocked={hardUnlocked}
          musicOn={musicOn}
          muted={muted}
          isTouchOrCompact={isTouchOrCompact}
          onSelectLevel={handleMenuSelectLevel}
          onPlay={handlePlayFromMenu}
          onRestartChapter={handleRestartFromMenu}
          onPreviewMoo={triggerPreviewMoo}
          onSelectSkin={handleSelectSkin}
          onSelectHardMode={handleSelectHardMode}
          onToggleMusic={handleToggleMusic}
          onToggleMute={handleToggleMute}
        />
      )}

      {/* Ergonomic Mobile Touch Controls */}
      {started && !paused && isTouchOrCompact && (
        <TouchControls
          onMoveVector={handleTouchMove}
          onMooHoldChange={handleTouchMooHoldChange}
          onCharge={triggerCharge}
          cowmouflaged={cowmouflaged}
        />
      )}

      {/* Quiet desktop keyboard hint */}
      {started && !paused && !isTouchOrCompact && (
        <div className="pointer-events-none fixed bottom-3 inset-x-0 z-20 flex justify-center">
          <p className="text-xs font-semibold text-[#fff6e4] drop-shadow-[0_1px_3px_rgba(32,20,10,0.85)] tracking-wide">
            {level === 6 ? (
              <>
                WASD / Arrows · Fly
                <span aria-hidden="true" className="mx-2 opacity-65">·</span>
                Shift / E · Barrel-Roll
                <span aria-hidden="true" className="mx-2 opacity-65">·</span>
                Hold Space · Mega-Moo
                <span aria-hidden="true" className="mx-2 opacity-65">·</span>
                Tab / Z · Map Peek
                <span aria-hidden="true" className="mx-2 opacity-65">·</span>
                Esc · Pause
              </>
            ) : (
              <>
                WASD / Arrows · Trot
                <span aria-hidden="true" className="mx-2 opacity-65">·</span>
                Shift / E · Headbutt
                <span aria-hidden="true" className="mx-2 opacity-65">·</span>
                Hold Space · Mega-Moo
                <span aria-hidden="true" className="mx-2 opacity-65">·</span>
                Tab / Z · Map Peek
                <span aria-hidden="true" className="mx-2 opacity-65">·</span>
                Esc · Pause
              </>
            )}
          </p>
        </div>
      )}
      {/* Cozy Cream-Sky Level Transition Fade Overlay */}
      <div
        aria-hidden="true"
        className={`pointer-events-none fixed inset-0 z-50 bg-[#f6ecd8] transition-opacity duration-300 ${
          transitionFade ? 'opacity-100' : 'opacity-0'
        }`}
      />
    </main>
  );
}
