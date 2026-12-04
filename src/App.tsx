import { useCallback, useEffect, useRef, useState } from 'react';
import { Home, Lock, Music, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import { soundEngine } from './audio/soundEngine';
import { SpeechOverlay } from './components/SpeechOverlay';
import type { SpeechOverlayHandle } from './components/SpeechOverlay';
import { TodoCloth } from './components/TodoCloth';
import { TouchControls } from './components/TouchControls';
import { createInitialTodos, createInitialWorld, stepWorld } from './game/simulation';
import { createThreeDiorama } from './game/threeScene';
import type { ThreeDioramaController } from './game/threeScene';
import type { InputState, LevelId, TodoProgress, WorldState } from './game/types';

const LEGACY_LEVEL2_UNLOCK_KEY = 'cowmouflage_lv2_unlocked';
const MAX_LEVEL_UNLOCK_KEY = 'cowmouflage_max_level';

const ALL_LEVELS: LevelId[] = [1, 2, 3, 4, 5];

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
    victorySubtitle: 'Loch Woolness Pier is now unlocked',
    lockHint: 'Unlock the East Gate in Level 1 first',
  },
  3: {
    short: 'Lv 3 · Loch',
    menu: '3 · Loch Woolness',
    banner: 'Level 3 · Loch Woolness Pier!',
    victoryTitle: 'Loch Woolness Hoax Complete!',
    victorySubtitle: 'Castle McFluff is now unlocked',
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
    victoryTitle: 'The Cow Jumped Over the Moon!',
    victorySubtitle: 'Grand Highland Legend · All 5 Levels Cleared',
    lockHint: 'Complete Level 4 to unlock',
  },
};

