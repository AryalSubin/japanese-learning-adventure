/**
 * Game audio built entirely with the Web Audio API: synthesised sound effects
 * and generative background music. No audio files, no network, no licensing
 * concerns. The AudioContext is only created after a user gesture (browsers
 * block autoplay), and nothing plays unless enabled in Settings.
 */

export type SfxName =
  | 'tap'
  | 'correct'
  | 'incorrect'
  | 'coin'
  | 'levelUp'
  | 'achievement'
  | 'unlock'
  | 'chapter'
  | 'companion'
  | 'stroke';

export type MusicMoodName = 'peaceful' | 'lofi' | 'energetic' | 'exploration';

export interface AudioConfig {
  masterMute: boolean;
  sfxVolume: number;
  musicVolume: number;
  musicEnabled: boolean;
}

const midiToFreq = (m: number) => 440 * Math.pow(2, (m - 69) / 12);

interface MoodDef {
  bpm: number;
  root: number; // MIDI
  scale: number[];
  /** Chord roots as scale degrees, one per bar. */
  progression: number[];
  step: (engine: MusicEngine, step: number, time: number) => void;
}

class MusicEngine {
  private timer: ReturnType<typeof setInterval> | undefined;
  private nextTime = 0;
  private stepIndex = 0;
  private mood: MoodDef;
  private seed = 1;

  constructor(
    private ctx: AudioContext,
    private out: GainNode,
    moodName: MusicMoodName,
  ) {
    this.mood = MOODS[moodName];
  }

  rand(): number {
    // xorshift: deterministic per session but varied
    this.seed ^= this.seed << 13;
    this.seed ^= this.seed >>> 17;
    this.seed ^= this.seed << 5;
    return ((this.seed >>> 0) % 10_000) / 10_000;
  }

  note(degree: number, octave = 0): number {
    const s = this.mood.scale;
    const len = s.length;
    const oct = Math.floor(degree / len) + octave;
    const idx = ((degree % len) + len) % len;
    return midiToFreq(this.mood.root + s[idx]! + 12 * oct);
  }

  chordDegree(step: number): number {
    const bar = Math.floor(step / 16);
    return this.mood.progression[bar % this.mood.progression.length]!;
  }

  setMood(name: MusicMoodName) {
    this.mood = MOODS[name];
  }

  start() {
    if (this.timer) return;
    this.seed = (Date.now() & 0xffff) | 1;
    this.nextTime = this.ctx.currentTime + 0.1;
    this.stepIndex = 0;
    this.timer = setInterval(() => this.schedule(), 50);
  }

  stop() {
    if (this.timer) clearInterval(this.timer);
    this.timer = undefined;
  }

  private schedule() {
    const stepDur = 60 / this.mood.bpm / 2; // eighth notes
    while (this.nextTime < this.ctx.currentTime + 0.25) {
      this.mood.step(this, this.stepIndex, this.nextTime);
      this.nextTime += stepDur;
      this.stepIndex++;
    }
  }

  // ── Instruments ─────────────────────────────────────────────────────────
  pluck(freq: number, t: number, dur: number, gain = 0.18) {
    const c = this.ctx;
    const g = c.createGain();
    const f = c.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.setValueAtTime(freq * 6, t);
    f.frequency.exponentialRampToValueAtTime(freq * 1.5, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    for (const [mult, type, level] of [[1, 'triangle', 1], [2.01, 'sine', 0.35]] as const) {
      const o = c.createOscillator();
      const og = c.createGain();
      o.type = type;
      o.frequency.setValueAtTime(freq * mult, t);
      og.gain.value = level;
      o.connect(og).connect(f);
      o.start(t);
      o.stop(t + dur + 0.05);
    }
    f.connect(g).connect(this.out);
  }

  pad(freqs: number[], t: number, dur: number, gain = 0.06) {
    const c = this.ctx;
    const g = c.createGain();
    const f = c.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = 900;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(gain, t + dur * 0.35);
    g.gain.linearRampToValueAtTime(0.0001, t + dur);
    for (const fr of freqs) {
      for (const detune of [-6, 6]) {
        const o = c.createOscillator();
        o.type = 'sine';
        o.frequency.value = fr;
        o.detune.value = detune;
        o.connect(f);
        o.start(t);
        o.stop(t + dur + 0.1);
      }
    }
    f.connect(g).connect(this.out);
  }

  flute(freq: number, t: number, dur: number, gain = 0.07) {
    const c = this.ctx;
    const o = c.createOscillator();
    const vib = c.createOscillator();
    const vibGain = c.createGain();
    const g = c.createGain();
    o.type = 'sine';
    o.frequency.value = freq;
    vib.frequency.value = 5;
    vibGain.gain.setValueAtTime(0, t);
    vibGain.gain.linearRampToValueAtTime(freq * 0.012, t + dur * 0.6);
    vib.connect(vibGain).connect(o.frequency);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(gain, t + 0.18);
    g.gain.setValueAtTime(gain, t + dur * 0.7);
    g.gain.linearRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(this.out);
    o.start(t);
    vib.start(t);
    o.stop(t + dur + 0.05);
    vib.stop(t + dur + 0.05);
    this.noise(t, Math.min(0.3, dur), gain * 0.25, 1800, 'bandpass');
  }

  bass(freq: number, t: number, dur: number, gain = 0.16) {
    const c = this.ctx;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = 'sine';
    o.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(this.out);
    o.start(t);
    o.stop(t + dur + 0.05);
  }

  taiko(t: number, gain = 0.35) {
    const c = this.ctx;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(140, t);
    o.frequency.exponentialRampToValueAtTime(48, t + 0.25);
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.45);
    o.connect(g).connect(this.out);
    o.start(t);
    o.stop(t + 0.5);
    this.noise(t, 0.05, gain * 0.3, 900, 'lowpass');
  }

