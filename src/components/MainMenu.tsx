import { Award, Crown, Flame, Lock, Music, Play, RotateCcw, Sparkles, Volume2, VolumeX } from 'lucide-react';
import {
  countFoundThistles,
  getBestChapterRosette,
  getRosetteForTime,
} from '../game/gameProgress';
import type { CheckpointMap, ProgressMap, RosetteTier } from '../game/gameProgress';
import type { CowSkin, LevelId } from '../game/types';

export interface ChapterDescriptor {
  id: LevelId;
  code: string;
  shortName: string;
  fullTitle: string;
  foe: string;
  setting: string;
  blurb: string;
  lockHint: string;
  accentHex: string;
}

export const CHAPTERS: ChapterDescriptor[] = [
  {
    id: 1,
    code: '01',
    shortName: 'Cottage Yard',
    fullTitle: 'The Cottage Yard',
    foe: 'Farmer MacTartan',
    setting: 'Sunlit Croft',
    blurb: 'Cowmouflage in hay and heather, pinch the shortbread tin, and snag the East Gate key.',
    lockHint: '',
    accentHex: '#5c8c42',
  },
  {
    id: 2,
    code: '02',
    shortName: 'Village Fair',
    fullTitle: 'Highland Village Fair',
    foe: 'Fair Judge McGuffin',
    setting: 'Tartan Meadow',
    blurb: 'Crash the brass bandstand, roll the colossal prize pumpkin to judging, and duck the crowd.',
    lockHint: 'Unlock the East Gate in Chapter 1',
    accentHex: '#b6342c',
  },
  {
    id: 3,
    code: '03',
    shortName: 'Loch Woolness',
    fullTitle: 'Loch Woolness Pier',
    foe: 'Capt. MacMist',
    setting: 'Misty Waterside',
    blurb: 'Don the Nessie disguise, photobomb tourists along the jetty, and roar from the pier tip.',
    lockHint: 'Complete Chapter 2 to unlock',
    accentHex: '#2f6d8f',
  },
  {
    id: 4,
    code: '04',
    shortName: 'Castle McFluff',
    fullTitle: 'Castle McFluff Tea Party',
    foe: 'Lady McFluff',
    setting: 'Royal Courtyard',
    blurb: 'Slip past the Royal Guards, herd the palace corgis onto the red carpet, and claim the throne.',
    lockHint: 'Complete Chapter 3 to unlock',
    accentHex: '#7c3f6b',
  },
  {
    id: 5,
    code: '05',
    shortName: 'Tartan Airship',
    fullTitle: 'The Grand Tartan Airship',
    foe: 'Prof. Woolsworth',
    setting: 'Highland Clouds',
    blurb: 'Drop ballast down the open sky hatch, blast the brass foghorn, and launch off the bow.',
    lockHint: 'Complete Chapter 4 to unlock',
    accentHex: '#c87f24',
  },
  {
    id: 6,
    code: '06',
    shortName: 'Sky Highlands',
    fullTitle: 'Sky Highlands',
    foe: 'Baron Von Wool',
    setting: 'Twilight Skies',
    blurb: 'Take flight through golden rings, hide in cloud banks, and leap over the Harvest Moon.',
    lockHint: 'Complete Chapter 5 to unlock',
    accentHex: '#3e4c94',
  },
];

