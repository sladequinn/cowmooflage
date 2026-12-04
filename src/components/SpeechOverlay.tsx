import { forwardRef, useImperativeHandle, useRef, useState } from 'react';
import type { CalloutVariant, ProjectedCallout } from '../game/threeScene';

export interface SpeechOverlayHandle {
  update: (callouts: ProjectedCallout[]) => void;
}

interface RenderItem {
  id: string;
  speaker?: string;
  text: string;
  variant: CalloutVariant;
  initX: number;
  initY: number;
}

const VARIANT_CLASSES: Record<CalloutVariant, { box: string; tail: string; speaker: string }> = {
  cream: {
    box: 'bg-[#f7efdf] text-[#3d2716] border-[#785536]/70',
    tail: 'bg-[#f7efdf] border-r-[#785536]/70 border-b-[#785536]/70',
    speaker: 'text-[#875f3c]',
  },
  alert: {
    box: 'bg-[#b83228] text-[#fff9ed] border-[#fff4dd]/75',
    tail: 'bg-[#b83228] border-r-[#fff4dd]/75 border-b-[#fff4dd]/75',
    speaker: 'text-[#ffe0b8]',
  },
  cowmo: {
    box: 'bg-[#547240] text-[#fff9ed] border-[#edf5df]/75',
    tail: 'bg-[#547240] border-r-[#edf5df]/75 border-b-[#edf5df]/75',
    speaker: 'text-[#dcecc8]',
  },
  gold: {
    box: 'bg-[#d49322] text-[#fffaf0] border-[#fff4d4]/80',
    tail: 'bg-[#d49322] border-r-[#fff4d4]/80 border-b-[#fff4d4]/80',
    speaker: 'text-[#fff3cc]',
  },
  villager: {
    box: 'bg-[#efe4cc] text-[#3b2718] border-[#6e523a]/70',
    tail: 'bg-[#efe4cc] border-r-[#6e523a]/70 border-b-[#6e523a]/70',
    speaker: 'text-[#7b593c]',
  },
};

/**
 * Top-most screen-space speech bubble layer (z-30) — ALWAYS overlays cleanly above
 * the To-Do list and HUD so the Farmer's, Judge's, and Villagers' words are never hidden.
 */
export const SpeechOverlay = forwardRef<SpeechOverlayHandle>(function SpeechOverlay(_props, ref) {
  const [items, setItems] = useState<RenderItem[]>([]);
  const nodeMapRef = useRef<Map<string, HTMLDivElement>>(new Map());
  const lastSignatureRef = useRef('');

  useImperativeHandle(ref, () => ({
    update(callouts: ProjectedCallout[]) {
      let sig = '';
      for (let i = 0; i < callouts.length; i++) {
        const c = callouts[i];
        sig += `${c.id}|${c.variant}|${c.speaker ?? ''}|${c.text};`;
      }

      if (sig !== lastSignatureRef.current) {
        lastSignatureRef.current = sig;
        setItems(
          callouts.map((c) => ({
            id: c.id,
            speaker: c.speaker,
            text: c.text,
            variant: c.variant,
            initX: c.x,
            initY: c.y,
          }))
        );
      }

      for (let i = 0; i < callouts.length; i++) {
        const c = callouts[i];
        const el = nodeMapRef.current.get(c.id);
        if (el) {
          el.style.transform = `translate3d(${c.x.toFixed(1)}px, ${c.y.toFixed(1)}px, 0) translate(-50%, -100%)`;
        }
      }
    },
  }));

  if (items.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-0 z-30 overflow-hidden"
    >
      {items.map((item) => {
        const style = VARIANT_CLASSES[item.variant];
        return (
          <div
            key={item.id}
            ref={(el) => {
              if (el) {
                nodeMapRef.current.set(item.id, el);
              } else {
                nodeMapRef.current.delete(item.id);
              }
            }}
            style={{
              transform: `translate3d(${item.initX.toFixed(1)}px, ${item.initY.toFixed(1)}px, 0) translate(-50%, -100%)`,
            }}
            className="absolute left-0 top-0 will-change-transform"
          >
            <div
              className={`relative rounded-2xl border-2 border-dashed px-3.5 py-1.5 shadow-[0_4px_12px_rgba(32,20,10,0.34)] max-w-[260px] text-center ${style.box}`}
            >
              {item.speaker && (
                <p className={`text-[10px] font-bold tracking-wide leading-none mb-0.5 ${style.speaker}`}>
                  {item.speaker}
                </p>
              )}
              <p className="text-xs sm:text-[13px] font-extrabold leading-tight whitespace-nowrap">
                {item.text}
              </p>
              <span
                aria-hidden="true"
                className={`absolute left-1/2 -bottom-[6px] -translate-x-1/2 w-2.5 h-2.5 rotate-45 border-r-2 border-b-2 ${style.tail}`}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
});
