import { forwardRef, useImperativeHandle, useRef, useState } from 'react';
import type { EdgeMarker } from '../game/threeScene';

export interface EdgePointersHandle {
  update: (markers: EdgeMarker[]) => void;
}

interface RenderMarker {
  id: string;
  label: string;
  kind: 'goal' | 'thistle';
  onScreen: boolean;
  initX: number;
  initY: number;
  initAngle: number;
}

/**
 * High-frequency DOM-updated directional compass pins for off-screen objectives
 * and tabletop map-peek landmarks. Zero React re-renders while pins slide smoothly.
 */
export const EdgePointers = forwardRef<EdgePointersHandle>(function EdgePointers(_props, ref) {
  const [items, setItems] = useState<RenderMarker[]>([]);
  const containerMapRef = useRef<Map<string, HTMLDivElement>>(new Map());
  const arrowMapRef = useRef<Map<string, HTMLSpanElement>>(new Map());
  const lastSignatureRef = useRef('');

  useImperativeHandle(ref, () => ({
    update(markers: EdgeMarker[]) {
      let sig = '';
      for (let i = 0; i < markers.length; i++) {
        const m = markers[i];
        sig += `${m.id}|${m.label}|${m.kind}|${m.onScreen ? '1' : '0'};`;
      }

      if (sig !== lastSignatureRef.current) {
        lastSignatureRef.current = sig;
        setItems(
          markers.map((m) => ({
            id: m.id,
            label: m.label,
            kind: m.kind,
            onScreen: m.onScreen,
            initX: m.x,
            initY: m.y,
            initAngle: m.angle,
          }))
        );
      }

      for (let i = 0; i < markers.length; i++) {
        const m = markers[i];
        const el = containerMapRef.current.get(m.id);
        if (el) {
          if (m.onScreen) {
            el.style.transform = `translate3d(${m.x.toFixed(1)}px, ${m.y.toFixed(1)}px, 0) translate(-50%, -100%)`;
          } else {
            el.style.transform = `translate3d(${m.x.toFixed(1)}px, ${m.y.toFixed(1)}px, 0) translate(-50%, -50%)`;
          }
        }
        const arrow = arrowMapRef.current.get(m.id);
        if (arrow && !m.onScreen) {
          const deg = (m.angle * 180) / Math.PI;
          arrow.style.transform = `rotate(${deg.toFixed(1)}deg)`;
        }
      }
    },
  }));

  if (items.length === 0) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[24] overflow-hidden"
    >
      {items.map((item) => {
        const isThistle = item.kind === 'thistle';
        const deg = (item.initAngle * 180) / Math.PI;
        return (
          <div
            key={item.id}
            ref={(el) => {
              if (el) {
                containerMapRef.current.set(item.id, el);
              } else {
                containerMapRef.current.delete(item.id);
              }
            }}
            style={{
              transform: item.onScreen
                ? `translate3d(${item.initX.toFixed(1)}px, ${item.initY.toFixed(1)}px, 0) translate(-50%, -100%)`
                : `translate3d(${item.initX.toFixed(1)}px, ${item.initY.toFixed(1)}px, 0) translate(-50%, -50%)`,
            }}
            className="absolute left-0 top-0 will-change-transform"
          >
            {item.onScreen ? (
              <div
                className={`relative rounded-xl border-2 border-dashed px-2.5 py-1 shadow-[0_4px_12px_rgba(24,14,8,0.42)] flex items-center gap-1.5 ${
                  isThistle
                    ? 'bg-[#6c328a] text-[#ffefad] border-[#f4d468]/85'
                    : 'bg-[#f6edda] text-[#3c2514] border-[#b87b28]/85'
                }`}
              >
                <span
                  className={`w-2 h-2 rounded-full shrink-0 ${
                    isThistle ? 'bg-[#ffe066]' : 'bg-[#d48b1f]'
                  }`}
                />
                <span className="text-[11px] font-extrabold leading-none whitespace-nowrap">
                  {item.label}
                </span>
                <span
                  className={`absolute left-1/2 -bottom-[5px] -translate-x-1/2 w-2 h-2 rotate-45 border-r-2 border-b-2 ${
                    isThistle
                      ? 'bg-[#6c328a] border-r-[#f4d468]/85 border-b-[#f4d468]/85'
                      : 'bg-[#f6edda] border-r-[#b87b28]/85 border-b-[#b87b28]/85'
                  }`}
                />
              </div>
            ) : (
              <div
                className={`rounded-xl border-2 border-dashed px-2.5 py-1 shadow-[0_4px_12px_rgba(24,14,8,0.42)] flex items-center gap-1.5 ${
                  isThistle
                    ? 'bg-[#6c328a] text-[#ffefad] border-[#f4d468]/85'
                    : 'bg-[#d48b1f] text-[#fffaf0] border-[#fff1c9]/85'
                }`}
              >
                <span className="text-[11px] font-extrabold leading-none whitespace-nowrap">
                  {item.label}
                </span>
                <span
                  ref={(el) => {
                    if (el) {
                      arrowMapRef.current.set(item.id, el);
                    } else {
                      arrowMapRef.current.delete(item.id);
                    }
                  }}
                  style={{ transform: `rotate(${deg.toFixed(1)}deg)` }}
                  className="inline-flex items-center justify-center w-3.5 h-3.5 shrink-0"
                >
                  <svg viewBox="0 0 12 12" className="w-3.5 h-3.5 fill-current">
                    <path d="M2 2.2 L10.5 6 L2 9.8 L4.1 6 Z" />
                  </svg>
                </span>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
});