function HighlandCrestSvg({ skin }: { skin: CowSkin }) {
  const hornStroke = skin === 'starlight' || skin === 'golden' ? '#ffe07d' : '#f3e5c7';
  const headFill = skin === 'starlight' ? '#263161' : skin === 'golden' ? '#d49d27' : '#b85b24';
  const fringeFill = skin === 'starlight' ? '#374682' : skin === 'golden' ? '#f0c248' : '#d27337';
  const snoutFill = skin === 'starlight' ? '#d5c8aa' : skin === 'golden' ? '#f4de9e' : '#e8caa4';

  return (
    <svg
      viewBox="0 0 64 52"
      className="w-11 h-9 sm:w-14 sm:h-11 shrink-0 drop-shadow-[0_3px_6px_rgba(20,11,5,0.45)]"
      aria-hidden="true"
    >
      {/* Sweeping Highland Horns */}
      <path
        d="M17 25 C6 22, 3 12, 8 4 C10 11, 15 15, 22 17"
        fill="none"
        stroke={hornStroke}
        strokeWidth="4.4"
        strokeLinecap="round"
      />
      <path
        d="M47 25 C58 22, 61 12, 56 4 C54 11, 49 15, 42 17"
        fill="none"
        stroke={hornStroke}
        strokeWidth="4.4"
        strokeLinecap="round"
      />
      {/* Shaggy Head Silhouette */}
      <path
        d="M18 20 C18 13, 46 13, 46 20 L48 33 C48 41, 41 46, 32 46 C23 46, 16 41, 16 33 Z"
        fill={headFill}
        stroke="#f4ebd8"
        strokeWidth="1.8"
      />
      {/* Fluffy Fringe Bangs */}
      <path
        d="M18 22 C23 28, 28 28, 32 23 C36 28, 41 28, 46 22 C44 16, 20 16, 18 22 Z"
        fill={fringeFill}
      />
      {/* Snout */}
      <ellipse cx="32" cy="37.5" rx="10.5" ry="6.5" fill={snoutFill} />
      <circle cx="28" cy="37" r="1.5" fill="#3a2415" />
      <circle cx="36" cy="37" r="1.5" fill="#3a2415" />
      {/* Crescent Starlight Charm, Emerald Tartan Clasp, or Golden Bell */}
      {skin === 'starlight' ? (
        <path
          d="M34 9.5 A4.5 4.5 0 1 0 34 16.5 A3.3 3.3 0 1 1 34 9.5 Z"
          fill="#ffe07d"
        />
      ) : skin === 'golden' ? (
        <polygon
          points="32,7 34.2,11.5 39,12.2 35.5,15.4 36.4,20 32,17.7 27.6,20 28.5,15.4 25,12.2 29.8,11.5"
          fill="#ffe878"
          stroke="#7b4e0d"
          strokeWidth="1"
        />
      ) : (
        <circle cx="32" cy="48.5" r="2.6" fill="#f2cf78" stroke="#6a3e19" strokeWidth="1" />
      )}
    </svg>
  );
}

function RosetteRibbonSvg({ tier, className = 'w-4 h-4' }: { tier: RosetteTier; className?: string }) {
  if (tier === 'none') return null;
  const fill = tier === 'gold' ? '#e6b235' : tier === 'silver' ? '#cfd6de' : '#c67a45';
  const stroke = tier === 'gold' ? '#7a4d0c' : tier === 'silver' ? '#566270' : '#693616';
  const ribbon = tier === 'gold' ? '#b6342c' : tier === 'silver' ? '#2e5d82' : '#2d6342';
  return (
    <svg viewBox="0 0 20 24" className={`${className} shrink-0`} aria-hidden="true">
      <path d="M7 14 L5.5 22.5 L9 20.5 L10 22.5 L11 20.5 L14.5 22.5 L13 14 Z" fill={ribbon} />
      <circle cx="10" cy="9" r="6.8" fill={fill} stroke={stroke} strokeWidth="1.5" />
      <circle cx="10" cy="9" r="3.4" fill="none" stroke="#fff8e3" strokeWidth="1" strokeDasharray="1.8 1.2" />
    </svg>
  );
}

function formatRosetteLabel(tier: RosetteTier): string {
  if (tier === 'gold') return 'Gold Rosette';
  if (tier === 'silver') return 'Silver Rosette';
  if (tier === 'bronze') return 'Bronze Rosette';
  return '';
}