  noise(t: number, dur: number, gain: number, freq: number, type: BiquadFilterType) {
    const c = this.ctx;
    const buffer = c.createBuffer(1, Math.max(1, Math.floor(c.sampleRate * dur)), c.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    const src = c.createBufferSource();
    src.buffer = buffer;
    const f = c.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    const g = c.createGain();
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f).connect(g).connect(this.out);
    src.start(t);
    src.stop(t + dur);
  }
}

const YO = [0, 2, 5, 7, 9]; // minyō / "yo" pentatonic (bright)
const IN = [0, 1, 5, 7, 8]; // miyako-bushi / "in" scale (wistful)
const MINOR_PENTA = [0, 3, 5, 7, 10];

const MOODS: Record<MusicMoodName, MoodDef> = {
  // Gentle koto-like plucks over a soft drone, for lessons.
  peaceful: {
    bpm: 66,
    root: 62,
    scale: YO,
    progression: [0, 3, 2, 0],
    step(e, step, t) {
      const beat = step % 16;
      const chord = e.chordDegree(step);
      if (beat === 0) e.pad([e.note(chord, -1), e.note(chord + 2, -1)], t, 3.6, 0.05);
      if (beat % 2 === 0 && e.rand() < 0.55) {
        const deg = chord + Math.floor(e.rand() * 5);
        e.pluck(e.note(deg, 0), t, 1.4, 0.12);
      }
      if (beat === 8 && e.rand() < 0.5) e.pluck(e.note(chord, 1), t, 2, 0.06);
    },
  },
  // Soft electric-piano chords, a lazy beat; for revision.
  lofi: {
    bpm: 76,
    root: 57,
    scale: MINOR_PENTA,
    progression: [0, 3, 1, 4],
    step(e, step, t) {
      const beat = step % 16;
      const chord = e.chordDegree(step);
      if (beat === 0 || beat === 10) e.pad([e.note(chord, 0), e.note(chord + 2, 0), e.note(chord + 4, 0)], t, 2.2, 0.045);
      if (beat === 0 || beat === 8) e.bass(e.note(chord, -2), t, 0.6, 0.14);
      if (beat === 4 || beat === 12) e.noise(t, 0.12, 0.05, 2200, 'bandpass');
      if (beat % 2 === 1) e.noise(t + 0.02, 0.03, 0.02, 7000, 'highpass');
      if (beat % 4 === 2 && e.rand() < 0.35) e.pluck(e.note(chord + Math.floor(e.rand() * 4), 1), t, 0.9, 0.05);
    },
  },
  // Taiko and driving plucks for timed challenges.
  energetic: {
    bpm: 128,
    root: 57,
    scale: IN,
    progression: [0, 0, 3, 2],
    step(e, step, t) {
      const beat = step % 16;
      const chord = e.chordDegree(step);
      if (beat === 0 || beat === 6 || beat === 8 || beat === 11) e.taiko(t, beat === 0 ? 0.32 : 0.2);
      if (beat % 2 === 0) e.bass(e.note(beat % 4 === 0 ? chord : chord + 3, -2), t, 0.25, 0.12);
      const arp = [0, 2, 4, 2, 5, 4, 2, 1];
      e.pluck(e.note(chord + arp[beat % 8]!, 0), t, 0.35, 0.07);
    },
  },
  // Airy drone and a breathy flute, for the adventure map.
  exploration: {
    bpm: 58,
    root: 62,
    scale: IN,
    progression: [0, 0, 3, 2],
    step(e, step, t) {
      const beat = step % 16;
      const chord = e.chordDegree(step);
      if (beat === 0) e.pad([e.note(chord, -1), e.note(chord + 3, -1)], t, 4.2, 0.05);
      if ((beat === 2 || beat === 10) && e.rand() < 0.6) e.flute(e.note(chord + Math.floor(e.rand() * 5), 1), t, 1.6, 0.05);
      if (beat === 14 && e.rand() < 0.4) e.pluck(e.note(chord, 0), t, 2.2, 0.07);
    },
  },
};

