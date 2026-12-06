// Procedural Web Audio sound & music synthesizer for COWMOOFLAGE
// Zero external audio assets — all foley, character voices, and 112 BPM Scottish folk tracks synthesized live.
import { FolkMusicEngine } from './musicEngine';
import type { MusicTrackId } from './musicEngine';

class SoundEngine {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private muted = false;
  private music = new FolkMusicEngine();
  private desiredTrack: MusicTrackId = 'menu';

  public unlock(): void {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.buildNoiseBuffer();
      this.music.attachContext(this.ctx, this.noiseBuffer);
      this.music.setMuted(this.muted);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    this.music.start(this.desiredTrack);
  }

  public setMusicTrack(track: MusicTrackId): void {
    this.desiredTrack = track;
    if (this.ctx) {
      this.music.attachContext(this.ctx, this.noiseBuffer);
      this.music.start(track);
    }
  }

  public isMusicEnabled(): boolean {
    return this.music.isMusicEnabled();
  }

  public toggleMusic(): boolean {
    this.unlock();
    return this.music.toggleMusic();
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    this.music.setMuted(muted);
  }

  public toggleMute(): boolean {
    this.muted = !this.muted;
    this.music.setMuted(this.muted);
    if (!this.muted) {
      this.unlock();
    }
    return this.muted;
  }

  private ready(): AudioContext | null {
    if (this.muted) return null;
    this.unlock();
    if (!this.ctx || this.ctx.state !== 'running') return null;
    return this.ctx;
  }