function ChapterEmblemSvg({ level }: { level: LevelId }) {
  switch (level) {
    case 1:
      return (
        <svg viewBox="0 0 36 36" className="w-8 h-8 shrink-0" aria-hidden="true">
          <path d="M5 19 L18 8 L31 19" fill="none" stroke="#8a3f15" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="9" y="18" width="18" height="12" rx="1.5" fill="#e8d8bc" stroke="#5b3d24" strokeWidth="1.8" />
          <rect x="15.5" y="22" width="5" height="8" rx="1" fill="#b6342c" />
          <rect x="23" y="9" width="3.5" height="6" fill="#7a5e48" />
        </svg>
      );
    case 2:
      return (
        <svg viewBox="0 0 36 36" className="w-8 h-8 shrink-0" aria-hidden="true">
          <path d="M4 11 Q18 16 32 11" fill="none" stroke="#5b3d24" strokeWidth="1.8" />
          <polygon points="8,12 13,13 10.5,20" fill="#b6342c" />
          <polygon points="15.5,13.5 20.5,13.5 18,21" fill="#e0a938" />
          <polygon points="23,13 28,12 25.5,20" fill="#2c5c43" />
          <ellipse cx="18" cy="27" rx="8.5" ry="5.5" fill="#d96b1f" stroke="#7d370d" strokeWidth="1.5" />
          <path d="M18 21.5 L19 19" stroke="#3c6e34" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 3:
      return (
        <svg viewBox="0 0 36 36" className="w-8 h-8 shrink-0" aria-hidden="true">
          <path d="M9 24 C10 15, 16 11, 20 13 C23 14, 21 18, 25 18" fill="none" stroke="#2f6d4f" strokeWidth="3.2" strokeLinecap="round" />
          <circle cx="21" cy="13.5" r="1.2" fill="#f4ebd8" />
          <path d="M4 25 Q9 22 14 25 T24 25 T32 25" fill="none" stroke="#2f6d8f" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M6 29.5 Q11 27 16 29.5 T26 29.5 T32 29.5" fill="none" stroke="#5897b8" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    case 4:
      return (
        <svg viewBox="0 0 36 36" className="w-8 h-8 shrink-0" aria-hidden="true">
          <path d="M7 25 L9 12 L14.5 18 L18 9 L21.5 18 L27 12 L29 25 Z" fill="#e6b74c" stroke="#6c4516" strokeWidth="1.8" strokeLinejoin="round" />
          <rect x="7" y="25" width="22" height="4" rx="1.5" fill="#7c3f6b" stroke="#4a213f" strokeWidth="1.4" />
          <circle cx="18" cy="19.5" r="2" fill="#b6342c" />
        </svg>
      );
    case 5:
      return (
        <svg viewBox="0 0 36 36" className="w-8 h-8 shrink-0" aria-hidden="true">
          <ellipse cx="18" cy="15" rx="12" ry="7.5" fill="#b6342c" stroke="#522119" strokeWidth="1.6" />
          <path d="M10 10.5 Q18 15 10 19.5 M26 10.5 Q18 15 26 19.5" fill="none" stroke="#f2cf78" strokeWidth="1.3" />
          <line x1="14" y1="22.5" x2="15" y2="26" stroke="#5b3d24" strokeWidth="1.4" />
          <line x1="22" y1="22.5" x2="21" y2="26" stroke="#5b3d24" strokeWidth="1.4" />
          <rect x="13" y="25.5" width="10" height="4.5" rx="1.5" fill="#7a4c28" stroke="#452915" strokeWidth="1.3" />
        </svg>
      );
    case 6:
      return (
        <svg viewBox="0 0 36 36" className="w-8 h-8 shrink-0" aria-hidden="true">
          <path d="M21 8 A10 10 0 1 0 28 24 A7.5 7.5 0 1 1 21 8 Z" fill="#ffe07d" stroke="#8a6318" strokeWidth="1.5" strokeLinejoin="round" />
          <circle cx="25.5" cy="11.5" r="1.6" fill="#ffe07d" />
          <circle cx="29" cy="16" r="1.1" fill="#f4ebd8" />
          <circle cx="11" cy="27" r="1.3" fill="#ffe07d" />
        </svg>
      );
  }
}

interface MainMenuProps {
  selectedLevel: LevelId;
  maxUnlockedLevel: LevelId;
  cowSkin: CowSkin;
  skinUnlocked: boolean;
  goldenUnlocked: boolean;
  progress: ProgressMap;
  checkpoints: CheckpointMap;
  hardMode: boolean;
  hardUnlocked: boolean;
  musicOn: boolean;
  muted: boolean;
  isTouchOrCompact: boolean;
  onSelectLevel: (level: LevelId) => void;
  onPlay: () => void;
  onRestartChapter: () => void;
  onPreviewMoo: () => void;
  onSelectSkin: (skin: CowSkin) => void;
  onSelectHardMode: (hard: boolean) => void;
  onToggleMusic: () => void;
  onToggleMute: () => void;
}

export function MainMenu({
  selectedLevel,
  maxUnlockedLevel,
  cowSkin,
  skinUnlocked,
  goldenUnlocked,
  progress,
  checkpoints,
  hardMode,
  hardUnlocked,
  musicOn,
  muted,
  isTouchOrCompact,
  onSelectLevel,
  onPlay,
  onRestartChapter,
  onPreviewMoo,
  onSelectSkin,
  onSelectHardMode,
  onToggleMusic,
  onToggleMute,
}: MainMenuProps) {
  const activeChapter = CHAPTERS.find((c) => c.id === selectedLevel) ?? CHAPTERS[0];
  const nextLocked = CHAPTERS.find((c) => c.id === maxUnlockedLevel + 1) ?? null;
  const useStarlightStyle = cowSkin === 'starlight' || selectedLevel === 6;
  const activeRecord = progress[activeChapter.id];
  const activeCheckpoint = checkpoints[activeChapter.id] ?? null;
  const activeModeBest = hardMode ? activeRecord.bestTimeHard : activeRecord.bestTimeNormal;
  const activeRosette = getRosetteForTime(activeChapter.id, activeModeBest);
  const foundThistlesCount = countFoundThistles(progress);

  return (
    <div className="fixed inset-0 z-[25] pointer-events-none flex flex-col justify-between overflow-hidden">
      {/* Subtle Asymmetric Editorial Scrims — Keeps Right/Upper 3D Diorama Wide Open! */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#1a110b]/55 via-transparent to-[#1a110b]/82 lg:bg-gradient-to-r lg:from-[#1b120b]/80 lg:via-[#1b120b]/36 lg:to-transparent"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none hidden lg:block absolute inset-x-0 bottom-0 h-44 bg-gradient-to-t from-[#170f09]/85 via-[#170f09]/40 to-transparent"
      />

      {/* Interactive Open-Stage Hit Area — Click Angus/Diorama to hear him Moo! */}
      <button
        type="button"
        onClick={onPreviewMoo}
        aria-label="Tap Angus in the 3D diorama to Moo"
        className="pointer-events-auto absolute inset-0 z-0 cursor-pointer bg-transparent focus:outline-none"
      />

      {/* Top Row: Brand Lockup (Left) + Quiet Audio Controls (Right) */}
      <div className="relative z-10 flex items-start justify-between gap-4 px-4 pt-[max(1rem,env(safe-area-inset-top))] sm:px-7 sm:pt-6">
        <div className="pointer-events-auto max-w-md">
          <div className="flex items-center gap-3">
            <HighlandCrestSvg skin={cowSkin} />
            <div className="min-w-0">
              <h1 className="font-storybook font-bold text-[clamp(2rem,4.4vw,3.55rem)] leading-[0.94] tracking-tight text-[#fff8ea] drop-shadow-[0_4px_14px_rgba(22,12,6,0.75)]">
                COWMOOFLAGE
              </h1>
              <div
                aria-hidden="true"
                className="mt-2 h-1.5 w-32 sm:w-44 rounded-full tartan-strip border border-[#f4ebd8]/60 shadow-sm"
              />
            </div>
          </div>
          <p className="mt-2 text-xs sm:text-sm font-medium text-[#f5e7ce] drop-shadow-[0_2px_6px_rgba(20,11,5,0.85)] tracking-[0.01em] max-w-sm">
            A needle-felted Scottish stealth-slapstick caper.
          </p>
        </div>

        {/* Clean Tactile Audio Toggles */}
        <div className="pointer-events-auto flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onToggleMusic}
            aria-label={musicOn ? 'Turn music off' : 'Turn music on'}
            className={`felt-card felt-stitch-border menu-lift min-h-[44px] min-w-[44px] px-3 py-2 rounded-xl flex items-center justify-center gap-1.5 text-xs font-bold whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f4ebd8] ${
              musicOn && !muted
                ? 'text-[#3b2515] hover:bg-[#fbf5e8]'
                : 'text-[#876d55] opacity-80 hover:opacity-100'
            }`}
          >
            <Music className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span className="hidden sm:inline">{musicOn ? 'Music' : 'Music Off'}</span>
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'Unmute sound' : 'Mute sound'}
            className={`felt-card felt-stitch-border menu-lift min-h-[44px] min-w-[44px] px-3 py-2 rounded-xl flex items-center justify-center gap-1.5 text-xs font-bold whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f4ebd8] ${
              !muted
                ? 'text-[#3b2515] hover:bg-[#fbf5e8]'
                : 'text-[#876d55] opacity-80 hover:opacity-100'
            }`}
          >
            {muted ? (
              <VolumeX className="w-4 h-4 shrink-0" aria-hidden="true" />
            ) : (
              <Volume2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            )}
            <span className="hidden sm:inline">{muted ? 'Muted' : 'Sound'}</span>
          </button>
        </div>
      </div>

      {/* Middle Zone: Left-Anchored Stitched Chapter Folio (Right side stays open for Angus!) */}
      <div className="relative z-10 flex-1 flex items-end lg:items-center px-4 sm:px-7 py-2 sm:py-4 pointer-events-none">
        <section
          aria-label="Selected chapter details and launch controls"
          className="pointer-events-auto felt-card felt-stitch-border w-full max-w-[410px] rounded-2xl p-4 sm:p-6 text-left"
        >
          {/* Quiet Unboxed Chapter Metadata + Bespoke Crest */}
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#75573c] tabular-nums">
                <span>Chapter {activeChapter.code}</span>
                <span aria-hidden="true">·</span>
                <span className="truncate">{activeChapter.foe}</span>
              </div>
              <h2 className="mt-1 font-storybook font-bold text-xl sm:text-2xl text-[#3b2515] leading-tight [text-wrap:balance]">
                {activeChapter.fullTitle}
              </h2>
            </div>
            <ChapterEmblemSvg level={activeChapter.id} />
          </div>

          <p className="mt-2 text-xs sm:text-[13.5px] leading-relaxed font-medium text-[#5d432d]">
            {activeChapter.blurb}
          </p>

          {/* Quiet Unboxed Chapter Record Line (Best Time · Rosette · Stealth · Thistle) */}
          {(activeModeBest !== null || activeRecord.neverSpotted || activeRecord.thistleFound) && (
            <div className="mt-2.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11.5px] font-semibold text-[#6b4c30] tabular-nums">
              {activeModeBest !== null && (
                <span className="inline-flex items-center gap-1 text-[#3b2515] font-bold">
                  <RosetteRibbonSvg tier={activeRosette} className="w-3.5 h-4" />
                  <span>
                    Best {activeModeBest.toFixed(1)}s · {formatRosetteLabel(activeRosette)}
                  </span>
                </span>
              )}
              {activeRecord.neverSpotted && (
                <span className="inline-flex items-center gap-1 text-[#2e6338] font-bold">
                  {activeModeBest !== null && <span aria-hidden="true" className="text-[#8a6a4a]">·</span>}
                  <span>Never Spotted</span>
                </span>
              )}
              {activeRecord.thistleFound && (
                <span className="inline-flex items-center gap-1 text-[#783794] font-bold">
                  {(activeModeBest !== null || activeRecord.neverSpotted) && (
                    <span aria-hidden="true" className="text-[#8a6a4a]">·</span>
                  )}
                  <span>Golden Thistle Found</span>
                </span>
              )}
            </div>
          )}

          {/* Saved Mid-Chapter Checkpoint Notice */}
          {activeCheckpoint && (
            <p className="mt-2 text-[11.5px] font-bold text-[#9a5710] tabular-nums">
              Checkpoint saved · {activeCheckpoint.completedTasks}/{activeCheckpoint.totalTasks}{' '}
              tasks · {activeCheckpoint.elapsedPlayTime.toFixed(1)}s
              {activeCheckpoint.hardMode ? ' · Hard' : ''}
            </p>
          )}

          {/* Primary Play / Continue Action + Optional Restart + Preview Moo */}
          <div className="mt-4 flex items-center gap-2">
            <button
              type="button"
              onClick={onPlay}
              className={`flex-1 min-h-[48px] sm:min-h-[52px] rounded-xl px-4 sm:px-5 py-2.5 font-storybook font-bold text-base sm:text-lg tracking-wide flex items-center justify-center gap-2 whitespace-nowrap menu-lift focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3b2515] ${
                useStarlightStyle
                  ? 'felt-button-starlight text-[#ffe699]'
                  : 'felt-button-amber text-[#fff8eb]'
              }`}
            >
              <Play className="w-4 h-4 fill-current shrink-0" aria-hidden="true" />
              <span>
                {activeCheckpoint
                  ? `Continue Ch. ${activeChapter.id}${activeCheckpoint.hardMode ? ' · Hard' : ''}`
                  : `Play Chapter ${activeChapter.id}${hardMode ? ' · Hard' : ''}`}
              </span>
            </button>

            {activeCheckpoint && (
              <button
                type="button"
                onClick={onRestartChapter}
                title="Start this chapter fresh from the beginning"
                aria-label="Restart chapter from beginning"
                className="min-h-[48px] sm:min-h-[52px] min-w-[46px] px-3 py-2 rounded-xl border-2 border-dashed border-[#8c6b47]/45 bg-[#ebe0c8]/80 hover:bg-[#fbf4e6] text-xs font-bold text-[#4a321f] active:scale-95 menu-lift flex items-center justify-center gap-1 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3b2515]"
              >
                <RotateCcw className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span className="hidden sm:inline">Fresh</span>
              </button>
            )}

            <button
              type="button"
              onClick={onPreviewMoo}
              title="Make Angus moo in the diorama"
              className="min-h-[48px] sm:min-h-[52px] px-3 sm:px-3.5 py-2 rounded-xl border-2 border-dashed border-[#8c6b47]/45 bg-[#ebe0c8]/80 hover:bg-[#fbf4e6] text-xs sm:text-sm font-bold text-[#4a321f] active:scale-95 menu-lift whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3b2515]"
            >
              Moo!
            </button>
          </div>

          {/* Hairline-Divided 3-Coat Wardrobe & Challenge Controls */}
          <div className="mt-4 pt-3.5 border-t border-dashed border-[#856242]/35 space-y-3">
            <div>
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <span className="text-[11px] font-semibold text-[#75573c]">Angus Coat</span>
                <span className="text-[11px] font-semibold text-[#783794] tabular-nums">
                  {foundThistlesCount}/6 Golden Thistles
                </span>
              </div>
              <div className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-[#e2d3b7]/85">
                <button
                  type="button"
                  onClick={() => onSelectSkin('classic')}
                  className={`min-h-[34px] rounded-md px-2 text-xs font-bold whitespace-nowrap transition-colors ${
                    cowSkin === 'classic'
                      ? 'bg-[#fbf4e5] text-[#3b2515] shadow-sm'
                      : 'text-[#6a4f37] hover:text-[#3b2515]'
                  }`}
                >
                  Classic
                </button>
                <button
                  type="button"
                  disabled={!skinUnlocked}
                  onClick={() => onSelectSkin('starlight')}
                  title={
                    skinUnlocked
                      ? 'Starlight Moon-Cow Coat'
                      : 'Complete Chapter 6 to unlock Starlight Coat'
                  }
                  className={`min-h-[34px] rounded-md px-2 text-xs font-bold whitespace-nowrap flex items-center justify-center gap-1 transition-colors ${
                    !skinUnlocked
                      ? 'text-[#8f775f] opacity-65 cursor-not-allowed'
                      : cowSkin === 'starlight'
                        ? 'bg-[#293468] text-[#ffe07d] shadow-sm'
                        : 'text-[#6a4f37] hover:text-[#3b2515]'
                  }`}
                >
                  {skinUnlocked ? (
                    <Sparkles className="w-3 h-3 shrink-0" aria-hidden="true" />
                  ) : (
                    <Lock className="w-3 h-3 shrink-0" aria-hidden="true" />
                  )}
                  <span>Starlight</span>
                </button>
                <button
                  type="button"
                  disabled={!goldenUnlocked}
                  onClick={() => onSelectSkin('golden')}
                  title={
                    goldenUnlocked
                      ? 'Golden Fleece Coat'
                      : 'Find all 6 hidden Golden Thistles to unlock'
                  }
                  className={`min-h-[34px] rounded-md px-2 text-xs font-bold whitespace-nowrap flex items-center justify-center gap-1 transition-colors ${
                    !goldenUnlocked
                      ? 'text-[#8f775f] opacity-65 cursor-not-allowed'
                      : cowSkin === 'golden'
                        ? 'bg-[#b57c16] text-[#fff8dc] shadow-sm'
                        : 'text-[#6a4f37] hover:text-[#3b2515]'
                  }`}
                >
                  {goldenUnlocked ? (
                    <Crown className="w-3 h-3 shrink-0" aria-hidden="true" />
                  ) : (
                    <Lock className="w-3 h-3 shrink-0" aria-hidden="true" />
                  )}
                  <span>Golden</span>
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between gap-3">
              <span className="text-[11px] font-semibold text-[#75573c] shrink-0">Challenge</span>
              <div className="flex-1 max-w-[220px] flex items-center gap-1 p-1 rounded-lg bg-[#e2d3b7]/85">
                <button
                  type="button"
                  onClick={() => onSelectHardMode(false)}
                  className={`flex-1 min-h-[32px] rounded-md px-2 text-xs font-bold whitespace-nowrap transition-colors ${
                    !hardMode
                      ? 'bg-[#fbf4e5] text-[#3b2515] shadow-sm'
                      : 'text-[#6a4f37] hover:text-[#3b2515]'
                  }`}
                >
                  Normal
                </button>
                <button
                  type="button"
                  disabled={!hardUnlocked}
                  onClick={() => onSelectHardMode(true)}
                  title={
                    hardUnlocked
                      ? 'Hard Mode: Snappier patrols, wider cones & cloud-sweeping Baron'
                      : 'Complete Chapter 6 to unlock Hard Mode'
                  }
                  className={`flex-1 min-h-[32px] rounded-md px-2 text-xs font-bold whitespace-nowrap flex items-center justify-center gap-1 transition-colors ${
                    !hardUnlocked
                      ? 'text-[#8f775f] opacity-65 cursor-not-allowed'
                      : hardMode
                        ? 'bg-[#a62d24] text-[#fff8eb] shadow-sm'
                        : 'text-[#6a4f37] hover:text-[#3b2515]'
                  }`}
                >
                  {hardUnlocked ? (
                    <Flame className="w-3 h-3 shrink-0" aria-hidden="true" />
                  ) : (
                    <Lock className="w-3 h-3 shrink-0" aria-hidden="true" />
                  )}
                  <span>Hard</span>
                </button>
              </div>
            </div>
          </div>

          {nextLocked ? (
            <p className="mt-2.5 text-[11.5px] font-medium text-[#75573c]">
              Next unlock: {nextLocked.lockHint}
            </p>
          ) : !skinUnlocked ? (
            <p className="mt-2.5 text-[11.5px] font-medium text-[#75573c]">
              Beat Chapter 6 for Starlight Coat &amp; Hard Mode · Find 6 Thistles for Golden Fleece.
            </p>
          ) : !goldenUnlocked ? (
            <p className="mt-2.5 text-[11.5px] font-medium text-[#6c4f36]">
              Find all 6 hidden Golden Thistles ({foundThistlesCount}/6) to unlock Golden Fleece.
            </p>
          ) : (
            <p className="mt-2.5 text-[11.5px] font-medium text-[#6c4f36] inline-flex items-center gap-1">
              <Award className="w-3.5 h-3.5 text-[#b57c16] shrink-0" aria-hidden="true" />
              <span>All chapters, coats, and Golden Thistles collected!</span>
            </p>
          )}
        </section>
      </div>

      {/* Bottom Zone: Sweeping 6-Chapter Highland Trail Selector */}
      <div className="relative z-10 px-4 pb-[max(0.85rem,env(safe-area-inset-bottom))] sm:px-7 sm:pb-5 pointer-events-none">
        <div className="max-w-[1280px] mx-auto">
          <div className="relative pointer-events-auto">
            {/* Stitched Golden Trail Line connecting all 6 chapters on desktop */}
            <div
              aria-hidden="true"
              className="hidden lg:block absolute left-8 right-8 top-1/2 -translate-y-1/2 border-t-2 border-dashed border-[#f2cf78]/45 pointer-events-none"
            />

            <nav
              aria-label="Highland chapters"
              className="relative grid grid-cols-3 lg:grid-cols-6 gap-2 sm:gap-2.5"
            >
              {CHAPTERS.map((chap) => {
                const unlocked = chap.id <= maxUnlockedLevel;
                const active = chap.id === selectedLevel;
                const rec = progress[chap.id];
                const cp = checkpoints[chap.id] ?? null;
                const rosette = getBestChapterRosette(chap.id, rec);
                const bestSec = hardMode ? rec.bestTimeHard : rec.bestTimeNormal;
                return (
                  <button
                    key={chap.id}
                    type="button"
                    disabled={!unlocked}
                    onClick={() => onSelectLevel(chap.id)}
                    title={unlocked ? `${chap.code} · ${chap.fullTitle}` : chap.lockHint}
                    aria-current={active ? 'page' : undefined}
                    className={`group relative min-h-[54px] sm:min-h-[64px] rounded-xl px-2.5 sm:px-3.5 py-2 text-left flex flex-col justify-between overflow-hidden menu-lift focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f4ebd8] ${
                      active
                        ? 'felt-card felt-stitch-border -translate-y-1 text-[#3b2515]'
                        : unlocked
                          ? 'felt-dark-card border border-[#f2dec0]/20 text-[#f5ead4] hover:-translate-y-0.5 hover:border-[#f2cf78]/65'
                          : 'bg-[#1f1610]/70 border border-[#f2dec0]/10 text-[#9c8772] opacity-70 cursor-not-allowed'
                    }`}
                  >
                    {/* Crisp Top Accent Thread */}
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-0 top-0 h-1"
                      style={{
                        backgroundColor: unlocked ? chap.accentHex : 'rgba(140, 118, 96, 0.35)',
                      }}
                    />

                    <div className="flex items-center justify-between gap-1 pt-0.5">
                      <span
                        className={`text-[11px] font-bold tabular-nums ${
                          active
                            ? 'text-[#8a582c]'
                            : unlocked
                              ? 'text-[#f2cf78]'
                              : 'text-[#87725e]'
                        }`}
                      >
                        {chap.code}
                      </span>
                      {!unlocked ? (
                        <Lock className="w-3 h-3 shrink-0 opacity-80" aria-hidden="true" />
                      ) : (
                        <span className="inline-flex items-center gap-1 min-w-0">
                          {cp && (
                            <span
                              title={`Checkpoint saved (${cp.completedTasks}/${cp.totalTasks})`}
                              className={`text-[10px] font-bold tabular-nums shrink-0 ${
                                active ? 'text-[#a35b12]' : 'text-[#ffd47a]'
                              }`}
                            >
                              {cp.completedTasks}/{cp.totalTasks}
                            </span>
                          )}
                          {rec.thistleFound && (
                            <span
                              title="Golden Thistle found"
                              className="w-2 h-2 rounded-full bg-[#e6b235] ring-1 ring-[#783794] shrink-0"
                            />
                          )}
                          {rosette !== 'none' ? (
                            <RosetteRibbonSvg tier={rosette} className="w-3.5 h-4" />
                          ) : !cp ? (
                            <span
                              className={`hidden sm:inline text-[10.5px] font-medium truncate ${
                                active ? 'text-[#7b5d42]' : 'text-[#cdbba0]'
                              }`}
                            >
                              {chap.setting}
                            </span>
                          ) : null}
                        </span>
                      )}
                    </div>

                    <div className="mt-0.5 flex items-baseline justify-between gap-1">
                      <span className="font-storybook font-bold text-xs sm:text-sm leading-tight truncate">
                        {chap.shortName}
                      </span>
                      {unlocked && bestSec !== null && (
                        <span
                          className={`hidden sm:inline text-[10px] font-semibold tabular-nums shrink-0 ${
                            active ? 'text-[#7b5d42]' : 'text-[#e5d2b0]'
                          }`}
                        >
                          {bestSec.toFixed(0)}s
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Quiet Single-Line Control Reference */}
          <div className="mt-2.5 flex items-center justify-between gap-4 text-[11.5px] font-medium text-[#efe0c4]/90 drop-shadow-[0_1px_4px_rgba(18,10,5,0.9)]">
            <p className="truncate">
              {isTouchOrCompact
                ? 'Stick · Move  ·  Bonk! · Charge  ·  Hold Moo! · Mega-Moo  ·  Map · Overview'
                : 'WASD / Arrows · Move  ·  Shift / E · Headbutt  ·  Hold Space · Mega-Moo  ·  Tab · Map Peek'}
            </p>
            <p className="hidden md:block whitespace-nowrap shrink-0 text-[#f2cf78]/90">
              Click Angus to Moo
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