class AudioService {
  private ctx: AudioContext | undefined;
  private master: GainNode | undefined;
  private sfxBus: GainNode | undefined;
  private musicBus: GainNode | undefined;
  private music: MusicEngine | undefined;
  private mood: MusicMoodName = 'peaceful';
  private config: AudioConfig = { masterMute: false, sfxVolume: 0.6, musicVolume: 0.35, musicEnabled: false };

  /** True once a user gesture has allowed audio. */
  get unlocked(): boolean {
    return this.ctx !== undefined && this.ctx.state === 'running';
  }

  /** Must be called from a user gesture handler. */
  unlock(): void {
    if (typeof window === 'undefined') return;
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return;
    if (!this.ctx) {
      this.ctx = new Ctor();
      this.master = this.ctx.createGain();
      this.sfxBus = this.ctx.createGain();
      this.musicBus = this.ctx.createGain();
      this.sfxBus.connect(this.master);
      this.musicBus.connect(this.master);
      this.master.connect(this.ctx.destination);
      this.applyVolumes();
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
    this.syncMusic();
  }

  configure(config: AudioConfig): void {
    this.config = config;
    this.applyVolumes();
    this.syncMusic();
  }

  setMood(mood: MusicMoodName): void {
    if (mood === this.mood) return;
    this.mood = mood;
    this.music?.setMood(mood);
  }

  private applyVolumes() {
    if (!this.ctx || !this.master || !this.sfxBus || !this.musicBus) return;
    const t = this.ctx.currentTime;
    this.master.gain.setTargetAtTime(this.config.masterMute ? 0 : 1, t, 0.05);
    this.sfxBus.gain.setTargetAtTime(this.config.sfxVolume * 0.8, t, 0.05);
    this.musicBus.gain.setTargetAtTime(this.config.musicVolume * 0.6, t, 0.2);
  }

  private syncMusic() {
    if (!this.ctx || !this.musicBus) return;
    const shouldPlay = this.config.musicEnabled && !this.config.masterMute && this.ctx.state !== 'closed';
    if (shouldPlay) {
      this.music ??= new MusicEngine(this.ctx, this.musicBus, this.mood);
      this.music.start();
    } else {
      this.music?.stop();
    }
  }

  play(name: SfxName): void {
    const ctx = this.ctx;
    const bus = this.sfxBus;
    if (!ctx || !bus || this.config.masterMute || this.config.sfxVolume <= 0 || ctx.state !== 'running') return;
    const t = ctx.currentTime + 0.01;
    const tone = (freq: number, start: number, dur: number, type: OscillatorType = 'triangle', gain = 0.25) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = type;
      o.frequency.setValueAtTime(freq, start);
      g.gain.setValueAtTime(0.0001, start);
      g.gain.exponentialRampToValueAtTime(gain, start + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
      o.connect(g).connect(bus);
      o.start(start);
      o.stop(start + dur + 0.05);
    };
    const m = (midi: number) => midiToFreq(midi);
    switch (name) {
      case 'tap':
        tone(m(84), t, 0.06, 'sine', 0.08);
        break;
      case 'stroke':
        tone(m(79), t, 0.08, 'sine', 0.05);
        break;
      case 'correct':
        tone(m(76), t, 0.22);
        tone(m(83), t + 0.09, 0.35);
        break;
      case 'incorrect':
        tone(m(64), t, 0.2, 'sine', 0.18);
        tone(m(61), t + 0.12, 0.3, 'sine', 0.16);
        break;
      case 'coin':
        tone(m(88), t, 0.08, 'square', 0.06);
        tone(m(93), t + 0.07, 0.25, 'square', 0.06);
        break;
      case 'companion':
        tone(m(81), t, 0.1, 'sine', 0.12);
        tone(m(86), t + 0.08, 0.14, 'sine', 0.1);
        break;
      case 'levelUp':
        [72, 76, 79, 84, 88].forEach((n, i) => tone(m(n), t + i * 0.08, 0.45, 'triangle', 0.18));
        break;
      case 'achievement':
        [79, 83, 86].forEach((n) => tone(m(n), t, 1.2, 'sine', 0.12));
        tone(m(91), t + 0.15, 1.0, 'sine', 0.08);
        break;
      case 'unlock':
        [84, 88, 91, 96].forEach((n, i) => tone(m(n), t + i * 0.05, 0.3, 'sine', 0.1));
        break;
      case 'chapter':
        [67, 72, 76, 79].forEach((n, i) => tone(m(n), t + i * 0.12, 0.5, 'triangle', 0.18));
        [72, 76, 79, 84].forEach((n) => tone(m(n), t + 0.55, 1.4, 'sine', 0.1));
        break;
    }
  }
}

export const audioService = new AudioService();

/** Picks a music mood from the current route when Settings uses "auto". */
export function moodForPath(pathname: string): MusicMoodName {
  if (/\/practice\/(speed|perfect)/.test(pathname)) return 'energetic';
  if (pathname.startsWith('/practice') || pathname.startsWith('/progress')) return 'lofi';
  if (pathname.startsWith('/adventure') || pathname.startsWith('/collection')) return 'exploration';
  return 'peaceful';
}
