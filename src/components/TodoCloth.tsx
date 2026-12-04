import { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import type { TodoProgress } from '../game/types';

interface TodoClothProps {
  todos: TodoProgress;
}

interface TodoRow {
  id: string;
  label: string;
  done: boolean;
  highlight?: boolean;
}

export function TodoCloth({ todos }: TodoClothProps) {
  const [collapsed, setCollapsed] = useState(false);

  const isLevel2 = todos.level === 2;

  const coreRows: TodoRow[] = isLevel2
    ? [
        {
          id: 'bandstand',
          label: 'Crash the Village Bandstand',
          done: todos.crashBandstand,
        },
        {
          id: 'judgeHat',
          label: 'Knock off the Judge’s tall hat',
          done: todos.knockJudgeHat,
        },
        {
          id: 'pumpkins',
          label: `Kick 3 pumpkins in fountain (${Math.min(3, todos.pumpkinsInFountain)}/3)`,
          done: todos.pumpkinsInFountain >= 3,
        },
        {
          id: 'cowmo2',
          label: 'Hide in hay or heather',
          done: todos.cowmouflage,
        },
        {
          id: 'berryPie',
          label: 'Startle Judge & dunk Berry Pie',
          done: todos.dunkBerryPie,
        },
      ]
    : [
        {
          id: 'cowmouflage',
          label: 'Hide in hay or heather',
          done: todos.cowmouflage,
        },
        {
          id: 'knockCap',
          label: 'Knock off the farmer’s cap',
          done: todos.knockCap,
        },
        {
          id: 'pullSweater',
          label: 'Pull sweater off clothesline',
          done: todos.pullSweater,
        },
        {
          id: 'turnips',
          label: `Kick 3 turnips into pond (${Math.min(3, todos.turnipsInPond)}/3)`,
          done: todos.turnipsInPond >= 3,
        },
        {
          id: 'shortbread',
          label: 'Startle farmer & dunk shortbread',
          done: todos.dunkShortbread,
        },
      ];

  const finaleRows: TodoRow[] =
    !isLevel2 && todos.finaleUnlocked
      ? [
          {
            id: 'disguise',
            label: 'Put on Missus’s bonnet at clothesline',
            done: todos.wearDisguise,
            highlight: !todos.wearDisguise,
          },
          {
            id: 'gateKey',
            label: 'Fool farmer at porch for Gate Key',
            done: todos.getGateKey,
            highlight: todos.wearDisguise && !todos.getGateKey,
          },
          {
            id: 'unlockGate',
            label: 'Unlock East Gate to Village Fair',
            done: todos.unlockGate,
            highlight: todos.getGateKey && !todos.unlockGate,
          },
        ]
      : [];

  const allRows = [...coreRows, ...finaleRows];
  const doneCount = allRows.filter((r) => r.done).length;

  return (
    <aside
      aria-label="Angus's To-Do List"
      className="felt-card felt-stitch-border relative rounded-xl text-[#3b2c1e] w-[238px] sm:w-[274px] transition-transform duration-150"
      style={{ transform: 'rotate(-1deg)' }}
    >
      {/* Tiny wooden tack pin at top center */}
      <div
        aria-hidden="true"
        className="absolute -top-2 left-1/2 -translate-x-1/2 w-3.5 h-3.5 rounded-full bg-[#9b442c] border-2 border-[#f4ebd8] shadow-sm"
      />

      <button
        type="button"
        onClick={() => setCollapsed((c) => !c)}
        aria-expanded={!collapsed}
        className="w-full min-h-[44px] px-3.5 py-2 flex items-center justify-between gap-2 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9b442c] rounded-xl"
      >
        <div className="flex items-baseline gap-2 min-w-0">
          <span className="font-storybook font-bold text-sm sm:text-base tracking-tight text-[#432d1c] whitespace-nowrap">
            {isLevel2 ? 'Fair To-Do' : 'Yard To-Do'}
          </span>
          <span className="text-xs font-semibold text-[#7b5d42] tabular-nums whitespace-nowrap">
            {doneCount}/{allRows.length}
          </span>
        </div>
        <span className="text-[#7b5d42] shrink-0" aria-hidden="true">
          {collapsed ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
        </span>
      </button>

      {!collapsed && (
        <div className="px-3.5 pb-3 pt-1 border-t border-dashed border-[#856242]/30">
          <ul className="space-y-1.5">
            {coreRows.map((item) => (
              <li
                key={item.id}
                className="flex items-start gap-2 text-[11.5px] sm:text-[12.5px] leading-snug"
              >
                <span
                  aria-hidden="true"
                  className={`mt-0.5 w-3.5 h-3.5 sm:w-4 sm:h-4 rounded-[4px] border shrink-0 flex items-center justify-center transition-colors duration-150 ${
                    item.done
                      ? 'border-[#b6342c] bg-[#b6342c]/10 text-[#b6342c]'
                      : 'border-[#8a6a4b]/60 bg-white/40'
                  }`}
                >
                  {item.done && (
                    <svg viewBox="0 0 14 14" className="w-2.5 h-2.5 sm:w-3 sm:h-3" fill="none">
                      <path
                        d="M2.5 7.4L5.6 10.4L11.5 3.6"
                        stroke="currentColor"
                        strokeWidth="2.4"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  )}
                </span>
                <span
                  className={`font-medium tabular-nums transition-colors duration-150 ${
                    item.done
                      ? 'line-through decoration-[#b6342c] decoration-2 text-[#7c6550]'
                      : 'text-[#362518]'
                  }`}
                >
                  {item.label}
                </span>
              </li>
            ))}
          </ul>

          {finaleRows.length > 0 && (
            <div className="mt-2.5 pt-2 border-t border-dashed border-[#b67a2c]/45">
              <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#9d591c] mb-1.5">
                Gate Key Finale
              </p>
              <ul className="space-y-1.5">
                {finaleRows.map((item) => (
                  <li
                    key={item.id}
                    className="flex items-start gap-2 text-[11.5px] sm:text-[12.5px] leading-snug"
                  >
                    <span
                      aria-hidden="true"
                      className={`mt-0.5 w-3.5 h-3.5 sm:w-4 sm:h-4 rounded-[4px] border shrink-0 flex items-center justify-center transition-colors duration-150 ${
                        item.done
                          ? 'border-[#b6342c] bg-[#b6342c]/10 text-[#b6342c]'
                          : item.highlight
                            ? 'border-[#c67b1f] bg-[#f8d568]/35'
                            : 'border-[#8a6a4b]/60 bg-white/40'
                      }`}
                    >
                      {item.done && (
                        <svg viewBox="0 0 14 14" className="w-2.5 h-2.5 sm:w-3 sm:h-3" fill="none">
                          <path
                            d="M2.5 7.4L5.6 10.4L11.5 3.6"
                            stroke="currentColor"
                            strokeWidth="2.4"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                      )}
                    </span>
                    <span
                      className={`font-semibold transition-colors duration-150 ${
                        item.done
                          ? 'line-through decoration-[#b6342c] decoration-2 text-[#7c6550]'
                          : item.highlight
                            ? 'text-[#7c3d12]'
                            : 'text-[#362518]'
                      }`}
                    >
                      {item.label}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </aside>
  );
}
