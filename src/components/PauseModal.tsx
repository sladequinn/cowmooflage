import { Home, Music, Play, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import type { LevelId } from '../game/types';
import { CHAPTERS } from './MainMenu';

interface PauseModalProps {
  level: LevelId;
  hardMode: boolean;
  thistleFound: boolean;
  thistlesTotal: number;
  musicOn: boolean;
  muted: boolean;
  isTouchOrCompact: boolean;
  onResume: () => void;
  onRestart: () => void;
  onReturnToMenu: () => void;
  onToggleMusic: () => void;
  onToggleMute: () => void;
}

export function PauseModal({
  level,
  hardMode,
  thistleFound,
  thistlesTotal,
  musicOn,
  muted,
  isTouchOrCompact,
  onResume,
  onRestart,
  onReturnToMenu,
  onToggleMusic,
  onToggleMute,
}: PauseModalProps) {
  const chapter = CHAPTERS.find((c) => c.id === level) ?? CHAPTERS[0];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="pause-modal-title"
      className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-[#1a110b]/55"
    >
      <div className="felt-card felt-stitch-border w-full max-w-[390px] rounded-2xl p-5 sm:p-6 text-left">
        {/* Quiet Unboxed Header Metadata */}
        <div className="flex items-center justify-between gap-2 text-xs font-semibold text-[#75573c] tabular-nums">
          <span>
            Chapter {chapter.code} · {hardMode ? 'Hard Mode' : 'Normal'}
          </span>
          <span className={thistleFound ? 'text-[#9e6814] font-bold' : ''}>
            {thistleFound ? 'Thistle Found' : `Thistles ${thistlesTotal}/6`}
          </span>
        </div>

        <h2
          id="pause-modal-title"
          className="mt-1 font-storybook font-bold text-2xl text-[#3b2515] leading-tight"
        >
          Paused · {chapter.shortName}
        </h2>
        <p className="mt-1 text-xs font-medium text-[#6f533a]">
          Your checkpoint is auto-saved — backing out won&apos;t lose your progress.
        </p>

        {/* Primary Resume + Restart/Menu Actions */}
        <div className="mt-4 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onResume}
            className="felt-button-amber w-full min-h-[48px] rounded-xl px-5 py-2.5 font-storybook font-bold text-lg text-[#fff8eb] tracking-wide flex items-center justify-center gap-2 whitespace-nowrap menu-lift focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3b2515]"
          >
            <Play className="w-4 h-4 fill-current shrink-0" aria-hidden="true" />
            <span>Resume Chapter</span>
          </button>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onRestart}
              className="min-h-[44px] rounded-xl border-2 border-dashed border-[#8c6b47]/45 bg-[#ebe0c8]/85 hover:bg-[#fbf4e6] px-3 py-2 text-xs sm:text-sm font-bold text-[#463120] flex items-center justify-center gap-1.5 whitespace-nowrap active:scale-95 transition-transform focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3b2515]"
            >
              <RotateCcw className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Restart</span>
            </button>

            <button
              type="button"
              onClick={onReturnToMenu}
              className="min-h-[44px] rounded-xl border-2 border-dashed border-[#8c6b47]/45 bg-[#ebe0c8]/85 hover:bg-[#fbf4e6] px-3 py-2 text-xs sm:text-sm font-bold text-[#463120] flex items-center justify-center gap-1.5 whitespace-nowrap active:scale-95 transition-transform focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3b2515]"
            >
              <Home className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Save &amp; Menu</span>
            </button>
          </div>
        </div>

        {/* Audio Toggles */}
        <div className="mt-3.5 pt-3.5 border-t border-dashed border-[#856242]/35 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onToggleMusic}
            className={`min-h-[44px] rounded-xl border border-[#856242]/35 px-3 py-2 text-xs font-bold flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors ${
              musicOn && !muted
                ? 'bg-[#fbf4e5] text-[#3b2515]'
                : 'bg-[#e2d3b7]/70 text-[#7d644c]'
            }`}
          >
            <Music className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{musicOn ? 'Music On' : 'Music Off'}</span>
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            className={`min-h-[44px] rounded-xl border border-[#856242]/35 px-3 py-2 text-xs font-bold flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors ${
              !muted
                ? 'bg-[#fbf4e5] text-[#3b2515]'
                : 'bg-[#e2d3b7]/70 text-[#7d644c]'
            }`}
          >
            {muted ? (
              <VolumeX className="w-4 h-4 shrink-0" aria-hidden="true" />
            ) : (
              <Volume2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            )}
            <span>{muted ? 'Sound Muted' : 'Sound On'}</span>
          </button>
        </div>

        {/* Quiet Controls Reference */}
        <div className="mt-3.5 pt-3 border-t border-dashed border-[#856242]/35 text-[11.5px] leading-relaxed font-medium text-[#5f452e]">
          {isTouchOrCompact ? (
            <p>
              Stick · Move · Bonk! · Headbutt · Tap Moo! · Startle · Hold Moo! · Mega-Moo · Map ·
              Overview
            </p>
          ) : (
            <p>
              WASD / Arrows · Move · Shift / E · Headbutt · Tap Space · Moo · Hold Space · Mega-Moo
              · Tab / Z · Tabletop Map · Esc · Resume
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
