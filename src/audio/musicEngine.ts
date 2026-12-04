// Procedural 112 BPM Whimsical Scottish Folk Cozy Soundtrack Engine for COWMOOFLAGE
// Close-mic'd, dry acoustic storybook production: muted felt piano, pizzicato strings,
// staccato bassoon, acoustic guitar, Celtic tin whistle, soft accordion, walking upright bass,
// gentle brushed snare, and playful woodblock taps. Three seamlessly loopable tracks.

export type MusicTrackId = 'menu' | 'level1' | 'level2' | 'level3' | 'level4' | 'level5' | 'level6';

const BPM = 112;
const EIGHTH_SEC = 60 / BPM / 2; // ~0.26786s per eighth note
const SWING_AMOUNT = 0.055; // Subtle playful storybook lilt on off-beat eighths
const LOOKAHEAD_MS = 25;
const SCHEDULE_AHEAD_SEC = 0.14;

/** Convert MIDI note number to Hz */
function midiToHz(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

// MIDI helpers (D Major / G Major / B Minor Scottish folk palette)
const N = {
  D2: 38, E2: 40, Fs2: 42, G2: 43, Gs2: 44, A2: 45, As2: 46, B2: 47,
  C3: 48, Cs3: 49, D3: 50, E3: 52, Fs3: 54, G3: 55, A3: 57, B3: 59,
  C4: 60, Cs4: 61, D4: 62, E4: 64, Fs4: 66, G4: 67, A4: 69, B4: 71,
  C5: 72, Cs5: 73, D5: 74, E5: 76, Fs5: 78, G5: 79, A5: 81, B5: 83,
  D6: 86,
} as const;

interface TrackPattern {
  steps: number; // 64 eighth notes = 8 bars of 4/4
  bass: (number | null)[];
  pianoChords: (number[] | null)[];
  guitarArp: (number | null)[];
  pizz: (number | null)[];
  bassoon: (number | null)[];
  whistle: (number | null)[];
  accordion: (number[] | null)[];
  brush: (number | null)[]; // velocity 0..1
  woodblock: (number | null)[]; // 1 = low, 2 = high
}

function makeEmpty(len: number): null[] {
  return new Array<null>(len).fill(null);
}

function fillAt<T>(arr: (T | null)[], entries: [number, T][]): (T | null)[] {
  for (const [idx, val] of entries) {
    if (idx >= 0 && idx < arr.length) arr[idx] = val;
  }
  return arr;
}

/**
 * TRACK 1: MAIN MENU — "Tweed & Tea by the Hearth" (D Major, warm & cozy storybook feel)
 * Spacious 8-bar loop featuring muted felt piano, light acoustic guitar, delicate tin whistle,
 * soft accordion swells, sneaky bass roots, and gentle woodblock ticks.
 */
function buildMenuTrack(): TrackPattern {
  const S = 64;
  const bass = fillAt<number>(makeEmpty(S), [
    // Bar 1: D
    [0, N.D2], [4, N.A2], [6, N.Fs2],
    // Bar 2: G
    [8, N.G2], [12, N.D3], [14, N.B2],
    // Bar 3: Bm7
    [16, N.B2], [20, N.Fs2], [22, N.A2],
    // Bar 4: A7sus4 -> A
    [24, N.A2], [28, N.E2], [30, N.A2],
    // Bar 5: D/F#
    [32, N.Fs2], [36, N.D3], [38, N.A2],
    // Bar 6: Gmaj7
    [40, N.G2], [44, N.B2], [46, N.D3],
    // Bar 7: Em7 -> A7
    [48, N.E2], [52, N.A2], [54, N.Cs3],
    // Bar 8: D (turnaround)
    [56, N.D2], [60, N.A2], [62, N.E2],
  ]);

  const pianoChords = fillAt<number[]>(makeEmpty(S), [
    [0, [N.D4, N.Fs4, N.A4]], [4, [N.D4, N.E4, N.A4]],
    [8, [N.D4, N.G4, N.B4]], [12, [N.D4, N.G4, N.A4]],
    [16, [N.D4, N.Fs4, N.B4]], [20, [N.D4, N.Fs4, N.A4]],
    [24, [N.D4, N.E4, N.A4]], [28, [N.Cs4, N.E4, N.A4]],
    [32, [N.D4, N.Fs4, N.A4]], [36, [N.D4, N.Fs4, N.B4]],
    [40, [N.D4, N.G4, N.B4]], [44, [N.Fs4, N.G4, N.B4]],
    [48, [N.E4, N.G4, N.B4]], [52, [N.E4, N.G4, N.A4]],
    [56, [N.D4, N.Fs4, N.A4]], [61, [N.E4, N.A4]],
  ]);

  const guitarArp = fillAt<number>(makeEmpty(S), [
    [0, N.D3], [2, N.A3], [3, N.Fs4], [5, N.A3], [7, N.E4],
    [8, N.G3], [10, N.D4], [11, N.B4], [13, N.D4], [15, N.G4],
    [16, N.B3], [18, N.Fs4], [19, N.D4], [21, N.Fs4], [23, N.A4],
    [24, N.A3], [26, N.E4], [27, N.A4], [29, N.G4], [31, N.E4],
    [32, N.Fs3], [34, N.D4], [35, N.A4], [37, N.Fs4], [39, N.D4],
    [40, N.G3], [42, N.D4], [43, N.B4], [45, N.G4], [47, N.D4],
    [48, N.E3], [50, N.B3], [51, N.G4], [52, N.A3], [54, N.E4], [55, N.Cs4],
    [56, N.D3], [58, N.A3], [59, N.Fs4], [61, N.D4], [63, N.A3],
  ]);

  const pizz = fillAt<number>(makeEmpty(S), [
    [2, N.Fs4], [6, N.A4],
    [10, N.G4], [14, N.D4],
    [18, N.B4], [22, N.Fs4],
    [26, N.E4], [30, N.G4],
    [34, N.A4], [38, N.Fs4],
    [42, N.B4], [46, N.G4],
    [50, N.G4], [54, N.E4],
    [58, N.Fs4], [62, N.A4],
  ]);

  // Cheeky quiet bassoon echoes in bars 4 & 8
  const bassoon = fillAt<number>(makeEmpty(S), [
    [13, N.B3], [14, N.A3], [15, N.G3],
    [29, N.E3], [30, N.Fs3], [31, N.G3],
    [45, N.B3], [46, N.A3], [47, N.G3],
    [59, N.Fs3], [60, N.E3], [61, N.D3],
  ]);

  // Gentle Celtic tin whistle lullaby motif
  const whistle = fillAt<number>(makeEmpty(S), [
    [0, N.A5], [2, N.Fs5], [4, N.D5], [6, N.E5],
    [8, N.G5], [10, N.Fs5], [12, N.D5],
    [16, N.B5], [18, N.A5], [20, N.Fs5], [22, N.D5],
    [24, N.E5], [28, N.A5],
    [32, N.Fs5], [34, N.E5], [36, N.D5], [38, N.Fs5],
    [40, N.G5], [42, N.A5], [44, N.B5],
    [48, N.G5], [50, N.E5], [52, N.A5], [54, N.G5],
    [56, N.Fs5], [58, N.E5], [60, N.D5],
  ]);

  const accordion = fillAt<number[]>(makeEmpty(S), [
    [0, [N.D4, N.A4]],
    [16, [N.B3, N.Fs4]],
    [32, [N.D4, N.Fs4]],
    [48, [N.E4, N.G4]],
    [56, [N.D4, N.A4]],
  ]);

  const brush = fillAt<number>(makeEmpty(S), [
    [2, 0.35], [6, 0.42], [10, 0.35], [14, 0.42],
    [18, 0.35], [22, 0.42], [26, 0.35], [30, 0.45],
    [34, 0.35], [38, 0.42], [42, 0.35], [46, 0.42],
    [50, 0.35], [54, 0.42], [58, 0.35], [62, 0.38],
  ]);

  const woodblock = fillAt<number>(makeEmpty(S), [
    [4, 1], [12, 2], [20, 1], [28, 2], [31, 1],
    [36, 1], [44, 2], [52, 1], [60, 2],
  ]);

  return { steps: S, bass, pianoChords, guitarArp, pizz, bassoon, whistle, accordion, brush, woodblock };
}

/**
 * TRACK 2: LEVEL 1 (Cottage Yard) — "Sneakin' Past the Shortbread"
 * Bouncy, mischievous B Minor / D Major tip-toe caper!
 * Walking upright bass + cheeky staccato bassoon lead + pizzicato strings + woodblock taps + Celtic whistle flourishes.
 */
function buildLevel1Track(): TrackPattern {
  const S = 64;
  // Sneaky walking upright bass (quarter-note tip-toe + occasional pickup!)
  const bass = fillAt<number>(makeEmpty(S), [
    // Bar 1: Bm
    [0, N.B2], [2, N.Fs2], [4, N.B2], [6, N.Cs3],
    // Bar 2: Em -> F#
    [8, N.E2], [10, N.G2], [12, N.Fs2], [14, N.A2],
    // Bar 3: D -> A
    [16, N.D2], [18, N.Fs2], [20, N.A2], [22, N.G2],
    // Bar 4: Bm -> F#7 turnaround
    [24, N.Fs2], [26, N.E2], [28, N.Fs2], [30, N.A2],
    // Bar 5: G
    [32, N.G2], [34, N.B2], [36, N.D3], [38, N.B2],
    // Bar 6: D/F#
    [40, N.Fs2], [42, N.A2], [44, N.D3], [46, N.A2],
    // Bar 7: Em7 -> A7
    [48, N.E2], [50, N.G2], [52, N.A2], [54, N.E2],
    // Bar 8: Bm sneaky walk-up
    [56, N.B2], [58, N.Fs2], [60, N.G2], [62, N.A2], [63, N.As2 ?? N.A2],
  ]);

  // Warm muted felt piano off-beat comping
  const pianoChords = fillAt<number[]>(makeEmpty(S), [
    [2, [N.D4, N.Fs4, N.B4]], [6, [N.D4, N.Fs4, N.B4]],
    [10, [N.E4, N.G4, N.B4]], [14, [N.Cs4, N.Fs4, N.A4]],
    [18, [N.D4, N.Fs4, N.A4]], [22, [N.Cs4, N.E4, N.A4]],
    [26, [N.D4, N.Fs4, N.B4]], [30, [N.E4, N.Fs4, N.A4]],
    [34, [N.D4, N.G4, N.B4]], [38, [N.D4, N.G4, N.B4]],
    [42, [N.D4, N.Fs4, N.A4]], [46, [N.D4, N.Fs4, N.A4]],
    [50, [N.E4, N.G4, N.B4]], [54, [N.Cs4, N.G4, N.A4]],
    [58, [N.D4, N.Fs4, N.B4]], [62, [N.E4, N.A4]],
  ]);

  // Cheeky staccato bassoon tip-toe melody!
  const bassoon = fillAt<number>(makeEmpty(S), [
    [0, N.B3], [1, N.D4], [2, N.Fs4], [4, N.D4], [5, N.B3], [6, N.A3],
    [8, N.G3], [9, N.B3], [10, N.E4], [12, N.Fs3], [14, N.A3], [15, N.Cs4],
    [16, N.D4], [18, N.Fs4], [19, N.E4], [20, N.D4], [22, N.Cs4], [23, N.A3],
    [24, N.B3], [26, N.Fs3], [28, N.B3], [30, N.Cs4], [31, N.D4],
    // Bars 5-8: mischievous call-and-response with whistle
    [32, N.G3], [34, N.B3], [36, N.D4], [38, N.B3],
    [40, N.A3], [42, N.Fs3], [44, N.D3],
    [48, N.E3], [49, N.G3], [50, N.B3], [52, N.A3], [53, N.G3], [54, N.E3],
    [56, N.B3], [58, N.A3], [60, N.Fs3], [61, N.G3], [62, N.A3],
  ]);

  // Bouncy pizzicato strings counter-plucks
  const pizz = fillAt<number>(makeEmpty(S), [
    [0, N.Fs4], [3, N.D4], [4, N.B4], [7, N.A4],
    [8, N.G4], [11, N.E4], [12, N.Fs4], [15, N.E4],
    [16, N.A4], [19, N.Fs4], [20, N.E4], [23, N.Cs4],
    [24, N.D4], [27, N.B4], [28, N.A4], [31, N.Fs4],
    [32, N.B4], [35, N.G4], [36, N.D5], [39, N.B4],
    [40, N.A4], [43, N.Fs4], [44, N.D5], [47, N.A4],
    [48, N.G4], [51, N.E4], [52, N.A4], [55, N.G4],
    [56, N.Fs4], [59, N.D4], [60, N.B4], [63, N.A4],
  ]);

  // Light acoustic guitar rhythm picks
  const guitarArp = fillAt<number>(makeEmpty(S), [
    [0, N.B3], [4, N.Fs4], [8, N.E3], [12, N.Fs3],
    [16, N.D3], [20, N.A3], [24, N.B3], [28, N.Fs3],
    [32, N.G3], [35, N.D4], [36, N.G3], [39, N.B3],
    [40, N.D3], [43, N.A3], [44, N.D3], [47, N.Fs3],
    [48, N.E3], [51, N.B3], [52, N.A3], [55, N.E4],
    [56, N.B3], [59, N.Fs4], [60, N.D4], [63, N.A3],
  ]);

  // Subtle Celtic tin whistle flourishes in the second half (bars 5–8) + bar 4 cheeky trill
  const whistle = fillAt<number>(makeEmpty(S), [
    [12, N.A5], [14, N.Fs5],
    [28, N.Fs5], [29, N.G5], [30, N.A5],
    [32, N.B5], [34, N.A5], [36, N.G5], [38, N.D5],
    [40, N.Fs5], [42, N.E5], [44, N.D5], [46, N.Fs5],
    [48, N.G5], [50, N.B5], [52, N.A5], [54, N.G5],
    [56, N.Fs5], [58, N.D5],
  ]);

  const accordion = fillAt<number[]>(makeEmpty(S), [
    [0, [N.B3, N.D4]],
    [16, [N.D4, N.Fs4]],
    [32, [N.G4, N.B4]],
    [48, [N.E4, N.G4]],
  ]);

  const brush = fillAt<number>(makeEmpty(S), [
    [2, 0.55], [5, 0.25], [6, 0.6], [10, 0.55], [14, 0.6],
    [18, 0.55], [21, 0.25], [22, 0.6], [26, 0.55], [30, 0.65],
    [34, 0.55], [37, 0.28], [38, 0.6], [42, 0.55], [46, 0.6],
    [50, 0.55], [53, 0.28], [54, 0.6], [58, 0.55], [62, 0.65],
  ]);

  const woodblock = fillAt<number>(makeEmpty(S), [
    [3, 2], [7, 1], [11, 2], [15, 1],
    [19, 2], [23, 1], [27, 2], [29, 1], [31, 2],
    [35, 2], [39, 1], [43, 2], [47, 1],
    [51, 2], [55, 1], [59, 2], [61, 1], [63, 2],
  ]);

  return { steps: S, bass, pianoChords, guitarArp, pizz, bassoon, whistle, accordion, brush, woodblock };
}

/**
 * TRACK 3: LEVEL 2 (Highland Village Fair) — "Highland Village Fairground Capers"
 * Joyful G Major / D Mixolydian village ceilidh romp at 112 BPM!
 * Brighter tin whistle & accordion lead, festive guitar strums, bouncy pizzicato,
 * cheeky bassoon answers, walking upright bass, brushed snare, and playful woodblocks.
 */
function buildLevel2Track(): TrackPattern {
  const S = 64;
  const bass = fillAt<number>(makeEmpty(S), [
    // Bar 1: G
    [0, N.G2], [2, N.B2], [4, N.D3], [6, N.B2],
    // Bar 2: C -> D
    [8, N.C3], [10, N.G2], [12, N.D2], [14, N.Fs2],
    // Bar 3: G -> Em
    [16, N.G2], [18, N.D3], [20, N.E2], [22, N.G2],
    // Bar 4: Am7 -> D7
    [24, N.A2], [26, N.E2], [28, N.D2], [30, N.Fs2],
    // Bar 5: C
    [32, N.C3], [34, N.G2], [36, N.E2], [38, N.G2],
    // Bar 6: G/B
    [40, N.B2], [42, N.D3], [44, N.G2], [46, N.B2],
    // Bar 7: Am -> D7
    [48, N.A2], [50, N.C3], [52, N.D2], [54, N.Fs2],
    // Bar 8: G festive turnaround
    [56, N.G2], [58, N.B2], [60, N.D3], [62, N.Fs2],
  ]);

  const pianoChords = fillAt<number[]>(makeEmpty(S), [
    [0, [N.D4, N.G4, N.B4]], [2, [N.D4, N.G4, N.B4]], [6, [N.D4, N.G4, N.B4]],
    [8, [N.E4, N.G4, N.C5]], [12, [N.D4, N.Fs4, N.A4]], [14, [N.D4, N.Fs4, N.A4]],
    [16, [N.D4, N.G4, N.B4]], [20, [N.E4, N.G4, N.B4]], [22, [N.E4, N.G4, N.B4]],
    [24, [N.E4, N.A4, N.C5]], [28, [N.D4, N.Fs4, N.C5]], [30, [N.D4, N.Fs4, N.A4]],
    [32, [N.E4, N.G4, N.C5]], [36, [N.E4, N.G4, N.C5]],
    [40, [N.D4, N.G4, N.B4]], [44, [N.D4, N.G4, N.B4]],
    [48, [N.E4, N.A4, N.C5]], [52, [N.D4, N.Fs4, N.A4]], [54, [N.D4, N.Fs4, N.C5]],
    [56, [N.D4, N.G4, N.B4]], [60, [N.D4, N.G4, N.B4]], [62, [N.D4, N.Fs4, N.A4]],
  ]);

  const guitarArp = fillAt<number>(makeEmpty(S), [
    [0, N.G3], [1, N.D4], [2, N.B4], [4, N.G3], [5, N.D4], [6, N.B4],
    [8, N.C4], [9, N.G4], [10, N.E4], [12, N.D3], [13, N.A3], [14, N.Fs4],
    [16, N.G3], [17, N.D4], [18, N.B4], [20, N.E3], [21, N.B3], [22, N.G4],
    [24, N.A3], [25, N.E4], [26, N.C4], [28, N.D3], [29, N.A3], [30, N.Fs4],
    [32, N.C4], [33, N.G4], [34, N.E4], [36, N.C4], [37, N.G4], [38, N.E4],
    [40, N.B3], [41, N.G4], [42, N.D4], [44, N.G3], [45, N.D4], [46, N.B4],
    [48, N.A3], [49, N.E4], [50, N.C4], [52, N.D3], [53, N.A3], [54, N.Fs4],
    [56, N.G3], [57, N.D4], [58, N.B4], [60, N.D4], [62, N.A3],
  ]);

  // Joyful Celtic tin whistle fairground dance tune!
  const whistle = fillAt<number>(makeEmpty(S), [
    [0, N.G5], [1, N.A5], [2, N.B5], [4, N.D6], [6, N.B5], [7, N.A5],
    [8, N.G5], [10, N.E5], [12, N.Fs5], [14, N.D5],
    [16, N.G5], [17, N.A5], [18, N.B5], [20, N.G5], [22, N.E5],
    [24, N.A5], [26, N.G5], [28, N.Fs5],
    // Second phrase
    [32, N.E5], [33, N.G5], [34, N.C5 + 12], [36, N.B5], [38, N.A5],
    [40, N.G5], [42, N.D5], [44, N.B5], [46, N.G5],
    [48, N.A5], [49, N.G5], [50, N.E5], [52, N.Fs5], [53, N.G5], [54, N.A5],
    [56, N.G5], [58, N.B5], [60, N.G5],
  ]);

  // Cheeky bassoon answering the whistle on off-bars!
  const bassoon = fillAt<number>(makeEmpty(S), [
    [4, N.G3], [6, N.D3],
    [12, N.D4], [13, N.Cs4], [14, N.D4], [15, N.A3],
    [20, N.E4], [21, N.D4], [22, N.B3],
    [28, N.D4], [29, N.C4], [30, N.B3], [31, N.A3],
    [36, N.C4], [38, N.G3],
    [44, N.B3], [45, N.A3], [46, N.G3],
    [52, N.D4], [54, N.A3], [55, N.Fs3],
    [58, N.G3], [59, N.A3], [60, N.B3], [62, N.D4],
  ]);

  const pizz = fillAt<number>(makeEmpty(S), [
    [2, N.B4], [6, N.D5], [10, N.C5], [14, N.A4],
    [18, N.B4], [22, N.G4], [26, N.C5], [30, N.A4],
    [34, N.E5], [38, N.C5], [42, N.D5], [46, N.B4],
    [50, N.C5], [54, N.A4], [58, N.B4], [62, N.D5],
  ]);

  const accordion = fillAt<number[]>(makeEmpty(S), [
    [0, [N.G4, N.B4]], [8, [N.G4, N.C5]], [12, [N.Fs4, N.A4]],
    [16, [N.G4, N.B4]], [24, [N.A4, N.C5]], [28, [N.Fs4, N.A4]],
    [32, [N.G4, N.C5]], [40, [N.G4, N.B4]], [48, [N.A4, N.C5]], [56, [N.G4, N.B4]],
  ]);

  const brush = fillAt<number>(makeEmpty(S), [
    [2, 0.58], [3, 0.25], [6, 0.62], [10, 0.58], [14, 0.62],
    [18, 0.58], [19, 0.25], [22, 0.62], [26, 0.58], [30, 0.68],
    [34, 0.58], [35, 0.25], [38, 0.62], [42, 0.58], [46, 0.62],
    [50, 0.58], [51, 0.25], [54, 0.62], [58, 0.58], [62, 0.68],
  ]);

  const woodblock = fillAt<number>(makeEmpty(S), [
    [0, 1], [3, 2], [7, 1], [11, 2], [15, 2],
    [16, 1], [19, 2], [23, 1], [27, 2], [31, 1],
    [32, 1], [35, 2], [39, 1], [43, 2], [47, 2],
    [48, 1], [51, 2], [55, 1], [59, 2], [61, 2], [63, 1],
  ]);

  return { steps: S, bass, pianoChords, guitarArp, pizz, bassoon, whistle, accordion, brush, woodblock };
}

/**
 * TRACK 4: LEVEL 3 (Loch Woolness Pier & Highland Games) — "Loch Woolness Sea-Jig"
 * Breezy E Dorian / G Major coastal Scottish shanty bounce with rolling bass & sea-whistle!
 */
function buildLevel3Track(): TrackPattern {
  const S = 64;
  const bass = fillAt<number>(makeEmpty(S), [
    [0, N.E2], [2, N.B2], [4, N.E2], [6, N.G2],
    [8, N.D2], [10, N.A2], [12, N.D2], [14, N.Fs2],
    [16, N.E2], [18, N.G2], [20, N.B2], [22, N.G2],
    [24, N.A2], [26, N.E2], [28, N.B2], [30, N.Fs2],
    [32, N.G2], [34, N.D3], [36, N.G2], [38, N.B2],
    [40, N.D2], [42, N.A2], [44, N.Fs2], [46, N.A2],
    [48, N.C3], [50, N.G2], [52, N.D2], [54, N.A2],
    [56, N.E2], [58, N.B2], [60, N.G2], [62, N.D2],
  ]);

  const pianoChords = fillAt<number[]>(makeEmpty(S), [
    [2, [N.E4, N.G4, N.B4]], [6, [N.E4, N.G4, N.B4]],
    [10, [N.D4, N.Fs4, N.A4]], [14, [N.D4, N.Fs4, N.A4]],
    [18, [N.E4, N.G4, N.B4]], [22, [N.E4, N.G4, N.B4]],
    [26, [N.E4, N.A4, N.Cs4]], [30, [N.D4, N.Fs4, N.B4]],
    [34, [N.D4, N.G4, N.B4]], [38, [N.D4, N.G4, N.B4]],
    [42, [N.D4, N.Fs4, N.A4]], [46, [N.D4, N.Fs4, N.A4]],
    [50, [N.E4, N.G4, N.C5]], [54, [N.D4, N.Fs4, N.A4]],
    [58, [N.E4, N.G4, N.B4]], [62, [N.D4, N.G4, N.B4]],
  ]);

  const guitarArp = fillAt<number>(makeEmpty(S), [
    [0, N.E3], [3, N.B3], [4, N.G4], [7, N.B3],
    [8, N.D3], [11, N.A3], [12, N.Fs4], [15, N.A3],
    [16, N.E3], [19, N.B3], [20, N.G4], [23, N.E4],
    [24, N.A3], [27, N.E4], [28, N.B3], [31, N.Fs4],
    [32, N.G3], [35, N.D4], [36, N.B4], [39, N.G4],
    [40, N.D3], [43, N.A3], [44, N.Fs4], [47, N.D4],
    [48, N.C4], [51, N.G4], [52, N.D4], [55, N.A3],
    [56, N.E3], [59, N.B3], [60, N.G4], [63, N.D4],
  ]);

  const whistle = fillAt<number>(makeEmpty(S), [
    [0, N.E5], [1, N.G5], [2, N.B5], [4, N.A5], [6, N.G5],
    [8, N.Fs5], [10, N.D5], [12, N.A5], [14, N.Fs5],
    [16, N.E5], [18, N.G5], [20, N.B5], [22, N.D6],
    [24, N.Cs5 + 12], [26, N.A5], [28, N.B5],
    [32, N.G5], [34, N.B5], [36, N.D6], [38, N.B5],
    [40, N.A5], [42, N.Fs5], [44, N.D5], [46, N.Fs5],
    [48, N.G5], [50, N.E5], [52, N.Fs5], [54, N.D5],
    [56, N.E5], [58, N.G5], [60, N.E5],
  ]);

  const bassoon = fillAt<number>(makeEmpty(S), [
    [4, N.E3], [6, N.G3], [7, N.B3],
    [12, N.A3], [14, N.Fs3],
    [20, N.B3], [22, N.A3], [23, N.G3],
    [28, N.Fs3], [30, N.A3], [31, N.B3],
    [36, N.G3], [38, N.D4],
    [44, N.Fs3], [46, N.E3], [47, N.D3],
    [52, N.D4], [54, N.B3], [55, N.A3],
    [58, N.G3], [60, N.Fs3], [62, N.E3],
  ]);

  const pizz = fillAt<number>(makeEmpty(S), [
    [2, N.G4], [6, N.B4], [10, N.Fs4], [14, N.A4],
    [18, N.B4], [22, N.G4], [26, N.A4], [30, N.Fs4],
    [34, N.B4], [38, N.D5], [42, N.A4], [46, N.Fs4],
    [50, N.G4], [54, N.A4], [58, N.B4], [62, N.G4],
  ]);

  const accordion = fillAt<number[]>(makeEmpty(S), [
    [0, [N.E4, N.B4]], [8, [N.D4, N.A4]], [16, [N.E4, N.G4]], [24, [N.E4, N.A4]],
    [32, [N.G4, N.B4]], [40, [N.Fs4, N.A4]], [48, [N.G4, N.C5]], [56, [N.E4, N.B4]],
  ]);

  const brush = fillAt<number>(makeEmpty(S), [
    [2, 0.55], [6, 0.6], [10, 0.55], [14, 0.6],
    [18, 0.55], [22, 0.62], [26, 0.55], [30, 0.64],
    [34, 0.55], [38, 0.6], [42, 0.55], [46, 0.6],
    [50, 0.55], [54, 0.62], [58, 0.55], [62, 0.65],
  ]);

  const woodblock = fillAt<number>(makeEmpty(S), [
    [0, 1], [3, 2], [6, 1], [11, 2], [14, 1],
    [16, 1], [19, 2], [22, 1], [27, 2], [31, 2],
    [32, 1], [35, 2], [38, 1], [43, 2], [46, 1],
    [48, 1], [51, 2], [54, 1], [59, 2], [62, 2],
  ]);

  return { steps: S, bass, pianoChords, guitarArp, pizz, bassoon, whistle, accordion, brush, woodblock };
}

/**
 * TRACK 5: LEVEL 4 (Castle McFluff & Royal Tea Party) — "Minuet for a Cheeky Coo"
 * Playful aristocratic D Major courtly pizzicato strings + cheeky tiptoe bassoon!
 */
function buildLevel4Track(): TrackPattern {
  const S = 64;
  const bass = fillAt<number>(makeEmpty(S), [
    [0, N.D2], [4, N.A2], [6, N.Fs2],
    [8, N.G2], [12, N.D3], [14, N.B2],
    [16, N.A2], [20, N.E2], [22, N.Cs3],
    [24, N.D2], [28, N.Fs2], [30, N.A2],
    [32, N.B2], [36, N.Fs2], [38, N.D3],
    [40, N.G2], [44, N.B2], [46, N.G2],
    [48, N.E2], [50, N.G2], [52, N.A2], [54, N.Cs3],
    [56, N.D2], [58, N.Fs2], [60, N.A2], [62, N.D2],
  ]);

  const pianoChords = fillAt<number[]>(makeEmpty(S), [
    [0, [N.D4, N.Fs4, N.A4]], [2, [N.D4, N.Fs4, N.A4]], [6, [N.D4, N.Fs4, N.A4]],
    [8, [N.D4, N.G4, N.B4]], [10, [N.D4, N.G4, N.B4]], [14, [N.D4, N.G4, N.B4]],
    [16, [N.Cs4, N.E4, N.A4]], [20, [N.E4, N.G4, N.A4]], [22, [N.Cs4, N.E4, N.A4]],
    [24, [N.D4, N.Fs4, N.A4]], [28, [N.D4, N.Fs4, N.A4]],
    [32, [N.D4, N.Fs4, N.B4]], [36, [N.D4, N.Fs4, N.B4]],
    [40, [N.D4, N.G4, N.B4]], [44, [N.D4, N.G4, N.B4]],
    [48, [N.E4, N.G4, N.B4]], [52, [N.Cs4, N.E4, N.A4]], [54, [N.E4, N.G4, N.A4]],
    [56, [N.D4, N.Fs4, N.A4]], [60, [N.D4, N.Fs4, N.A4]],
  ]);

  const pizz = fillAt<number>(makeEmpty(S), [
    [0, N.Fs5], [2, N.D5], [3, N.E5], [4, N.Fs5], [6, N.A5],
    [8, N.B5], [10, N.G5], [12, N.D5], [14, N.G5],
    [16, N.E5], [18, N.Cs5], [20, N.A4], [22, N.E5],
    [24, N.Fs5], [26, N.E5], [28, N.D5],
    [32, N.B4], [34, N.D5], [36, N.Fs5], [38, N.D5],
    [40, N.G5], [42, N.Fs5], [44, N.E5], [46, N.D5],
    [48, N.E5], [50, N.G5], [52, N.Fs5], [54, N.E5],
    [56, N.D5], [58, N.Fs5], [60, N.D5],
  ]);

  const bassoon = fillAt<number>(makeEmpty(S), [
    [1, N.D4], [4, N.A3], [5, N.B3], [6, N.Cs4],
    [10, N.G3], [12, N.B3], [14, N.D4],
    [18, N.A3], [20, N.G3], [22, N.E3],
    [26, N.D3], [28, N.Fs3], [30, N.A3],
    [34, N.B3], [36, N.A3], [38, N.Fs3],
    [42, N.G3], [44, N.B3], [46, N.D4],
    [50, N.E4], [52, N.Cs4], [54, N.A3],
    [58, N.A3], [60, N.Fs3], [62, N.D3],
  ]);

  const guitarArp = fillAt<number>(makeEmpty(S), [
    [0, N.D3], [2, N.A3], [4, N.Fs4], [6, N.A3],
    [8, N.G3], [10, N.D4], [12, N.B4], [14, N.D4],
    [16, N.A3], [18, N.E4], [20, N.Cs4], [22, N.E4],
    [24, N.D3], [26, N.A3], [28, N.Fs4], [30, N.D4],
    [32, N.B3], [34, N.Fs4], [36, N.D4], [38, N.Fs4],
    [40, N.G3], [42, N.D4], [44, N.B4], [46, N.G4],
    [48, N.E3], [50, N.B3], [52, N.A3], [54, N.E4],
    [56, N.D3], [58, N.A3], [60, N.Fs4], [62, N.A3],
  ]);

  const whistle = fillAt<number>(makeEmpty(S), [
    [12, N.B5], [14, N.A5], [16, N.G5],
    [28, N.A5], [30, N.Fs5],
    [44, N.B5], [46, N.A5], [48, N.G5], [52, N.E5],
    [56, N.Fs5], [58, N.A5], [60, N.D6],
  ]);

  const accordion = fillAt<number[]>(makeEmpty(S), [
    [0, [N.D4, N.Fs4]], [16, [N.Cs4, N.A4]], [32, [N.B3, N.Fs4]], [48, [N.E4, N.G4]], [56, [N.D4, N.A4]],
  ]);

  const brush = fillAt<number>(makeEmpty(S), [
    [2, 0.42], [6, 0.46], [10, 0.42], [14, 0.46],
    [18, 0.42], [22, 0.46], [26, 0.42], [30, 0.5],
    [34, 0.42], [38, 0.46], [42, 0.42], [46, 0.46],
    [50, 0.42], [54, 0.46], [58, 0.42], [62, 0.5],
  ]);

  const woodblock = fillAt<number>(makeEmpty(S), [
    [0, 2], [4, 1], [8, 2], [12, 1], [15, 2],
    [16, 2], [20, 1], [24, 2], [28, 1], [31, 1],
    [32, 2], [36, 1], [40, 2], [44, 1], [47, 2],
    [48, 2], [52, 1], [56, 2], [60, 1], [62, 2],
  ]);

  return { steps: S, bass, pianoChords, guitarArp, pizz, bassoon, whistle, accordion, brush, woodblock };
}

/**
 * TRACK 6: LEVEL 5 (The Grand Tartan Airship) — "Highland Clouds & Brass"
 * Soaring G Major / D Major sky-adventure folk anthem with sparkling tin whistle & buoyant accordion!
 */
function buildLevel5Track(): TrackPattern {
  const S = 64;
  const bass = fillAt<number>(makeEmpty(S), [
    [0, N.G2], [2, N.D3], [4, N.B2], [6, N.D3],
    [8, N.E2], [10, N.B2], [12, N.G2], [14, N.B2],
    [16, N.C3], [18, N.G2], [20, N.A2], [22, N.E2],
    [24, N.D2], [26, N.A2], [28, N.Fs2], [30, N.A2],
    [32, N.G2], [34, N.B2], [36, N.D3], [38, N.B2],
    [40, N.C3], [42, N.G2], [44, N.E2], [46, N.G2],
    [48, N.A2], [50, N.E2], [52, N.D2], [54, N.Fs2],
    [56, N.G2], [58, N.D3], [60, N.G2], [62, N.D2],
  ]);

  const pianoChords = fillAt<number[]>(makeEmpty(S), [
    [0, [N.D4, N.G4, N.B4]], [4, [N.D4, N.G4, N.B4]],
    [8, [N.E4, N.G4, N.B4]], [12, [N.E4, N.G4, N.B4]],
    [16, [N.E4, N.G4, N.C5]], [20, [N.E4, N.A4, N.C5]],
    [24, [N.D4, N.Fs4, N.A4]], [28, [N.D4, N.Fs4, N.C5]],
    [32, [N.D4, N.G4, N.B4]], [36, [N.D4, N.G4, N.B4]],
    [40, [N.E4, N.G4, N.C5]], [44, [N.E4, N.G4, N.C5]],
    [48, [N.E4, N.A4, N.C5]], [52, [N.D4, N.Fs4, N.A4]],
    [56, [N.D4, N.G4, N.B4]], [60, [N.D4, N.G4, N.B4]],
  ]);

  const whistle = fillAt<number>(makeEmpty(S), [
    [0, N.D5], [2, N.G5], [4, N.B5], [6, N.D6],
    [8, N.B5], [10, N.A5], [12, N.G5], [14, N.E5],
    [16, N.G5], [18, N.A5], [20, N.B5], [22, N.A5],
    [24, N.A5], [26, N.Fs5], [28, N.D5],
    [32, N.G5], [34, N.B5], [36, N.D6], [38, N.B5],
    [40, N.C5 + 12], [42, N.B5], [44, N.A5], [46, N.G5],
    [48, N.A5], [50, N.B5], [52, N.A5], [54, N.Fs5],
    [56, N.G5], [58, N.B5], [60, N.D6],
  ]);

  const bassoon = fillAt<number>(makeEmpty(S), [
    [2, N.G3], [4, N.B3], [6, N.D4],
    [10, N.E4], [12, N.B3], [14, N.G3],
    [18, N.C4], [20, N.A3], [22, N.E3],
    [26, N.D4], [28, N.Cs4], [30, N.A3],
    [34, N.B3], [36, N.D4], [38, N.G3],
    [42, N.C4], [44, N.G3], [46, N.E3],
    [50, N.A3], [52, N.D4], [54, N.A3],
    [58, N.G3], [60, N.B3], [62, N.D4],
  ]);

  const guitarArp = fillAt<number>(makeEmpty(S), [
    [0, N.G3], [1, N.D4], [2, N.B4], [4, N.G3], [5, N.D4], [6, N.B4],
    [8, N.E3], [9, N.B3], [10, N.G4], [12, N.E3], [13, N.B3], [14, N.G4],
    [16, N.C4], [17, N.G4], [18, N.E4], [20, N.A3], [21, N.E4], [22, N.C4],
    [24, N.D3], [25, N.A3], [26, N.Fs4], [28, N.D3], [29, N.A3], [30, N.Fs4],
    [32, N.G3], [33, N.D4], [34, N.B4], [36, N.G3], [37, N.D4], [38, N.B4],
    [40, N.C4], [41, N.G4], [42, N.E4], [44, N.C4], [45, N.G4], [46, N.E4],
    [48, N.A3], [49, N.E4], [50, N.C4], [52, N.D3], [53, N.A3], [54, N.Fs4],
    [56, N.G3], [57, N.D4], [58, N.B4], [60, N.D4], [62, N.B4],
  ]);

  const pizz = fillAt<number>(makeEmpty(S), [
    [2, N.B4], [6, N.D5], [10, N.G4], [14, N.B4],
    [18, N.C5], [22, N.E5], [26, N.D5], [30, N.A4],
    [34, N.D5], [38, N.B4], [42, N.E5], [46, N.C5],
    [50, N.C5], [54, N.A4], [58, N.B4], [62, N.D5],
  ]);

  const accordion = fillAt<number[]>(makeEmpty(S), [
    [0, [N.G4, N.B4]], [8, [N.E4, N.B4]], [16, [N.G4, N.C5]], [24, [N.Fs4, N.A4]],
    [32, [N.G4, N.D5]], [40, [N.G4, N.C5]], [48, [N.A4, N.C5]], [56, [N.G4, N.B4]],
  ]);

  const brush = fillAt<number>(makeEmpty(S), [
    [2, 0.6], [6, 0.65], [10, 0.6], [14, 0.65],
    [18, 0.6], [22, 0.65], [26, 0.6], [30, 0.7],
    [34, 0.6], [38, 0.65], [42, 0.6], [46, 0.65],
    [50, 0.6], [54, 0.65], [58, 0.6], [62, 0.7],
  ]);

  const woodblock = fillAt<number>(makeEmpty(S), [
    [0, 1], [3, 2], [7, 2], [11, 1], [15, 2],
    [16, 1], [19, 2], [23, 2], [27, 1], [31, 2],
    [32, 1], [35, 2], [39, 2], [43, 1], [47, 2],
    [48, 1], [51, 2], [55, 2], [59, 1], [61, 2], [63, 2],
  ]);

  return { steps: S, bass, pianoChords, guitarArp, pizz, bassoon, whistle, accordion, brush, woodblock };
}

/**
 * TRACK 7: LEVEL 6 (Sky Highlands — Over the Moon!) — "Over the Moon Reels"
 * Jubilant, soaring D Major / A Mixolydian aerial Scottish reel with sparkling tin whistle arpeggios,
 * bright acoustic guitar, sweeping accordion swells, and playful woodblock rhythm!
 */
function buildLevel6Track(): TrackPattern {
  const S = 64;
  const bass = fillAt<number>(makeEmpty(S), [
    [0, N.D2], [2, N.A2], [4, N.Fs2], [6, N.A2],
    [8, N.G2], [10, N.D3], [12, N.B2], [14, N.D3],
    [16, N.A2], [18, N.E2], [20, N.Cs3], [22, N.E2],
    [24, N.D2], [26, N.Fs2], [28, N.A2], [30, N.Fs2],
    [32, N.B2], [34, N.Fs2], [36, N.D3], [38, N.Fs2],
    [40, N.G2], [42, N.B2], [44, N.D3], [46, N.B2],
    [48, N.E2], [50, N.G2], [52, N.A2], [54, N.Cs3],
    [56, N.D2], [58, N.A2], [60, N.D3], [62, N.A2],
  ]);

  const pianoChords = fillAt<number[]>(makeEmpty(S), [
    [0, [N.D4, N.Fs4, N.A4]], [4, [N.D4, N.Fs4, N.A4]],
    [8, [N.D4, N.G4, N.B4]], [12, [N.D4, N.G4, N.B4]],
    [16, [N.Cs4, N.E4, N.A4]], [20, [N.E4, N.G4, N.A4]],
    [24, [N.D4, N.Fs4, N.A4]], [28, [N.D4, N.Fs4, N.A4]],
    [32, [N.D4, N.Fs4, N.B4]], [36, [N.D4, N.Fs4, N.B4]],
    [40, [N.D4, N.G4, N.B4]], [44, [N.D4, N.G4, N.B4]],
    [48, [N.E4, N.G4, N.B4]], [52, [N.Cs4, N.E4, N.A4]],
    [56, [N.D4, N.Fs4, N.A4]], [60, [N.D4, N.Fs4, N.A4]],
  ]);

  const whistle = fillAt<number>(makeEmpty(S), [
    [0, N.D5], [1, N.Fs5], [2, N.A5], [4, N.D6], [6, N.B5], [7, N.A5],
    [8, N.G5], [10, N.B5], [12, N.D6], [14, N.B5],
    [16, N.A5], [17, N.B5], [18, N.Cs5 + 12], [20, N.A5], [22, N.G5],
    [24, N.Fs5], [26, N.A5], [28, N.D6],
    [32, N.B5], [33, N.A5], [34, N.Fs5], [36, N.D5], [38, N.Fs5],
    [40, N.G5], [41, N.A5], [42, N.B5], [44, N.D6], [46, N.B5],
    [48, N.G5], [50, N.E5], [52, N.A5], [53, N.B5], [54, N.Cs5 + 12],
    [56, N.D6], [58, N.A5], [60, N.D6],
  ]);

  const guitarArp = fillAt<number>(makeEmpty(S), [
    [0, N.D3], [1, N.A3], [2, N.Fs4], [4, N.D3], [5, N.A3], [6, N.Fs4],
    [8, N.G3], [9, N.D4], [10, N.B4], [12, N.G3], [13, N.D4], [14, N.B4],
    [16, N.A3], [17, N.E4], [18, N.Cs4], [20, N.A3], [21, N.E4], [22, N.G4],
    [24, N.D3], [25, N.A3], [26, N.Fs4], [28, N.D3], [29, N.A3], [30, N.Fs4],
    [32, N.B3], [33, N.Fs4], [34, N.D4], [36, N.B3], [37, N.Fs4], [38, N.D4],
    [40, N.G3], [41, N.D4], [42, N.B4], [44, N.G3], [45, N.D4], [46, N.B4],
    [48, N.E3], [49, N.B3], [50, N.G4], [52, N.A3], [53, N.E4], [54, N.Cs4],
    [56, N.D3], [57, N.A3], [58, N.Fs4], [60, N.D4], [62, N.A3],
  ]);

  const pizz = fillAt<number>(makeEmpty(S), [
    [2, N.Fs5], [6, N.A5], [10, N.G5], [14, N.B5],
    [18, N.E5], [22, N.A5], [26, N.Fs5], [30, N.D5],
    [34, N.D5], [38, N.Fs5], [42, N.G5], [46, N.B5],
    [50, N.G5], [54, N.A5], [58, N.Fs5], [62, N.A5],
  ]);

  const bassoon = fillAt<number>(makeEmpty(S), [
    [4, N.D4], [6, N.A3],
    [12, N.B3], [14, N.G3],
    [20, N.Cs4], [22, N.A3],
    [28, N.Fs3], [30, N.A3], [31, N.B3],
    [36, N.D4], [38, N.B3],
    [44, N.G3], [46, N.D4],
    [52, N.E4], [54, N.Cs4],
    [58, N.D4], [60, N.A3], [62, N.Fs3],
  ]);

  const accordion = fillAt<number[]>(makeEmpty(S), [
    [0, [N.D4, N.A4]], [8, [N.G4, N.B4]], [16, [N.E4, N.A4]], [24, [N.D4, N.Fs4]],
    [32, [N.D4, N.B4]], [40, [N.G4, N.D5]], [48, [N.E4, N.G4]], [56, [N.D4, N.A4]],
  ]);

  const brush = fillAt<number>(makeEmpty(S), [
    [2, 0.62], [6, 0.68], [10, 0.62], [14, 0.68],
    [18, 0.62], [22, 0.68], [26, 0.62], [30, 0.72],
    [34, 0.62], [38, 0.68], [42, 0.62], [46, 0.68],
    [50, 0.62], [54, 0.68], [58, 0.62], [62, 0.72],
  ]);

  const woodblock = fillAt<number>(makeEmpty(S), [
    [0, 1], [3, 2], [6, 2], [11, 1], [15, 2],
    [16, 1], [19, 2], [22, 2], [27, 1], [31, 2],
    [32, 1], [35, 2], [38, 2], [43, 1], [47, 2],
    [48, 1], [51, 2], [54, 2], [59, 1], [61, 2], [63, 2],
  ]);

  return { steps: S, bass, pianoChords, guitarArp, pizz, bassoon, whistle, accordion, brush, woodblock };
}

const TRACKS: Record<MusicTrackId, TrackPattern> = {
  menu: buildMenuTrack(),
  level1: buildLevel1Track(),
  level2: buildLevel2Track(),
  level3: buildLevel3Track(),
  level4: buildLevel4Track(),
  level5: buildLevel5Track(),
  level6: buildLevel6Track(),
};

export class FolkMusicEngine {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private busGain: GainNode | null = null;
  private warmthFilter: BiquadFilterNode | null = null;

  private currentTrack: MusicTrackId = 'menu';
  private playing = false;
  private muted = false;
  private musicEnabled = true;

  private stepIndex = 0;
  private nextStepTime = 0;
  private timerId: number | null = null;

  public attachContext(ctx: AudioContext, noiseBuffer: AudioBuffer | null): void {
    if (this.ctx === ctx && this.busGain) return;
    this.ctx = ctx;
    this.noiseBuffer = noiseBuffer;

    // Intimate, dry, close-mic'd acoustic bus with cozy warmth roll-off
    this.warmthFilter = ctx.createBiquadFilter();
    this.warmthFilter.type = 'lowpass';
    this.warmthFilter.frequency.setValueAtTime(5400, ctx.currentTime);
    this.warmthFilter.Q.setValueAtTime(0.55, ctx.currentTime);

    this.busGain = ctx.createGain();
    this.busGain.gain.setValueAtTime(this.effectiveVolume(), ctx.currentTime);

    this.warmthFilter.connect(this.busGain);
    this.busGain.connect(ctx.destination);
  }

  private effectiveVolume(): number {
    if (this.muted || !this.musicEnabled) return 0.0001;
    return this.currentTrack === 'menu' ? 0.29 : 0.25;
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    this.rampVolume(0.12);
  }

  public isMusicEnabled(): boolean {
    return this.musicEnabled;
  }

  public toggleMusic(): boolean {
    this.musicEnabled = !this.musicEnabled;
    this.rampVolume(0.18);
    if (this.musicEnabled && !this.playing && this.ctx) {
      this.start(this.currentTrack);
    }
    return this.musicEnabled;
  }

  /** Gently ducks music briefly during big comedic stingers (Moo / Caught) */
  public duck(durationSec = 0.55): void {
    if (!this.ctx || !this.busGain || this.muted || !this.musicEnabled) return;
    const now = this.ctx.currentTime;
    const target = this.effectiveVolume();
    this.busGain.gain.cancelScheduledValues(now);
    this.busGain.gain.setValueAtTime(Math.max(0.0001, this.busGain.gain.value), now);
    this.busGain.gain.linearRampToValueAtTime(target * 0.62, now + 0.06);
    this.busGain.gain.linearRampToValueAtTime(target, now + durationSec);
  }

  private rampVolume(sec: number): void {
    if (!this.ctx || !this.busGain) return;
    const now = this.ctx.currentTime;
    this.busGain.gain.cancelScheduledValues(now);
    this.busGain.gain.setValueAtTime(Math.max(0.0001, this.busGain.gain.value), now);
    this.busGain.gain.linearRampToValueAtTime(this.effectiveVolume(), now + sec);
  }

  public start(track: MusicTrackId): void {
    const switching = this.currentTrack !== track;
    this.currentTrack = track;

    if (!this.ctx || !this.busGain) return;
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }

    if (switching && this.playing) {
      // Smooth musical fade-dip when transitioning between Menu / Level 1 / Level 2
      const now = this.ctx.currentTime;
      this.busGain.gain.cancelScheduledValues(now);
      this.busGain.gain.setValueAtTime(Math.max(0.0001, this.busGain.gain.value), now);
      this.busGain.gain.linearRampToValueAtTime(0.02, now + 0.14);
      this.busGain.gain.linearRampToValueAtTime(this.effectiveVolume(), now + 0.42);
      this.stepIndex = 0;
      this.nextStepTime = now + 0.12;
      return;
    }

    if (this.playing) return;
    this.playing = true;
    this.stepIndex = 0;
    this.nextStepTime = this.ctx.currentTime + 0.06;
    this.rampVolume(0.35);

    if (this.timerId === null && typeof window !== 'undefined') {
      this.timerId = window.setInterval(() => this.schedulerTick(), LOOKAHEAD_MS);
    }
  }

  public stop(): void {
    this.playing = false;
    if (this.timerId !== null && typeof window !== 'undefined') {
      window.clearInterval(this.timerId);
      this.timerId = null;
    }
  }

  private schedulerTick(): void {
    if (!this.playing || !this.ctx || this.ctx.state !== 'running') return;
    const pattern = TRACKS[this.currentTrack];

    while (this.nextStepTime < this.ctx.currentTime + SCHEDULE_AHEAD_SEC) {
      const isOffBeat = this.stepIndex % 2 === 1;
      const swingOffset = isOffBeat ? EIGHTH_SEC * SWING_AMOUNT : 0;
      const playTime = this.nextStepTime + swingOffset;

      if (!this.muted && this.musicEnabled) {
        this.scheduleStep(pattern, this.stepIndex, playTime);
      }

      this.nextStepTime += EIGHTH_SEC;
      this.stepIndex = (this.stepIndex + 1) % pattern.steps;
    }
  }

  private scheduleStep(p: TrackPattern, step: number, time: number): void {
    if (!this.ctx || !this.warmthFilter) return;

    const bassMidi = p.bass[step];
    if (bassMidi !== null) this.playUprightBass(bassMidi, time);

    const chord = p.pianoChords[step];
    if (chord !== null) this.playFeltPianoChord(chord, time);

    const gtrMidi = p.guitarArp[step];
    if (gtrMidi !== null) this.playAcousticGuitar(gtrMidi, time);

    const pizzMidi = p.pizz[step];
    if (pizzMidi !== null) this.playPizzicato(pizzMidi, time);

    const bsnMidi = p.bassoon[step];
    if (bsnMidi !== null) this.playStaccatoBassoon(bsnMidi, time);

    const whMidi = p.whistle[step];
    if (whMidi !== null) this.playTinWhistle(whMidi, time);

    const acc = p.accordion[step];
    if (acc !== null) this.playSoftAccordion(acc, time);

    const br = p.brush[step];
    if (br !== null) this.playBrushedSnare(br, time);

    const wb = p.woodblock[step];
    if (wb !== null) this.playWoodblock(wb, time);
  }

  /** 1. Sneaky Walking Upright Bass: woody acoustic pluck with warm body */
  private playUprightBass(midi: number, t: number): void {
    const ctx = this.ctx!;
    const out = this.warmthFilter!;
    const hz = midiToHz(midi);

    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(hz * 1.035, t);
    osc.frequency.exponentialRampToValueAtTime(hz, t + 0.024);

    const sub = ctx.createOscillator();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(hz, t);

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(420, t);
    lp.frequency.exponentialRampToValueAtTime(160, t + 0.34);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.32, t + 0.014);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.44);

    osc.connect(lp);
    sub.connect(lp);
    lp.connect(g);
    g.connect(out);

    osc.start(t);
    sub.start(t);
    osc.stop(t + 0.46);
    sub.stop(t + 0.46);
  }

  /** 2. Warm Muted Felt Piano: muffled close-mic'd hammers & soft cozy decay */
  private playFeltPianoChord(midis: number[], t: number): void {
    const ctx = this.ctx!;
    const out = this.warmthFilter!;
    const dur = this.currentTrack === 'menu' ? 0.95 : 0.48;

    midis.forEach((m, idx) => {
      const onset = t + idx * 0.012; // subtle human roll
      const hz = midiToHz(m);

      const osc1 = ctx.createOscillator();
      osc1.type = 'triangle';
      osc1.frequency.setValueAtTime(hz, onset);

      const osc2 = ctx.createOscillator();
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(hz * 2, onset);
      const o2g = ctx.createGain();
      o2g.gain.setValueAtTime(0.18, onset);

      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(1020, onset);
      lp.frequency.exponentialRampToValueAtTime(380, onset + dur);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, onset);
      g.gain.linearRampToValueAtTime(0.085, onset + 0.018);
      g.gain.exponentialRampToValueAtTime(0.0001, onset + dur);

      osc1.connect(lp);
      osc2.connect(o2g);
      o2g.connect(lp);
      lp.connect(g);
      g.connect(out);

      osc1.start(onset);
      osc2.start(onset);
      osc1.stop(onset + dur + 0.03);
      osc2.stop(onset + dur + 0.03);
    });
  }

  /** 3. Light Acoustic Guitar: intimate nylon/steel fingerpicked plucks */
  private playAcousticGuitar(midi: number, t: number): void {
    const ctx = this.ctx!;
    const out = this.warmthFilter!;
    const hz = midiToHz(midi);

    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(hz, t);

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(2100, t);
    lp.frequency.exponentialRampToValueAtTime(520, t + 0.32);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.068, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.36);

    osc.connect(lp);
    lp.connect(g);
    g.connect(out);

    osc.start(t);
    osc.stop(t + 0.38);
  }

  /** 4. Bouncy Pizzicato Strings: crisp, playful short string plucks */
  private playPizzicato(midi: number, t: number): void {
    const ctx = this.ctx!;
    const out = this.warmthFilter!;
    const hz = midiToHz(midi);

    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(hz * 1.015, t);
    osc.frequency.exponentialRampToValueAtTime(hz, t + 0.015);

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(Math.min(2200, hz * 2.1), t);
    bp.Q.setValueAtTime(1.4, t);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.145, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.145);

    osc.connect(bp);
    bp.connect(g);
    g.connect(out);

    osc.start(t);
    osc.stop(t + 0.16);
  }

  /** 5. Cheeky Staccato Bassoon: woody double-reed comedic motif */
  private playStaccatoBassoon(midi: number, t: number): void {
    const ctx = this.ctx!;
    const out = this.warmthFilter!;
    const hz = midiToHz(midi);
    const dur = 0.165;

    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(hz, t);

    const f1 = ctx.createBiquadFilter();
    f1.type = 'peaking';
    f1.frequency.setValueAtTime(510, t);
    f1.Q.setValueAtTime(3.2, t);
    f1.gain.setValueAtTime(8, t);

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(1320, t);
    lp.Q.setValueAtTime(1.8, t);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.155, t + 0.018);
    g.gain.setValueAtTime(0.135, t + dur * 0.6);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);

    osc.connect(f1);
    f1.connect(lp);
    lp.connect(g);
    g.connect(out);

    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  /** 6. Subtle Celtic Tin Whistle: airy woodwind with quick Scottish grace-note ornament */
  private playTinWhistle(midi: number, t: number): void {
    const ctx = this.ctx!;
    const out = this.warmthFilter!;
    const hz = midiToHz(midi);
    const dur = this.currentTrack === 'menu' ? 0.52 : 0.34;

    const osc = ctx.createOscillator();
    osc.type = 'sine';
    // Quick Celtic grace-note lift on attack
    osc.frequency.setValueAtTime(hz * 0.945, t);
    osc.frequency.exponentialRampToValueAtTime(hz, t + 0.032);

    const over = ctx.createOscillator();
    over.type = 'triangle';
    over.frequency.setValueAtTime(hz * 2, t);
    const overG = ctx.createGain();
    overG.gain.setValueAtTime(0.09, t);

    // Gentle acoustic vibrato
    const vib = ctx.createOscillator();
    const vibG = ctx.createGain();
    vib.frequency.setValueAtTime(5.4, t);
    vibG.gain.setValueAtTime(hz * 0.007, t);
    vib.connect(vibG);
    vibG.connect(osc.frequency);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.088, t + 0.04);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);

    osc.connect(g);
    over.connect(overG);
    overG.connect(g);
    g.connect(out);

    // Tiny breath puff at onset
    if (this.noiseBuffer) {
      const br = ctx.createBufferSource();
      br.buffer = this.noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(hz * 1.6, t);
      bp.Q.setValueAtTime(4.5, t);
      const bg = ctx.createGain();
      bg.gain.setValueAtTime(0.0001, t);
      bg.gain.linearRampToValueAtTime(0.018, t + 0.02);
      bg.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
      br.connect(bp);
      bp.connect(bg);
      bg.connect(out);
      br.start(t, Math.random() * 0.6, 0.11);
    }

    vib.start(t);
    osc.start(t);
    over.start(t);
    vib.stop(t + dur + 0.03);
    osc.stop(t + dur + 0.03);
    over.stop(t + dur + 0.03);
  }

  /** 7. Soft Accordion Flourish: cozy detuned musette reed swell */
  private playSoftAccordion(midis: number[], t: number): void {
    const ctx = this.ctx!;
    const out = this.warmthFilter!;
    const dur = 1.15;

    for (const m of midis) {
      const hz = midiToHz(m);
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(1180, t);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.044, t + 0.14);
      g.gain.setValueAtTime(0.038, t + dur * 0.65);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);

      for (const det of [-4.5, 4.5]) {
        const osc = ctx.createOscillator();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(hz, t);
        osc.detune.setValueAtTime(det, t);
        osc.connect(lp);
        osc.start(t);
        osc.stop(t + dur + 0.03);
      }

      lp.connect(g);
      g.connect(out);
    }
  }

  /** 8. Gentle Brushed Snare: intimate dry jazz-folk brush swish */
  private playBrushedSnare(vel: number, t: number): void {
    if (!this.noiseBuffer) return;
    const ctx = this.ctx!;
    const out = this.warmthFilter!;

    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const hp = ctx.createBiquadFilter();
    hp.type = 'bandpass';
    hp.frequency.setValueAtTime(3400, t);
    hp.Q.setValueAtTime(0.95, t);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.068 * vel, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.105);

    src.connect(hp);
    hp.connect(g);
    g.connect(out);
    src.start(t, Math.random() * 0.7, 0.12);
  }

  /** 9. Playful Woodblock Tap: dry stop-motion percussion accent */
  private playWoodblock(pitchVariant: number, t: number): void {
    const ctx = this.ctx!;
    const out = this.warmthFilter!;
    const freq = pitchVariant === 2 ? 1020 : 760;

    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq * 1.04, t);
    osc.frequency.exponentialRampToValueAtTime(freq, t + 0.025);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.082, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.048);

    osc.connect(g);
    g.connect(out);

    osc.start(t);
    osc.stop(t + 0.055);
  }
}