  private buildNoiseBuffer(): void {
    if (!this.ctx) return;
    const sampleRate = this.ctx.sampleRate;
    const length = Math.floor(sampleRate * 1.5);
    const buffer = this.ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.95 * b2 + white * 0.048;
      data[i] = (b0 + b1 + b2 + white * 0.18) * 1.6;
    }
    this.noiseBuffer = buffer;
  }

  /** Bassy, resonant Highland cow "Moooo!" with formant sweep and gentle vibrato */
  public playMoo(surpriseBoost = false): void {
    const ctx = this.ready();
    if (!ctx) return;
    this.music.duck(0.65);

    const now = ctx.currentTime;
    const duration = surpriseBoost ? 0.78 : 0.64;

    const master = ctx.createGain();
    master.gain.setValueAtTime(0.001, now);
    master.gain.linearRampToValueAtTime(surpriseBoost ? 0.42 : 0.34, now + 0.07);
    master.gain.setValueAtTime(surpriseBoost ? 0.38 : 0.3, now + duration * 0.6);
    master.gain.exponentialRampToValueAtTime(0.001, now + duration);
    master.connect(ctx.destination);

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(340, now);
    lp.frequency.exponentialRampToValueAtTime(surpriseBoost ? 720 : 580, now + 0.18);
    lp.frequency.exponentialRampToValueAtTime(280, now + duration);
    lp.Q.setValueAtTime(4.2, now);

    const formant = ctx.createBiquadFilter();
    formant.type = 'peaking';
    formant.frequency.setValueAtTime(430, now);
    formant.frequency.linearRampToValueAtTime(520, now + 0.22);
    formant.frequency.linearRampToValueAtTime(360, now + duration);
    formant.Q.setValueAtTime(3.0, now);
    formant.gain.setValueAtTime(7.5, now);

    lp.connect(formant);
    formant.connect(master);

    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.setValueAtTime(5.4, now);
    lfoGain.gain.setValueAtTime(3.2, now);
    lfo.connect(lfoGain);

    const osc1 = ctx.createOscillator();
    osc1.type = 'sawtooth';
    const baseFreq = surpriseBoost ? 116 : 106;
    osc1.frequency.setValueAtTime(baseFreq * 0.92, now);
    osc1.frequency.exponentialRampToValueAtTime(baseFreq * 1.18, now + 0.16);
    osc1.frequency.exponentialRampToValueAtTime(baseFreq * 0.84, now + duration);
    lfoGain.connect(osc1.frequency);

    const osc2 = ctx.createOscillator();
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(baseFreq * 0.46, now);
    osc2.frequency.exponentialRampToValueAtTime(baseFreq * 0.59, now + 0.16);
    osc2.frequency.exponentialRampToValueAtTime(baseFreq * 0.42, now + duration);

    const osc2Gain = ctx.createGain();
    osc2Gain.gain.setValueAtTime(0.65, now);

    const osc3 = ctx.createOscillator();
    osc3.type = 'sawtooth';
    osc3.frequency.setValueAtTime(baseFreq * 0.935, now);
    osc3.frequency.exponentialRampToValueAtTime(baseFreq * 1.195, now + 0.16);
    osc3.frequency.exponentialRampToValueAtTime(baseFreq * 0.855, now + duration);
    const osc3Gain = ctx.createGain();
    osc3Gain.gain.setValueAtTime(0.35, now);

    osc1.connect(lp);
    osc2.connect(osc2Gain);
    osc2Gain.connect(lp);
    osc3.connect(osc3Gain);
    osc3Gain.connect(lp);

    lfo.start(now);
    osc1.start(now);
    osc2.start(now);
    osc3.start(now);

    lfo.stop(now + duration + 0.02);
    osc1.stop(now + duration + 0.02);
    osc2.stop(now + duration + 0.02);
    osc3.stop(now + duration + 0.02);
  }

  /** Chunky horn-lowered charge dash sound */
  public playCharge(): void {
    const ctx = this.ready();
    if (!ctx) return;

    const now = ctx.currentTime;
    // Snort / low wool whoosh
    if (this.noiseBuffer) {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(420, now);
      bp.frequency.exponentialRampToValueAtTime(980, now + 0.14);
      bp.Q.setValueAtTime(1.4, now);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.24, now + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
      src.connect(bp);
      bp.connect(gain);
      gain.connect(ctx.destination);
      src.start(now, 0.1, 0.22);
    }

    // Punchy double hoof thump
    const thumps = [0, 0.07];
    for (const offset of thumps) {
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(150, now + offset);
      osc.frequency.exponentialRampToValueAtTime(58, now + offset + 0.09);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.2, now + offset);
      gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.1);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + offset);
      osc.stop(now + offset + 0.11);
    }
  }

  /** Clothespin snap + wool sweater flutter when pulled off the line */
  public playClothSnap(): void {
    const ctx = this.ready();
    if (!ctx) return;

    const now = ctx.currentTime;
    // Wooden clothespin ping
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(640, now);
    osc.frequency.exponentialRampToValueAtTime(280, now + 0.07);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.2, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.09);

    // Cloth whip rustle
    if (this.noiseBuffer) {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(950, now + 0.03);
      bp.frequency.exponentialRampToValueAtTime(380, now + 0.25);
      bp.Q.setValueAtTime(1.1, now + 0.03);
      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(0.22, now + 0.03);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
      src.connect(bp);
      bp.connect(nGain);
      nGain.connect(ctx.destination);
      src.start(now + 0.03, 0.3, 0.28);
    }
  }

  /** Plump felt turnip/cabbage boop */
  public playVeggieBoop(strength = 1): void {
    const ctx = this.ready();
    if (!ctx) return;

    const now = ctx.currentTime;
    const clamped = Math.min(1.2, Math.max(0.35, strength));
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    const base = 215 + (Math.random() - 0.5) * 40;
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(base * 1.48, now + 0.04);
    osc.frequency.exponentialRampToValueAtTime(base * 0.62, now + 0.12);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.18 * clamped, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.14);
  }

  /** Indignant annoyed farmer grumble when cap or sweater is messed with */
  public playAnnoyedGrumble(): void {
    const ctx = this.ready();
    if (!ctx) return;

    const now = ctx.currentTime;
    const syllables = [
      { t: 0, f1: 185, f2: 140, d: 0.13 },
      { t: 0.15, f1: 215, f2: 130, d: 0.18 },
    ];
    for (const s of syllables) {
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(s.f1, now + s.t);
      osc.frequency.exponentialRampToValueAtTime(s.f2, now + s.t + s.d);

      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(640, now + s.t);
      bp.Q.setValueAtTime(2.5, now + s.t);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, now + s.t);
      gain.gain.linearRampToValueAtTime(0.24, now + s.t + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.001, now + s.t + s.d);

      osc.connect(bp);
      bp.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + s.t);
      osc.stop(now + s.t + s.d + 0.02);
    }
  }

  /** Soft felt footstep thump */
  public playFootstep(isCow: boolean): void {
    const ctx = this.ready();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    const jitter = (Math.random() - 0.5) * 18;
    osc.type = 'sine';
    if (isCow) {
      osc.frequency.setValueAtTime(118 + jitter, now);
      osc.frequency.exponentialRampToValueAtTime(52, now + 0.065);
      gain.gain.setValueAtTime(0.085, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
    } else {
      osc.frequency.setValueAtTime(165 + jitter, now);
      osc.frequency.exponentialRampToValueAtTime(84, now + 0.045);
      gain.gain.setValueAtTime(0.04, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
    }

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.08);
  }

  /** Comedic startled farmer yelp / grunt when ambushed */
  public playStartleGrunt(): void {
    const ctx = this.ready();
    if (!ctx) return;

    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(165, now);
    osc.frequency.exponentialRampToValueAtTime(370, now + 0.09);
    osc.frequency.exponentialRampToValueAtTime(215, now + 0.28);

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(720, now);
    bp.frequency.linearRampToValueAtTime(1150, now + 0.1);
    bp.frequency.linearRampToValueAtTime(600, now + 0.28);
    bp.Q.setValueAtTime(2.6, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.32, now + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.31);

    osc.connect(bp);
    bp.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.32);

    if (this.noiseBuffer) {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const nFilter = ctx.createBiquadFilter();
      nFilter.type = 'bandpass';
      nFilter.frequency.setValueAtTime(1400, now);
      nFilter.Q.setValueAtTime(1.8, now);
      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(0.14, now);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      src.connect(nFilter);
      nFilter.connect(nGain);
      nGain.connect(ctx.destination);
      src.start(now, Math.random() * 0.5, 0.18);
    }
  }

  /** Fussy farmer "Oi! Shoo!" alert grunt */
  public playShoo(): void {
    const ctx = this.ready();
    if (!ctx) return;

    const now = ctx.currentTime;
    const notes = [
      { t: 0, f1: 210, f2: 280, dur: 0.11 },
      { t: 0.13, f1: 250, f2: 180, dur: 0.14 },
    ];
    for (const n of notes) {
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(n.f1, now + n.t);
      osc.frequency.exponentialRampToValueAtTime(n.f2, now + n.t + n.dur);

      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(850, now + n.t);
      bp.Q.setValueAtTime(2.0, now + n.t);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, now + n.t);
      gain.gain.linearRampToValueAtTime(0.22, now + n.t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + n.t + n.dur);

      osc.connect(bp);
      bp.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + n.t);
      osc.stop(now + n.t + n.dur + 0.02);
    }
  }

  /** Muffled tin clink when Angus headbutts or drops the shortbread tin */
  public playTinBounce(strength = 1): void {
    const ctx = this.ready();
    if (!ctx) return;

    const now = ctx.currentTime;
    const clamped = Math.min(1, Math.max(0.25, strength));
    const freqs = [510, 775, 1180];

    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      osc.type = idx === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(f + (Math.random() - 0.5) * 28, now);
      osc.frequency.exponentialRampToValueAtTime(f * 0.94, now + 0.13);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime((0.12 / (idx + 1)) * clamped, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14 - idx * 0.025);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.15);
    });
  }

  /** Soft woolly boop for knocking the flat cap */
  public playCapBoop(): void {
    const ctx = this.ready();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(260, now);
    osc.frequency.exponentialRampToValueAtTime(140, now + 0.09);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.095);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  /** Cozy wool tuck-in rustle when entering Cowmouflage */
  public playCowmouflage(): void {
    const ctx = this.ready();
    if (!ctx || !this.noiseBuffer) return;

    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(620, now);
    filter.frequency.linearRampToValueAtTime(420, now + 0.18);
    filter.Q.setValueAtTime(1.5, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.16, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now, Math.random() * 0.5, 0.22);
  }

  /** Plump corduroy pond splash with bubbling bloop drops */
  public playSplash(): void {
    const ctx = this.ready();
    if (!ctx) return;

    const now = ctx.currentTime;

    if (this.noiseBuffer) {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1350, now);
      filter.frequency.exponentialRampToValueAtTime(340, now + 0.45);
      filter.Q.setValueAtTime(1.1, now);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.36, now + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.48);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      src.start(now, 0.1, 0.5);
    }

    const bloops = [
      { delay: 0.02, start: 240, end: 520 },
      { delay: 0.11, start: 320, end: 690 },
      { delay: 0.21, start: 290, end: 580 },
    ];
    for (const b of bloops) {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(b.start, now + b.delay);
      osc.frequency.exponentialRampToValueAtTime(b.end, now + b.delay + 0.1);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.16, now + b.delay);
      gain.gain.exponentialRampToValueAtTime(0.001, now + b.delay + 0.12);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + b.delay);
      osc.stop(now + b.delay + 0.13);
    }
  }

  /** Embroidered To-Do stitch completion chime */
  public playTaskCheck(): void {
    const ctx = this.ready();
    if (!ctx) return;

    const now = ctx.currentTime;
    const notes = [523.25, 659.25];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + i * 0.09);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, now + i * 0.09);
      gain.gain.linearRampToValueAtTime(0.18, now + i * 0.09 + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.09 + 0.28);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.09);
      osc.stop(now + i * 0.09 + 0.3);
    });
  }

  /** Playful Scottish pentatonic jig chime when all objectives are complete! */
  public playVictoryFanfare(): void {
    const ctx = this.ready();
    if (!ctx) return;

    const now = ctx.currentTime;
    const melody = [
      { f: 587.33, t: 0.0, d: 0.14 },
      { f: 659.25, t: 0.11, d: 0.14 },
      { f: 739.99, t: 0.22, d: 0.15 },
      { f: 880.0, t: 0.34, d: 0.18 },
      { f: 739.99, t: 0.48, d: 0.12 },
      { f: 1174.66, t: 0.59, d: 0.42 },
    ];
    for (const n of melody) {
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(n.f, now + n.t);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, now + n.t);
      gain.gain.linearRampToValueAtTime(0.2, now + n.t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + n.t + n.d);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + n.t);
      osc.stop(now + n.t + n.d + 0.02);
    }
  }

  /** Sparkly dress-up poof when Angus puts on Mrs. McWool's bonnet & shawl */
  public playDressUp(): void {
    const ctx = this.ready();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [440, 554.37, 659.25, 880];
    notes.forEach((f, i) => {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now + i * 0.06);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, now + i * 0.06);
      gain.gain.linearRampToValueAtTime(0.16, now + i * 0.06 + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.06 + 0.24);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.06);
      osc.stop(now + i * 0.06 + 0.26);
    });
  }

  /** Metallic brass gate key jingle */
  public playKeyJingle(): void {
    const ctx = this.ready();
    if (!ctx) return;
    const now = ctx.currentTime;
    const chimes = [
      { t: 0, f: 1480 },
      { t: 0.06, f: 1975 },
      { t: 0.12, f: 2349 },
    ];
    for (const c of chimes) {
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(c.f, now + c.t);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.14, now + c.t);
      gain.gain.exponentialRampToValueAtTime(0.001, now + c.t + 0.28);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + c.t);
      osc.stop(now + c.t + 0.3);
    }
  }

  /** Heavy wooden gate unlock clank + celebratory latch swing */
  public playGateUnlock(): void {
    const ctx = this.ready();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Padlock click
    const click = ctx.createOscillator();
    click.type = 'square';
    click.frequency.setValueAtTime(920, now);
    click.frequency.exponentialRampToValueAtTime(320, now + 0.07);
    const cGain = ctx.createGain();
    cGain.gain.setValueAtTime(0.15, now);
    cGain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    click.connect(cGain);
    cGain.connect(ctx.destination);
    click.start(now);
    click.stop(now + 0.09);

    // Warm wooden creak
    const creak = ctx.createOscillator();
    creak.type = 'sawtooth';
    creak.frequency.setValueAtTime(160, now + 0.1);
    creak.frequency.linearRampToValueAtTime(245, now + 0.42);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(520, now + 0.1);
    bp.Q.setValueAtTime(4.0, now + 0.1);
    const crGain = ctx.createGain();
    crGain.gain.setValueAtTime(0.001, now + 0.1);
    crGain.gain.linearRampToValueAtTime(0.14, now + 0.16);
    crGain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
    creak.connect(bp);
    bp.connect(crGain);
    crGain.connect(ctx.destination);
    creak.start(now + 0.1);
    creak.stop(now + 0.47);
  }

  /** Comedic booming bass drum + chaotic bagpipe skirl in Level 2 Bandstand */
  public playBandstandCrash(): void {
    const ctx = this.ready();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Big bass drum BOOM
    const drum = ctx.createOscillator();
    drum.type = 'sine';
    drum.frequency.setValueAtTime(132, now);
    drum.frequency.exponentialRampToValueAtTime(42, now + 0.34);
    const dGain = ctx.createGain();
    dGain.gain.setValueAtTime(0.36, now);
    dGain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
    drum.connect(dGain);
    dGain.connect(ctx.destination);
    drum.start(now);
    drum.stop(now + 0.38);

    // Bagpipe reed honk!
    const pipe = ctx.createOscillator();
    pipe.type = 'sawtooth';
    pipe.frequency.setValueAtTime(466, now + 0.05);
    pipe.frequency.linearRampToValueAtTime(523, now + 0.18);
    pipe.frequency.exponentialRampToValueAtTime(340, now + 0.48);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1120, now + 0.05);
    bp.Q.setValueAtTime(3.2, now + 0.05);
    const pGain = ctx.createGain();
    pGain.gain.setValueAtTime(0.001, now + 0.05);
    pGain.gain.linearRampToValueAtTime(0.2, now + 0.09);
    pGain.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
    pipe.connect(bp);
    bp.connect(pGain);
    pGain.connect(ctx.destination);
    pipe.start(now + 0.05);
    pipe.stop(now + 0.52);
  }

  /** Comedic spotted-and-busted whistle + sad staccato bassoon wah-wah! */
  public playCaughtBusted(): void {
    const ctx = this.ready();
    if (!ctx) return;
    this.music.duck(1.2);
    const now = ctx.currentTime;

    // Sharp farmer whistle alert
    const wh = ctx.createOscillator();
    wh.type = 'sine';
    wh.frequency.setValueAtTime(1450, now);
    wh.frequency.exponentialRampToValueAtTime(1920, now + 0.08);
    wh.frequency.exponentialRampToValueAtTime(1280, now + 0.22);
    const wg = ctx.createGain();
    wg.gain.setValueAtTime(0.001, now);
    wg.gain.linearRampToValueAtTime(0.18, now + 0.02);
    wg.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    wh.connect(wg);
    wg.connect(ctx.destination);
    wh.start(now);
    wh.stop(now + 0.26);

    // Descending comical bassoon "wah-wah-waaah"
    const notes = [
      { t: 0.14, f: 246.94, d: 0.18 },
      { t: 0.34, f: 220.0, d: 0.18 },
      { t: 0.54, f: 185.0, d: 0.36 },
    ];
    for (const n of notes) {
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(n.f, now + n.t);
      osc.frequency.exponentialRampToValueAtTime(n.f * 0.91, now + n.t + n.d);

      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(980, now + n.t);
      lp.Q.setValueAtTime(2.6, now + n.t);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, now + n.t);
      g.gain.linearRampToValueAtTime(0.22, now + n.t + 0.025);
      g.gain.exponentialRampToValueAtTime(0.001, now + n.t + n.d);

      osc.connect(lp);
      lp.connect(g);
      g.connect(ctx.destination);
      osc.start(now + n.t);
      osc.stop(now + n.t + n.d + 0.02);
    }
  }

  /** Playful villager surprise gasp / cheer in Level 2 Village Fair */
  public playVillagerGasp(cheerful = false): void {
    const ctx = this.ready();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    if (cheerful) {
      osc.frequency.setValueAtTime(420, now);
      osc.frequency.exponentialRampToValueAtTime(640, now + 0.12);
    } else {
      osc.frequency.setValueAtTime(360, now);
      osc.frequency.exponentialRampToValueAtTime(590, now + 0.07);
      osc.frequency.exponentialRampToValueAtTime(410, now + 0.18);
    }
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.14, now + 0.02);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.19);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.21);
  }

  /** Heavy timber caber-log topple crash in Level 3 Highland Games */
  public playCaberCrash(): void {
    const ctx = this.ready();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(145, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.34);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.45, now + 0.02);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.4);

    // Secondary wooden plank clatter
    for (const off of [0.06, 0.14, 0.22]) {
      const cl = ctx.createOscillator();
      cl.type = 'square';
      cl.frequency.setValueAtTime(280 + Math.random() * 140, now + off);
      const lp = ctx.createBiquadFilter();
      lp.type = 'bandpass';
      lp.frequency.setValueAtTime(620, now + off);
      const cg = ctx.createGain();
      cg.gain.setValueAtTime(0.001, now + off);
      cg.gain.linearRampToValueAtTime(0.16, now + off + 0.01);
      cg.gain.exponentialRampToValueAtTime(0.001, now + off + 0.09);
      cl.connect(lp);
      lp.connect(cg);
      cg.connect(ctx.destination);
      cl.start(now + off);
      cl.stop(now + off + 0.1);
    }
  }

  /** Shimmering brass royal dinner gong in Level 4 Castle McFluff */
  public playGong(): void {
    const ctx = this.ready();
    if (!ctx) return;
    this.music.duck(1.1);
    const now = ctx.currentTime;
    const partials = [
      { f: 168, g: 0.32, d: 1.65 },
      { f: 254, g: 0.22, d: 1.4 },
      { f: 392, g: 0.15, d: 1.15 },
      { f: 536, g: 0.09, d: 0.85 },
    ];
    for (const p of partials) {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(p.f, now);
      osc.frequency.exponentialRampToValueAtTime(p.f * 0.985, now + p.d);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(p.g, now + 0.03);
      g.gain.exponentialRampToValueAtTime(0.001, now + p.d);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + p.d + 0.04);
    }
  }

  /** Epic two-tone bassy Scottish Airship Brass Foghorn in Level 5 */
  public playFoghorn(): void {
    const ctx = this.ready();
    if (!ctx) return;
    this.music.duck(1.3);
    const now = ctx.currentTime;
    for (const f of [92, 138, 184]) {
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(f * 0.94, now);
      osc.frequency.linearRampToValueAtTime(f, now + 0.14);
      osc.frequency.setValueAtTime(f, now + 0.72);
      osc.frequency.exponentialRampToValueAtTime(f * 0.88, now + 1.15);

      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(420, now);
      lp.Q.setValueAtTime(2.4, now);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.18, now + 0.09);
      g.gain.setValueAtTime(0.16, now + 0.72);
      g.gain.exponentialRampToValueAtTime(0.001, now + 1.18);

      osc.connect(lp);
      lp.connect(g);
      g.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 1.2);
    }
  }

  /** Wooden airship ballast tilt creak when a sandbag drops overboard in Level 5 */
  public playDeckCreak(): void {
    const ctx = this.ready();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(160, now);
    osc.frequency.exponentialRampToValueAtTime(98, now + 0.35);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(340, now);
    bp.Q.setValueAtTime(4.5, now);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.22, now + 0.05);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
    osc.connect(bp);
    bp.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.4);
  }

  /** Cheerful tiny felt royal corgi yip in Level 4 */
  public playCorgiBark(): void {
    const ctx = this.ready();
    if (!ctx) return;
    const now = ctx.currentTime;
    for (const off of [0, 0.13]) {
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(520, now + off);
      osc.frequency.exponentialRampToValueAtTime(840, now + off + 0.045);
      osc.frequency.exponentialRampToValueAtTime(460, now + off + 0.095);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, now + off);
      g.gain.linearRampToValueAtTime(0.15, now + off + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, now + off + 0.1);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now + off);
      osc.stop(now + off + 0.11);
    }
  }

  /** Vintage tourist camera shutter click + flash pop for Level 3 Nessie photobombs */
  public playCameraSnap(): void {
    const ctx = this.ready();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Mechanical double shutter click
    for (const off of [0, 0.055]) {
      if (this.noiseBuffer) {
        const src = ctx.createBufferSource();
        src.buffer = this.noiseBuffer;
        const hp = ctx.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.setValueAtTime(2200, now + off);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.22, now + off);
        g.gain.exponentialRampToValueAtTime(0.001, now + off + 0.04);
        src.connect(hp);
        hp.connect(g);
        g.connect(ctx.destination);
        src.start(now + off, 0.1, 0.045);
      }
    }
    // High warm flash capacitor ping
    const ping = ctx.createOscillator();
    ping.type = 'sine';
    ping.frequency.setValueAtTime(1480, now + 0.04);
    ping.frequency.exponentialRampToValueAtTime(2240, now + 0.16);
    const pg = ctx.createGain();
    pg.gain.setValueAtTime(0.001, now + 0.04);
    pg.gain.linearRampToValueAtTime(0.09, now + 0.055);
    pg.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    ping.connect(pg);
    pg.connect(ctx.destination);
    ping.start(now + 0.04);
    ping.stop(now + 0.24);
  }

  /** Ratcheting brass wind-up key clicks for Level 5 Clockwork Felt Sheep */
  public playClockworkWind(): void {
    const ctx = this.ready();
    if (!ctx) return;
    const now = ctx.currentTime;
    for (let i = 0; i < 5; i++) {
      const t = now + i * 0.045;
      const osc = ctx.createOscillator();
      osc.type = 'square';
      osc.frequency.setValueAtTime(680 + i * 110, t);
      osc.frequency.exponentialRampToValueAtTime(320 + i * 50, t + 0.032);
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1400 + i * 160, t);
      bp.Q.setValueAtTime(4.0, t);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.14, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.035);
      osc.connect(bp);
      bp.connect(g);
      g.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.04);
    }
  }

  /** Crisp cloth snap when resetting the yard */
  public playReset(): void {
    const ctx = this.ready();
    if (!ctx || !this.noiseBuffer) return;

    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(500, now);
    filter.frequency.exponentialRampToValueAtTime(1400, now + 0.18);
    filter.Q.setValueAtTime(1.2, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now, 0.2, 0.22);
  }

  /** Sparkling ascending golden sky-ring chime in Level 6 */
  public playSkyRingChime(ringNumber = 1): void {
    const ctx = this.ready();
    if (!ctx) return;
    const now = ctx.currentTime;
    const scale = [587.33, 659.25, 739.99, 880.0, 987.77, 1174.66];
    const baseIdx = Math.min(scale.length - 2, Math.max(0, ringNumber - 1));
    const notes = [scale[baseIdx], scale[Math.min(scale.length - 1, baseIdx + 1)]];
    notes.forEach((f, idx) => {
      const t = now + idx * 0.065;
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, t);

      const shimmer = ctx.createOscillator();
      shimmer.type = 'sine';
      shimmer.frequency.setValueAtTime(f * 2, t);

      const sGain = ctx.createGain();
      sGain.gain.setValueAtTime(0.06, t);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.22, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.42);

      osc.connect(g);
      shimmer.connect(sGain);
      sGain.connect(g);
      g.connect(ctx.destination);
      osc.start(t);
      shimmer.start(t);
      osc.stop(t + 0.45);
      shimmer.stop(t + 0.45);
    });
  }

  /** Playful springy hot-air balloon bump boing + wool puff in Level 6 */
  public playBalloonBounce(): void {
    const ctx = this.ready();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(165, now);
    osc.frequency.exponentialRampToValueAtTime(340, now + 0.085);
    osc.frequency.exponentialRampToValueAtTime(190, now + 0.24);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.28, now + 0.02);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.27);

    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.29);

    if (this.noiseBuffer) {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(750, now);
      bp.Q.setValueAtTime(1.4, now);
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.14, now);
      ng.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      src.connect(bp);
      bp.connect(ng);
      ng.connect(ctx.destination);
      src.start(now, 0.05, 0.16);
    }
  }

  /** Comical rising fiddle/banjo double-take pluck when an antagonist spots something suspicious ('?') */
  public playSuspicionPluck(): void {
    const ctx = this.ready();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(310, now);
    osc.frequency.exponentialRampToValueAtTime(585, now + 0.13);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.19, now + 0.014);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.19);

    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.21);
  }

  /** Booming hold-charged Highland Mega-Moo with warm resonant brass harmonic swell! */
  public playMegaMoo(): void {
    const ctx = this.ready();
    if (!ctx) return;
    const now = ctx.currentTime;

    const freqs = [96, 144, 192];
    freqs.forEach((base, idx) => {
      const osc = ctx.createOscillator();
      osc.type = idx === 0 ? 'sawtooth' : 'triangle';
      osc.frequency.setValueAtTime(base * 0.92, now);
      osc.frequency.linearRampToValueAtTime(base * 1.12, now + 0.18);
      osc.frequency.exponentialRampToValueAtTime(base * 0.78, now + 0.78);

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(420 + idx * 240, now);
      filter.frequency.linearRampToValueAtTime(920 + idx * 260, now + 0.18);
      filter.frequency.exponentialRampToValueAtTime(280, now + 0.8);
      filter.Q.setValueAtTime(3.2, now);

      const g = ctx.createGain();
      const peak = idx === 0 ? 0.26 : idx === 1 ? 0.16 : 0.11;
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(peak, now + 0.06);
      g.gain.setValueAtTime(peak * 0.85, now + 0.42);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.84);

      osc.connect(filter);
      filter.connect(g);
      g.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.86);
    });
  }

  /** Sparkling 5-note Scottish Celtic harp flourish when collecting a hidden Golden Thistle */
  public playThistleChime(): void {
    const ctx = this.ready();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [587.33, 739.99, 880.0, 1174.66, 1479.98];
    notes.forEach((f, i) => {
      const t = now + i * 0.055;
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, t);

      const overtone = ctx.createOscillator();
      overtone.type = 'triangle';
      overtone.frequency.setValueAtTime(f * 2, t);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.17, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.48);

      const og = ctx.createGain();
      og.gain.setValueAtTime(0.045, t);
      og.gain.exponentialRampToValueAtTime(0.001, t + 0.28);

      osc.connect(g);
      overtone.connect(og);
      og.connect(g);
      g.connect(ctx.destination);
      osc.start(t);
      overtone.start(t);
      osc.stop(t + 0.5);
      overtone.stop(t + 0.3);
    });
  }
}

export const soundEngine = new SoundEngine();