function readMaxUnlockedLevel(): LevelId {
  try {
    const raw = window.localStorage.getItem(MAX_LEVEL_UNLOCK_KEY);
    const parsed = raw ? Number.parseInt(raw, 10) : 1;
    let maxLvl = Number.isFinite(parsed) ? Math.min(5, Math.max(1, parsed)) : 1;
    if (window.localStorage.getItem(LEGACY_LEVEL2_UNLOCK_KEY) === '1' && maxLvl < 2) {
      maxLvl = 2;
    }
    return maxLvl as LevelId;
  } catch {
    return 1;
  }
}

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const worldRef = useRef<WorldState>(createInitialWorld(false, 1));
  const dioramaRef = useRef<ThreeDioramaController | null>(null);
  const speechOverlayRef = useRef<SpeechOverlayHandle | null>(null);

  const keysRef = useRef<Set<string>>(new Set());
  const touchVecRef = useRef({ x: 0, y: 0 });
  const inputRef = useRef<InputState>({
    moveX: 0,
    moveY: 0,
    mooQueued: false,
    chargeQueued: false,
  });

  const [started, setStarted] = useState(false);
  const [level, setLevel] = useState<LevelId>(1);
  const [maxUnlockedLevel, setMaxUnlockedLevel] = useState<LevelId>(readMaxUnlockedLevel);
  const [muted, setMuted] = useState(false);
  const [musicOn, setMusicOn] = useState(true);
  const [cowmouflaged, setCowmouflaged] = useState(false);
  const [isTouchOrCompact, setIsTouchOrCompact] = useState(true);
  const [todos, setTodos] = useState<TodoProgress>(() => createInitialTodos(1));
  const [victorySeconds, setVictorySeconds] = useState<number | null>(null);
  const [levelBanner, setLevelBanner] = useState<string | null>(null);
  const [caughtNotice, setCaughtNotice] = useState<{ reason: string; count: number } | null>(null);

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

  // Keep Scottish folk soundtrack synced to Main Menu / Levels 1-5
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
    } as const;
    soundEngine.setMusicTrack(trackMap[level]);
  }, [started, level]);

  const showTempBanner = useCallback((msg: string) => {
    setLevelBanner(msg);
    window.setTimeout(() => {
      setLevelBanner((curr) => (curr === msg ? null : curr));
    }, 3400);
  }, []);

  const showCaughtNotice = useCallback((reason: string, count: number) => {
    setCaughtNotice({ reason, count });
    window.setTimeout(() => {
      setCaughtNotice((curr) => (curr && curr.count === count ? null : curr));
    }, 2900);
  }, []);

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

  const switchLevel = useCallback(
    (nextLevel: LevelId, playFanfare = false, autoStart = true) => {
      soundEngine.unlock();
      if (playFanfare) {
        soundEngine.playVictoryFanfare();
      } else {
        soundEngine.playReset();
      }
      const fresh = createInitialWorld(autoStart, nextLevel);
      worldRef.current = fresh;
      dioramaRef.current?.rebuildForWorld(fresh);
      speechOverlayRef.current?.update([]);
      setLevel(nextLevel);
      setStarted(autoStart);
      setCowmouflaged(false);
      setVictorySeconds(null);
      setCaughtNotice(null);
      setTodos(createInitialTodos(nextLevel));
      if (autoStart) {
        showTempBanner(LEVEL_META[nextLevel].banner);
      }
    },
    [showTempBanner]
  );

  const unlockAndEnterLevel2 = useCallback(() => {
    unlockUpTo(2);
    switchLevel(2, true, true);
  }, [unlockUpTo, switchLevel]);

  const handleMenuSelectLevel = useCallback(
    (nextLevel: LevelId) => {
      soundEngine.unlock();
      if (nextLevel > maxUnlockedLevel) return;
      if (worldRef.current.level === nextLevel) return;
      const preview = createInitialWorld(false, nextLevel);
      worldRef.current = preview;
      dioramaRef.current?.rebuildForWorld(preview);
      speechOverlayRef.current?.update([]);
      setLevel(nextLevel);
      setTodos(createInitialTodos(nextLevel));
    },
    [maxUnlockedLevel]
  );

  const handlePlayFromMenu = useCallback(() => {
    soundEngine.unlock();
    const targetLevel: LevelId =
      worldRef.current.level <= maxUnlockedLevel ? worldRef.current.level : 1;
    const fresh = createInitialWorld(true, targetLevel);
    worldRef.current = fresh;
    dioramaRef.current?.rebuildForWorld(fresh);
    speechOverlayRef.current?.update([]);
    setLevel(targetLevel);
    setStarted(true);
    setCowmouflaged(false);
    setVictorySeconds(null);
    setCaughtNotice(null);
    setTodos(createInitialTodos(targetLevel));
    soundEngine.playMoo(false);
    showTempBanner(LEVEL_META[targetLevel].banner);
  }, [showTempBanner, maxUnlockedLevel]);

  const handleReturnToMenu = useCallback(() => {
    soundEngine.unlock();
    soundEngine.playReset();
    const preview = createInitialWorld(false, worldRef.current.level);
    worldRef.current = preview;
    dioramaRef.current?.rebuildForWorld(preview);
    speechOverlayRef.current?.update([]);
    setStarted(false);
    setCowmouflaged(false);
    setVictorySeconds(null);
    setCaughtNotice(null);
    setLevelBanner(null);
    setTodos(createInitialTodos(preview.level));
  }, []);

  const triggerMoo = useCallback(() => {
    soundEngine.unlock();
    if (!worldRef.current.started) return;
    inputRef.current.mooQueued = true;
  }, []);

  const triggerCharge = useCallback(() => {
    soundEngine.unlock();
    if (!worldRef.current.started) return;
    inputRef.current.chargeQueued = true;
  }, []);

  const handleResetYard = useCallback(() => {
    switchLevel(worldRef.current.level, false, true);
  }, [switchLevel]);

  const handleCycleUnlockedLevel = useCallback(() => {
    if (maxUnlockedLevel <= 1) return;
    const next = (((worldRef.current.level % maxUnlockedLevel) + 1) as LevelId);
    switchLevel(next, false, true);
  }, [switchLevel, maxUnlockedLevel]);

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

  // Keyboard bindings: WASD / Arrows to trot, Space to Moo, Shift / E to Headbutt Charge, R to Reset, Esc to Menu
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const code = e.code;
      if (
        code === 'ArrowUp' ||
        code === 'ArrowDown' ||
        code === 'ArrowLeft' ||
        code === 'ArrowRight' ||
        code === 'Space'
      ) {
        e.preventDefault();
      }
      if (!worldRef.current.started) {
        if (code === 'Enter' || code === 'Space') {
          handlePlayFromMenu();
        }
        return;
      }
      if (code === 'Space' && !e.repeat) {
        triggerMoo();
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
      if (code === 'Escape' && !e.repeat) {
        handleReturnToMenu();
        return;
      }
      keysRef.current.add(code);
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.code);
    };

    const onBlur = () => {
      keysRef.current.clear();
      touchVecRef.current.x = 0;
      touchVecRef.current.y = 0;
    };

    window.addEventListener('keydown', onKeyDown, { passive: false });
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [triggerMoo, triggerCharge, handleResetYard, handlePlayFromMenu, handleReturnToMenu]);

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

      stepWorld(worldRef.current, inputRef.current, dt, {
        onTodosChange: (next) => setTodos(next),
        onVictory: (secs, completedLevel) => {
          setVictorySeconds(secs);
          if (completedLevel < 5) {
            unlockUpTo((completedLevel + 1) as LevelId);
          }
        },
        onEnterLevel2: () => unlockAndEnterLevel2(),
        onCaught: (reason, count) => showCaughtNotice(reason, count),
      });

      if (worldRef.current.cow.cowmouflaged !== lastHiddenFlag) {
        lastHiddenFlag = worldRef.current.cow.cowmouflaged;
        setCowmouflaged(lastHiddenFlag);
      }

      const callouts = diorama.syncFromWorld(worldRef.current, dt);
      speechOverlayRef.current?.update(callouts);
      diorama.render();

      scheduledId = diorama.scheduleNext(tick);
    };

    const initialCallouts = diorama.syncFromWorld(worldRef.current, 0.016);
    speechOverlayRef.current?.update(initialCallouts);
    diorama.render();
    scheduledId = diorama.scheduleNext(tick);

    return () => {
      stopped = true;
      diorama.cancelScheduled(scheduledId);
      window.removeEventListener('resize', onResize);
      diorama.dispose();
      dioramaRef.current = null;
    };
  }, [unlockAndEnterLevel2, unlockUpTo, showCaughtNotice]);

  const nextLevelId = level < 5 ? ((level + 1) as LevelId) : null;
  const currentMeta = LEVEL_META[level];
  const nextLockedLevel = maxUnlockedLevel < 5 ? ((maxUnlockedLevel + 1) as LevelId) : null;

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
              onClick={handleReturnToMenu}
              aria-label="Main Menu"
              className="felt-card felt-stitch-border min-w-[44px] min-h-[44px] px-2.5 sm:px-3 py-2 rounded-xl flex items-center justify-center gap-1.5 text-xs sm:text-sm font-bold text-[#463120] hover:bg-[#faf3e4] active:scale-95 transition-transform whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f4ebd8]"
            >
              <Home className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="hidden md:inline">Menu</span>
            </button>

            {maxUnlockedLevel > 1 && (
              <button
                type="button"
                onClick={handleCycleUnlockedLevel}
                title="Switch unlocked level"
                className="felt-card felt-stitch-border min-h-[44px] px-3 py-2 rounded-xl text-xs sm:text-sm font-bold text-[#463120] hover:bg-[#faf3e4] active:scale-95 transition-transform whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f4ebd8]"
              >
                {currentMeta.short}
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
              className="felt-card felt-stitch-border min-h-[44px] px-3 sm:px-3.5 py-2 rounded-xl flex items-center gap-1.5 text-xs sm:text-sm font-bold text-[#463120] hover:bg-[#faf3e4] active:scale-95 transition-transform whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f4ebd8]"
            >
              <RotateCcw className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline">Reset</span>
            </button>
          </div>
        </header>
      )}

      {/* Top-Layer Character Speech Bubbles (z-30 — ALWAYS overlays above To-Do List & HUD!) */}
      <SpeechOverlay ref={speechOverlayRef} />

      {/* Slapstick SPOTTED / BUSTED Consequence Stamp (z-35) */}
      {started && caughtNotice && (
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
      {started && levelBanner && !caughtNotice && victorySeconds === null && (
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

      {/* Non-blocking Level Victory Ribbon (Levels 2, 3, 4, and Grand Finale Level 5) */}
      {started && victorySeconds !== null && (
        <div
          role="status"
          aria-live="polite"
          className="pointer-events-none fixed inset-x-0 top-[max(5.2rem,env(safe-area-inset-top))] sm:top-5 z-[35] flex justify-center px-4"
        >
          <div className="pointer-events-auto felt-card felt-stitch-border rounded-2xl px-4 py-3 sm:px-5 flex flex-wrap items-center justify-center gap-3 max-w-lg text-center shadow-xl">
            <div className="text-left">
              <p className="font-storybook font-bold text-base sm:text-lg text-[#432a18] leading-tight">
                {currentMeta.victoryTitle}
              </p>
              <p className="text-xs font-medium text-[#6e523a] tabular-nums">
                Completed in {victorySeconds.toFixed(1)}s · {currentMeta.victorySubtitle}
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
                <button
                  type="button"
                  onClick={() => switchLevel(1, false, true)}
                  className="felt-button-amber min-h-[44px] px-4 py-2 rounded-xl text-xs sm:text-sm font-bold text-[#fff8eb] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#432a18]"
                >
                  Play Again
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Simple Storybook Main Menu — COWMOOFLAGE */}
      {!started && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#231810]/45 p-4">
          <div className="felt-card felt-stitch-border relative w-full max-w-[408px] rounded-2xl p-5 sm:p-7 text-center shadow-2xl">
            {/* Tiny stitched tartan ribbon accent */}
            <div
              aria-hidden="true"
              className="mx-auto mb-3 h-2.5 w-16 rounded-full bg-[#b6342c] border border-[#f4ebd8]/70"
            />

            <h1 className="font-storybook font-bold text-3xl sm:text-[38px] text-[#3b2515] tracking-tight leading-none">
              COWMOOFLAGE
            </h1>
            <p className="mt-1.5 text-sm font-medium text-[#634832]">
              Hide in the felt, startle the locals, ruffle the Highlands.
            </p>

            {/* 5-Level Sequential Selector (Levels unlock in order 1 -> 2 -> 3 -> 4 -> 5) */}
            <div className="mt-4 grid grid-cols-2 gap-1.5 p-1.5 rounded-xl bg-[#e3d4b8]/75 border border-[#8c6b47]/25">
              {ALL_LEVELS.map((lvl) => {
                const unlocked = lvl <= maxUnlockedLevel;
                const active = level === lvl;
                const meta = LEVEL_META[lvl];
                const isAirshipFinale = lvl === 5;
                return (
                  <button
                    key={lvl}
                    type="button"
                    disabled={!unlocked}
                    onClick={() => handleMenuSelectLevel(lvl)}
                    title={unlocked ? meta.banner : meta.lockHint}
                    className={`min-h-[44px] rounded-lg px-2.5 py-2 text-xs sm:text-[13px] font-bold transition-colors whitespace-nowrap flex items-center justify-center gap-1.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3b2515] ${
                      isAirshipFinale ? 'col-span-2' : ''
                    } ${
                      !unlocked
                        ? 'text-[#8c745c] opacity-65 cursor-not-allowed'
                        : active
                          ? 'bg-[#faf2e2] text-[#3b2515] shadow-sm'
                          : 'text-[#6c5138] hover:text-[#3b2515]'
                    }`}
                  >
                    {!unlocked && <Lock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />}
                    <span>{meta.menu}</span>
                  </button>
                );
              })}
            </div>
            {nextLockedLevel && (
              <p className="mt-1.5 text-[11px] font-medium text-[#7b5d42]">
                {LEVEL_META[nextLockedLevel].lockHint} to open {LEVEL_META[nextLockedLevel].menu}
              </p>
            )}

            {/* Primary Play CTA */}
            <button
              type="button"
              onClick={handlePlayFromMenu}
              className="mt-4 w-full min-h-[50px] felt-button-amber rounded-xl px-6 py-3 font-storybook font-bold text-lg text-[#fff8eb] tracking-wide whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3b2515]"
            >
              Play {currentMeta.short}
            </button>

            {/* Clean Audio Row + Controls Summary */}
            <div className="mt-4 pt-3.5 border-t border-dashed border-[#856242]/35 flex flex-col items-center gap-2.5">
              <div className="flex items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={handleToggleMusic}
                  className="min-h-[40px] px-3 py-1.5 rounded-lg text-xs font-bold text-[#4e3724] hover:bg-[#e5d6ba]/70 transition-colors flex items-center gap-1.5 whitespace-nowrap"
                >
                  <Music className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{musicOn ? 'Music: On' : 'Music: Off'}</span>
                </button>
                <span aria-hidden="true" className="text-[#9b7b5c]">
                  ·
                </span>
                <button
                  type="button"
                  onClick={handleToggleMute}
                  className="min-h-[40px] px-3 py-1.5 rounded-lg text-xs font-bold text-[#4e3724] hover:bg-[#e5d6ba]/70 transition-colors flex items-center gap-1.5 whitespace-nowrap"
                >
                  {muted ? (
                    <VolumeX className="w-3.5 h-3.5" aria-hidden="true" />
                  ) : (
                    <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                  <span>{muted ? 'Sound: Off' : 'Sound: On'}</span>
                </button>
              </div>

              <p className="text-[11.5px] font-medium text-[#6f533b]">
                {isTouchOrCompact
                  ? 'Stick · Trot  ·  Bonk! · Charge  ·  Moo! · Startle'
                  : 'WASD / Arrows · Trot  ·  Shift / E · Headbutt  ·  Space · Moo'}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Ergonomic Mobile Touch Controls */}
      {started && isTouchOrCompact && (
        <TouchControls
          onMoveVector={handleTouchMove}
          onMoo={triggerMoo}
          onCharge={triggerCharge}
          cowmouflaged={cowmouflaged}
        />
      )}

      {/* Quiet desktop keyboard hint */}
      {started && !isTouchOrCompact && (
        <div className="pointer-events-none fixed bottom-3 inset-x-0 z-20 flex justify-center">
          <p className="text-xs font-semibold text-[#fff6e4] drop-shadow-[0_1px_3px_rgba(32,20,10,0.85)] tracking-wide">
            WASD / Arrows · Trot
            <span aria-hidden="true" className="mx-2 opacity-65">
              ·
            </span>
            Shift / E · Headbutt
            <span aria-hidden="true" className="mx-2 opacity-65">
              ·
            </span>
            Space · Moo &amp; Flick
            <span aria-hidden="true" className="mx-2 opacity-65">
              ·
            </span>
            Stand still in cover · Cowmouflage
          </p>
        </div>
      )}
    </main>
  );
}
