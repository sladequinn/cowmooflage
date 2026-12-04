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

const LEVEL_TITLES: Record<TodoProgress['level'], string> = {
  1: 'Yard To-Do',
  2: 'Fair To-Do',
  3: 'Loch To-Do',
  4: 'Castle To-Do',
  5: 'Airship To-Do',
  6: 'Sky To-Do',
};

const FINALE_TITLES: Record<TodoProgress['level'], string> = {
  1: 'Gate Key Finale',
  2: '',
  3: 'Nessie Hoax Finale',
  4: 'Royal Decree Finale',
  5: 'Takeoff to the Skies',
  6: 'Over the Moon Finale',
};

export function TodoCloth({ todos }: TodoClothProps) {
  const [collapsed, setCollapsed] = useState(false);

  const coreRows: TodoRow[] =
    todos.level === 1
      ? [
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
        ]
      : todos.level === 2
        ? [
            {
              id: 'bandstand',
              label: 'Crash the North Bandstand',
              done: todos.crashBandstand,
            },
            {
              id: 'ruffle',
              label: `Ruffle 4 fairgoers with a Moo (${Math.min(4, todos.fairgoersRuffled)}/4)`,
              done: todos.fairgoersRuffled >= 4,
            },
            {
              id: 'pumpkinCarpet',
              label: 'Roll Giant Pumpkin to Judge’s Carpet',
              done: todos.pumpkinOnTable,
            },
            {
              id: 'judgeHatFountain',
              label: 'Dunk Judge’s tall hat in fountain',
              done: todos.judgeHatInFountain,
            },
            {
              id: 'berryPie',
              label: 'Startle Judge & dunk Berry Pie',
              done: todos.dunkBerryPie,
            },
          ]
        : todos.level === 3
          ? [
              {
                id: 'caber',
                label: 'Win the NW Caber Toss',
                done: todos.toppleCaber,
              },
              {
                id: 'ambushCaptain',
                label: 'Ambush Captain from rope/heather',
                done: todos.ambushCaptain,
              },
              {
                id: 'photobomb',
                label: `Photobomb 3 tourists as Nessie (${Math.min(3, todos.touristsFooled)}/3)`,
                done: todos.touristsFooled >= 3,
              },
              {
                id: 'haggisTrophy',
                label: 'Punt Haggis Trophy off the Pier',
                done: todos.dunkHaggisTrophy,
              },
            ]
          : todos.level === 4
            ? [
                {
                  id: 'gong',
                  label: 'Ring the East Brass Dinner Gong',
                  done: todos.ringGong,
                },
                {
                  id: 'corgiCarpet',
                  label: `Herd 3 Corgis to Red Carpet (${Math.min(3, todos.corgisOnCarpet)}/3)`,
                  done: todos.corgisOnCarpet >= 3,
                },
                {
                  id: 'topiaryStatue',
                  label: 'Pose as Topiary Statue for a Guard',
                  done: todos.fooledGuardAsStatue,
                },
                {
                  id: 'ladyWig',
                  label: 'Knock off Lady’s beehive wig',
                  done: todos.knockLadyWig,
                },
              ]
            : todos.level === 5
              ? [
                  {
                    id: 'foghorn',
                    label: 'Blast the North Airship Foghorn',
                    done: todos.blastFoghorn,
                  },
                  {
                    id: 'clocksheep',
                    label: `Overwind 3 Clockwork Sheep (${Math.min(3, todos.clockSheepWound)}/3)`,
                    done: todos.clockSheepWound >= 3,
                  },
                  {
                    id: 'sandbags',
                    label: `Drop 3 sandbags down Center Hole (${Math.min(3, todos.sandbagsDropped)}/3)`,
                    done: todos.sandbagsDropped >= 3,
                  },
                  {
                    id: 'megaShortbread',
                    label: 'Drop Mega Shortbread down Hole',
                    done: todos.launchMegaShortbread,
                  },
                ]
              : [
                  {
                    id: 'skyRings',
                    label: `Fly through 5 Golden Sky Rings (${Math.min(5, todos.skyRingsPassed)}/5)`,
                    done: todos.skyRingsPassed >= 5,
                  },
                  {
                    id: 'skyBalloons',
                    label: `Bump 3 Tartan Balloons (${Math.min(3, todos.balloonsBumped)}/3)`,
                    done: todos.balloonsBumped >= 3,
                  },
                  {
                    id: 'ambushBaron',
                    label: 'Ambush Sky-Baron from a Cloud',
                    done: todos.ambushSkyBaron,
                  },
                  {
                    id: 'skyBell',
                    label: 'Ring the North Brass Sky-Bell',
                    done: todos.ringSkyBell,
                  },
                ];

  const finaleRows: TodoRow[] =
    todos.level === 1 && todos.finaleUnlocked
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
      : todos.level === 3 && (todos.finaleUnlocked || todos.wearNessie)
        ? [
            {
              id: 'wearNessie',
              label: 'Wear Nessie suit from North Kiosk',
              done: todos.wearNessie,
              highlight: !todos.wearNessie,
            },
            {
              id: 'nessieHoax',
              label: 'Roar-Moo at the tip of the Pier!',
              done: todos.nessieHoax,
              highlight: todos.wearNessie && !todos.nessieHoax,
            },
          ]
        : todos.level === 4 && (todos.finaleUnlocked || todos.wearRoyal)
          ? [
              {
                id: 'wearRoyal',
                label: 'Don Royal Crown at NE Hamper',
                done: todos.wearRoyal,
                highlight: !todos.wearRoyal,
              },
              {
                id: 'royalMoo',
                label: 'Moo at the Velvet Throne!',
                done: todos.royalMoo,
                highlight: todos.wearRoyal && !todos.royalMoo,
              },
            ]
          : todos.level === 5 && (todos.finaleUnlocked || todos.wearAviator)
            ? [
                {
                  id: 'wearAviator',
                  label: 'Gear up at SW Aviator Trunk',
                  done: todos.wearAviator,
                  highlight: !todos.wearAviator,
                },
                {
                  id: 'skyFinale',
                  label: 'Moo on East Bow Launch Ramp!',
                  done: todos.skyFinale,
                  highlight: todos.wearAviator && !todos.skyFinale,
                },
              ]
            : todos.level === 6 && todos.finaleUnlocked
              ? [
                  {
                    id: 'moonLeap',
                    label: 'Soar & Moo at the East Harvest Moon!',
                    done: todos.moonLeapFinale,
                    highlight: !todos.moonLeapFinale,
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
            {LEVEL_TITLES[todos.level]}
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
                {FINALE_TITLES[todos.level]}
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
