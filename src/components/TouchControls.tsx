import { useRef, useState } from 'react';
import type { PointerEvent as ReactPointerEvent } from 'react';

interface TouchControlsProps {
  onMoveVector: (x: number, y: number) => void;
  onMooHoldChange: (held: boolean) => void;
  onCharge: () => void;
  cowmouflaged: boolean;
}

const MAX_RADIUS = 40;

export function TouchControls({
  onMoveVector,
  onMooHoldChange,
  onCharge,
  cowmouflaged,
}: TouchControlsProps) {
  const padRef = useRef<HTMLDivElement | null>(null);
  const activePointerId = useRef<number | null>(null);
  const mooPointerId = useRef<number | null>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0, active: false });
  const [mooHeld, setMooHeld] = useState(false);

  const updateFromClient = (clientX: number, clientY: number) => {
    const el = padRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width * 0.5;
    const cy = rect.top + rect.height * 0.5;
    const dx = clientX - cx;
    const dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    const clamped = Math.min(dist, MAX_RADIUS);
    const angle = Math.atan2(dy, dx);
    const kx = dist > 2 ? Math.cos(angle) * clamped : 0;
    const ky = dist > 2 ? Math.sin(angle) * clamped : 0;

    setKnob({ x: kx, y: ky, active: true });
    onMoveVector(kx / MAX_RADIUS, ky / MAX_RADIUS);
  };

  const handlePadDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (activePointerId.current !== null) return;
    activePointerId.current = e.pointerId;
    e.currentTarget.setPointerCapture(e.pointerId);
    updateFromClient(e.clientX, e.clientY);
  };

  const handlePadMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (activePointerId.current !== e.pointerId) return;
    updateFromClient(e.clientX, e.clientY);
  };

  const handlePadRelease = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (activePointerId.current !== e.pointerId) return;
    activePointerId.current = null;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    setKnob({ x: 0, y: 0, active: false });
    onMoveVector(0, 0);
  };

  const handleMooDown = (e: ReactPointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    if (mooPointerId.current !== null) return;
    mooPointerId.current = e.pointerId;
    e.currentTarget.setPointerCapture(e.pointerId);
    setMooHeld(true);
    onMooHoldChange(true);
  };

  const handleMooUp = (e: ReactPointerEvent<HTMLButtonElement>) => {
    if (mooPointerId.current !== e.pointerId) return;
    mooPointerId.current = null;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    setMooHeld(false);
    onMooHoldChange(false);
  };

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-20 flex items-end justify-between px-4 pb-[max(1.1rem,env(safe-area-inset-bottom))] sm:px-7 sm:pb-7">
      {/* Left Thumb Zone: Stitched Felt Virtual Joystick */}
      <div
        ref={padRef}
        role="application"
        aria-label="Move Angus joystick"
        onPointerDown={handlePadDown}
        onPointerMove={handlePadMove}
        onPointerUp={handlePadRelease}
        onPointerCancel={handlePadRelease}
        className="pointer-events-auto touch-none-strict relative w-[110px] h-[110px] rounded-full bg-[#f4ebd8]/80 border-2 border-dashed border-[#6b4d33]/70 shadow-lg flex items-center justify-center"
      >
        <span aria-hidden="true" className="absolute top-2.5 w-1.5 h-1.5 rounded-full bg-[#6b4d33]/45" />
        <span aria-hidden="true" className="absolute bottom-2.5 w-1.5 h-1.5 rounded-full bg-[#6b4d33]/45" />
        <span aria-hidden="true" className="absolute left-2.5 w-1.5 h-1.5 rounded-full bg-[#6b4d33]/45" />
        <span aria-hidden="true" className="absolute right-2.5 w-1.5 h-1.5 rounded-full bg-[#6b4d33]/45" />

        <div
          className={`w-12 h-12 rounded-full bg-[#c86428] border-2 border-[#f4ebd8] shadow-md flex items-center justify-center transition-transform ${
            knob.active ? 'duration-0 scale-95' : 'duration-150'
          }`}
          style={{
            transform: `translate3d(${knob.x}px, ${knob.y}px, 0)`,
          }}
        >
          <div className="w-5 h-5 rounded-full border border-dashed border-[#f7dfb9]/75" />
        </div>
      </div>

      {/* Right Thumb Zone: Headbutt Charge + Hold-to-Charge Mega-Moo buttons */}
      <div className="pointer-events-auto flex items-end gap-3">
        {/* Chunky Headbutt / Charge Button */}
        <button
          type="button"
          onPointerDown={(e) => {
            e.preventDefault();
            onCharge();
          }}
          aria-label="Headbutt charge"
          className="touch-none-strict w-[66px] h-[66px] sm:w-[70px] sm:h-[70px] rounded-full bg-[#8e362c] border-2 border-dashed border-[#f4dfd0]/80 text-[#fff8eb] font-storybook font-bold text-[15px] tracking-tight flex flex-col items-center justify-center select-none shadow-[0_5px_0_#5c1f19,0_8px_16px_rgba(30,15,10,0.32)] active:translate-y-[3px] active:shadow-[0_2px_0_#5c1f19] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#f4ebd8] transition-transform duration-100"
        >
          <span className="leading-none">Bonk!</span>
          <span className="text-[9.5px] font-sans font-semibold text-[#ffd8cc]/90 mt-0.5 whitespace-nowrap">
            Charge
          </span>
        </button>

        {/* Moo & Hold-to-Charge Mega-Moo Button */}
        <div className="flex flex-col items-center gap-1.5">
          {cowmouflaged && (
            <span className="text-[11px] font-bold tracking-wide text-[#f7ebd2] drop-shadow-[0_1px_2px_rgba(0,0,0,0.75)] whitespace-nowrap">
              Ambush ready
            </span>
          )}
          <button
            type="button"
            onPointerDown={handleMooDown}
            onPointerUp={handleMooUp}
            onPointerCancel={handleMooUp}
            onLostPointerCapture={handleMooUp}
            aria-label="Tap to Moo or hold for Mega-Moo"
            className={`touch-none-strict felt-button-amber w-[76px] h-[76px] sm:w-[82px] sm:h-[82px] rounded-full border-2 border-dashed border-[#f6dfb8]/80 text-[#fff8eb] font-storybook font-bold text-lg tracking-tight flex flex-col items-center justify-center select-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#f4ebd8] transition-transform duration-100 ${
              mooHeld ? 'scale-105 ring-2 ring-[#ffe494]' : ''
            }`}
          >
            <span className="leading-none">Moo!</span>
            <span className="text-[10px] font-sans font-semibold text-[#ffe4bd]/90 mt-0.5 whitespace-nowrap">
              {mooHeld ? 'Charging…' : 'Hold: Mega'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
