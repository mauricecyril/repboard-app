// Built-in music. Each style is a set of rules, played live by the device, so there is nothing to download and nothing to license.
import type { Focus, Segment, Workout } from './generate.ts';

export const MOODS = { high: 'High energy', urban: 'Urban', chill: 'Chill', relax: 'Relax', stretch: 'Stretching' } as const;
export type Mood = keyof typeof MOODS;
export interface Playlist { name: string; url: string }
export interface Music {
  /** No music, the built-in styles, songs on this device, or a playlist in another app. */ from: 'off' | 'built' | 'mine' | 'app';
  /** `auto` follows the workout. */ mood: Mood | 'auto'; volume: number; /** Softer while resting. */ calm: boolean; /** Lower while the coach speaks or a buzzer sounds. */ duck: boolean; lists: Playlist[] }
export const MUSIC: Music = { from: 'off', mood: 'auto', volume: 0.5, calm: true, duck: true, lists: [] };
/** Apps whose links open a playlist, by the end of the address. */
export const PLACES: [string, string][] = [['music.youtube.com', 'YouTube Music'], ['open.spotify.com', 'Spotify'], ['spotify.link', 'Spotify'], ['youtube.com', 'YouTube'], ['youtu.be', 'YouTube'], ['music.apple.com', 'Apple Music'], ['soundcloud.com', 'SoundCloud'], ['tidal.com', 'TIDAL'], ['deezer.com', 'Deezer'], ['link.deezer.com', 'Deezer'], ['music.amazon.com', 'Amazon Music'], ['music.amazon.ca', 'Amazon Music'], ['music.amazon.co.uk', 'Amazon Music'], ['bandcamp.com', 'Bandcamp']];
export function placeOf(url: string): string | null {
  let u: URL; try { u = new URL(url.trim()); } catch { return null; } if (u.protocol !== 'https:' || u.username || u.port) return null;
  const h = u.hostname; return PLACES.find(([d]) => h === d || h.endsWith(`.${d}`))?.[1] ?? null;
}
export function readMusic(v: unknown): Music {
  const x = (v && typeof v === 'object' ? v : {}) as Record<string, unknown>, one = <T extends string>(k: unknown, l: readonly T[], d: T) => (l.includes(k as T) ? (k as T) : d);
  return { from: one(x.from, ['off', 'built', 'mine', 'app'] as const, 'off'), mood: one(x.mood, ['auto', ...(Object.keys(MOODS) as Mood[])] as const, 'auto'), volume: typeof x.volume === 'number' && x.volume >= 0 && x.volume <= 1 ? x.volume : 0.5, calm: x.calm !== false, duck: x.duck !== false,
    lists: (Array.isArray(x.lists) ? x.lists : []).filter((l) => l && typeof l.url === 'string' && l.url.length < 600 && placeOf(l.url)).slice(0, 30).map((l) => ({ name: String(l.name || placeOf(l.url)).slice(0, 60), url: l.url })) };
}
const FITS: Record<Focus, Mood> = { hiit: 'high', cardio: 'high', lean: 'high', strength: 'urban', abs: 'urban', tempo: 'chill', mobility: 'stretch', recovery: 'relax' };
/** The style for this moment, and how full it sounds from 0 to 1. */
export function feel(m: Pick<Music, 'mood' | 'calm'>, w: Workout, s: Segment): { mood: Mood; force: number } {
  const kind = w.blocks[s.block]?.kind, gentle = w.focus === 'mobility' || w.focus === 'recovery', mood = m.mood !== 'auto' ? m.mood : kind === 'cool' && !gentle ? 'stretch' : kind === 'warm' && FITS[w.focus] === 'high' ? 'urban' : FITS[w.focus];
  return { mood, force: s.kind === 'rest' || s.kind === 'ready' ? (m.calm ? 0.35 : 0.8) : kind === 'warm' ? 0.7 : 1 };
}

/* ---------- The composer ---------- */
export type Voice = 'kick' | 'snare' | 'clap' | 'hat' | 'open' | 'shaker' | 'bass' | 'sub' | 'stab' | 'pluck' | 'keys' | 'pad' | 'bell';
/** `at` and `len` are beats into the bar. */
export interface Note { v: Voice; at: number; len: number; /** Hertz. */ f: number; g: number }
interface Style { bpm: number; /** Half steps above A. */ root: number; swing: number; chords: number[][][] }
const m7 = [0, 3, 7, 10], M7 = [0, 4, 7, 11], m9 = [0, 3, 7, 10, 14], up = (r: number, c: number[]) => c.map((x) => x + r);
export const STYLES: Record<Mood, Style> = {
  high: { bpm: 138, root: 0, swing: 0, chords: [[up(0, [0, 3, 7]), up(-4, [0, 4, 7]), up(3, [0, 4, 7]), up(-2, [0, 4, 7])], [up(0, [0, 3, 7]), up(3, [0, 4, 7]), up(-2, [0, 4, 7]), up(-4, [0, 4, 7])], [up(0, [0, 3, 7]), up(5, [0, 3, 7]), up(-4, [0, 4, 7]), up(-2, [0, 4, 7])]] },
  urban: { bpm: 92, root: -3, swing: 0.1, chords: [[m9, up(-4, M7), up(5, m7), up(-2, [0, 4, 7, 10])], [m7, up(-2, [0, 4, 7]), up(-4, M7), up(-5, [0, 3, 7, 10])], [m9, m9, up(5, m7), up(3, M7)]] },
  chill: { bpm: 104, root: 3, swing: 0.06, chords: [[M7, up(-3, m7), up(5, M7), up(7, [0, 4, 7, 9])], [up(2, m7), up(7, [0, 4, 7, 10]), M7, up(-3, m7)], [up(5, M7), up(4, m7), up(2, m7), M7]] },
  relax: { bpm: 60, root: -2, swing: 0, chords: [[M7, up(5, M7)], [M7, up(-3, m9)], [up(5, M7), up(-3, m7)]] },
  stretch: { bpm: 72, root: 5, swing: 0, chords: [[M7, up(5, M7), up(-3, m7), up(5, M7)], [up(-3, m7), up(5, M7), M7, up(7, [0, 4, 7])]] },
};
const hz = (semi: number) => 220 * 2 ** (semi / 12);
/** Numbers from 0 to 1 that are the same for the same seed. */
export function dice(seed: number) { let s = (seed >>> 0) || 1; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
/**
 * One bar of four beats. A tune runs in parts of eight bars with their own chords and layers, and moves to another key now and then, so it does not go round in a short loop.
 */
export function bar(mood: Mood, n: number, seed: number, force = 1): Note[] {
  const st = STYLES[mood], part = Math.floor(n / 8), at = n % 8, P = dice(seed * 7919 + part * 104729 + 1), R = dice(seed * 31 + n * 977 + 5), out: Note[] = [], prog = st.chords[Math.floor(P() * st.chords.length)], shift = [0, 0, 2, -2, 5][Math.floor(dice(seed + Math.floor(part / 4) * 13)() * 5)], long = mood === 'relax' ? 2 : 1, chord = prog[Math.floor(at / long) % prog.length], root = st.root + shift, look = Math.floor(P() * 4), full = force > 0.5, lift = at === 7 && full;
  const add = (v: Voice, t: number, len: number, semi: number, g: number) => { const off = Math.round(t * 4) % 2 === 1 ? st.swing : 0; out.push({ v, at: t + off, len, f: hz(semi), g: Math.max(0.02, Math.min(1, g)) }); }, hit = (v: Voice, t: number, g: number) => add(v, t, 0.25, 0, g * (0.92 + R() * 0.16)), low = (x: number) => { let s = x + root - 24; while (s < -26) s += 12; while (s > -12) s -= 12; return s; };
  if (mood === 'high') {
    if (full) { for (let b = 0; b < 4; b++) if (!(lift && b === 3)) hit('kick', b, 1); for (const b of [1, 3]) hit('clap', b, 0.6); for (let b = 0; b < 4; b++) hit('open', b + 0.5, 0.35); if (look > 1) for (let i = 0; i < 16; i++) hit('hat', i / 4, i % 4 === 2 ? 0.05 : 0.18); if (lift) for (let i = 0; i < 8; i++) hit('snare', 2 + i / 4, 0.15 + i * 0.06); }
    else hit('kick', 0, 0.5);
    const bass = [[0.5, 1.5, 2.5, 3.5], [0.5, 0.75, 1.5, 1.75, 2.5, 2.75, 3.5, 3.75], [0.25, 0.5, 0.75, 1.25, 1.5, 1.75, 2.25, 2.5, 2.75, 3.25, 3.5, 3.75], [0.5, 1.5, 1.75, 2.5, 3.25, 3.5]][look]; for (const t of full ? bass : [0, 2]) add('bass', t, full ? 0.22 : 1.6, low(chord[0]), full ? 0.75 : 0.4);
    const order = [[0, 1, 2, 1], [0, 2, 1, 2], [2, 1, 0, 1], [0, 1, 2, 3]][look]; for (let i = 0; i < 16; i++) if (full ? (i % 4 !== 3 || look > 1) : i % 4 === 0) { const c = order[i % 4]; add('pluck', i / 4, 0.22, root + (chord[c % 3] ?? 0) + (c === 3 ? 12 : 0) + (i > 7 && at % 2 ? 12 : 0), 0.32 + (i % 4 === 0 ? 0.1 : 0)); }
    if (full && P() < 0.7) for (const t of [0, 0.75, 1.5, 2.5, 3.25]) for (const c of chord) add('stab', t, 0.3, root + c, 0.2); else for (const c of chord) add('pad', 0, 4, root + c, 0.22);
  } else if (mood === 'urban') {
    const kicks = [[0, 1.5, 2.5], [0, 0.75, 2.25, 2.5], [0, 1.75, 2.5, 3.75], [0, 2.25]][look];
    if (full) { for (const t of kicks) hit('kick', t, 0.95); for (const t of [1, 3]) hit('snare', t, 0.75); for (let i = 0; i < 8; i++) hit('hat', i / 2, i % 2 ? 0.22 : 0.32); if (at % 4 === 3) for (let i = 0; i < 6; i++) hit('hat', 3 + i / 6, 0.12 + i * 0.03); if (R() < 0.35) hit('open', 3.5, 0.25); } else { hit('kick', 0, 0.6); for (const t of [1, 3]) hit('hat', t, 0.2); }
    for (const [i, t] of (full ? kicks : [0]).entries()) add('sub', t, i === kicks.length - 1 ? 1.2 : 0.7, low(chord[i === 2 ? 2 : 0]), 0.8);
    for (const c of chord) add('keys', look % 2 ? 0 : 0.5, 1.7, root + c, 0.26); if (full) for (const c of chord.slice(1)) add('keys', 2.75, 0.9, root + c, 0.18);
    if (look > 0 && at % 2 === 0) for (const t of [0.5, 1.25, 2, 3.25]) if (R() < 0.7) add('bell', t, 0.6, root + 12 + chord[Math.floor(R() * chord.length)], 0.16);
  } else if (mood === 'chill') {
    if (full) { for (const t of [0, 2, ...(look > 1 ? [2.75] : [])]) hit('kick', t, 0.6); for (const t of [1, 3]) hit('snare', t, 0.28); for (let i = 0; i < 8; i++) hit('shaker', i / 2, i % 2 ? 0.2 : 0.1); }
    for (const t of [0, 1.5, 2.5]) add('sub', t, 0.9, low(chord[t === 1.5 ? 2 : 0]), full ? 0.5 : 0.3); for (const c of chord) { add('pad', 0, 4, root + c, 0.16); add('keys', look % 2 ? 1.5 : 0, 1.6, root + c, 0.2); }
    for (let i = 0; i < 8; i++) if (R() < (full ? 0.55 : 0.25)) add('pluck', i / 2, 0.5, root + 12 + chord[Math.floor(R() * chord.length)], 0.2);
  } else {
    const slow = mood === 'relax'; if (!slow || at % long === 0) for (const c of chord) add('pad', 0, slow ? 8 : 4, root + c - (c > 12 ? 12 : 0), 0.3); if (at % long === 0) add('sub', 0, slow ? 7 : 3.6, low(chord[0]), 0.3);
    for (let i = 0; i < 4; i++) if (R() < (slow ? 0.4 : 0.7)) add(slow ? 'bell' : 'pluck', i + (R() < 0.3 ? 0.5 : 0), 1.6, root + 12 + chord[Math.floor(R() * chord.length)], slow ? 0.18 : 0.24); if (!slow && full && look > 1) for (let i = 0; i < 4; i++) hit('shaker', i + 0.5, 0.08);
  }
  return out;
}
/** Seconds a beat takes. */
export const beat = (m: Mood) => 60 / STYLES[m].bpm;

/* ---------- The players ---------- */
type Ctx = BaseAudioContext;
/** Plays the composer's notes on simple synthetic instruments. */
export class Band {
  readonly out: GainNode; private bus: BiquadFilterNode; private wet: GainNode; private noise: AudioBuffer;
  constructor(private ctx: Ctx, to: AudioNode) {
    this.out = ctx.createGain(); this.bus = ctx.createBiquadFilter(); this.bus.type = 'lowpass'; this.bus.frequency.value = 16000; const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4; const trim = ctx.createGain(); trim.gain.value = 0.62; this.bus.connect(comp); comp.connect(trim); trim.connect(this.out); this.out.connect(to);
    // A short echo gives the room.
    const d = ctx.createDelay(1), fb = ctx.createGain(), lp = ctx.createBiquadFilter(); this.wet = ctx.createGain(); this.wet.gain.value = 0.35; d.delayTime.value = 0.31; fb.gain.value = 0.38; lp.type = 'lowpass'; lp.frequency.value = 2600; this.wet.connect(d); d.connect(lp); lp.connect(fb); fb.connect(d); lp.connect(this.bus);
    this.noise = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.5), ctx.sampleRate); const x = this.noise.getChannelData(0), r = dice(9); for (let i = 0; i < x.length; i++) x[i] = r() * 2 - 1;
  }
  /** Muffles the sound a little when it should stay in the background. */
  tone(force: number, t: number) { this.bus.frequency.setTargetAtTime(force > 0.5 ? 16000 : 1800, t, 0.25); }
  play(n: Note, t: number, spb: number) {
    const c = this.ctx, len = n.len * spb, g = c.createGain(); g.connect(this.bus);
    const env = (a: number, peak: number, end: number) => { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + a); g.gain.setValueAtTime(Math.max(0.0002, peak), Math.max(t + a, t + end - Math.min(end * 0.5, 0.4))); g.gain.exponentialRampToValueAtTime(0.0001, t + end); }, fall = (peak: number, end: number) => { g.gain.setValueAtTime(peak, t); g.gain.exponentialRampToValueAtTime(0.0001, t + end); };
    const osc = (type: OscillatorType, f: number, end: number, det = 0, to: AudioNode = g) => { const o = c.createOscillator(); o.type = type; o.frequency.value = f; o.detune.value = det; o.connect(to); o.start(t); o.stop(t + end + 0.05); return o; };
    const hiss = (type: BiquadFilterType, f: number, end: number, q = 0.7) => { const s = c.createBufferSource(), b = c.createBiquadFilter(); s.buffer = this.noise; b.type = type; b.frequency.value = f; b.Q.value = q; s.connect(b); b.connect(g); s.start(t, 0, Math.min(0.5, end + 0.02)); };
    const cut = (from: number, to: number, end: number, q = 1) => { const b = c.createBiquadFilter(); b.type = 'lowpass'; b.Q.value = q; b.frequency.setValueAtTime(from, t); b.frequency.exponentialRampToValueAtTime(to, t + end); b.connect(g); return b; };
    switch (n.v) {
      case 'kick': { fall(n.g * 0.95, 0.32); const o = osc('sine', 150, 0.32); o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(46, t + 0.11); break; }
      case 'snare': fall(n.g * 0.5, 0.2); hiss('bandpass', 1900, 0.2, 0.5); osc('triangle', 190, 0.12); break;
      case 'clap': fall(n.g * 0.55, 0.18); hiss('bandpass', 1500, 0.18, 0.9); break;
      case 'hat': fall(n.g * 0.5, 0.05); hiss('highpass', 8000, 0.05); break;
      case 'open': fall(n.g * 0.5, 0.2); hiss('highpass', 7000, 0.2); break;
      case 'shaker': env(0.03, n.g * 0.5, 0.1); hiss('highpass', 5000, 0.1); break;
      case 'bass': { env(0.006, n.g * 0.4, len); const b = cut(900, 260, len, 4); osc('sawtooth', n.f, len, 0, b); osc('square', n.f, len, 6, b); break; }
      case 'sub': env(0.012, n.g * 0.6, len); osc('sine', n.f, len); { const h = c.createGain(); h.gain.value = 0.14; h.connect(g); osc('triangle', n.f * 2, len, 0, h); } break;
      case 'stab': { env(0.006, n.g * 0.4, len); const b = cut(4200, 700, len, 1); osc('sawtooth', n.f, len, -8, b); osc('sawtooth', n.f, len, 8, b); g.connect(this.wet); break; }
      case 'pluck': { fall(n.g * 0.5, Math.max(0.25, len)); const b = cut(3800, 500, Math.max(0.2, len), 1); osc('triangle', n.f, len + 0.2, 0, b); osc('sawtooth', n.f, len + 0.2, 5, b); g.connect(this.wet); break; }
      case 'keys': { fall(n.g * 0.5, len + 0.3); osc('sine', n.f, len + 0.3); const h = c.createGain(); h.gain.setValueAtTime(0.35, t); h.gain.exponentialRampToValueAtTime(0.01, t + 0.5); h.connect(g); osc('sine', n.f * 4, 0.5, 3, h); g.connect(this.wet); break; }
      case 'pad': { env(Math.min(1.2, len * 0.3), n.g * 0.28, len + 0.6); const b = c.createBiquadFilter(); b.type = 'lowpass'; b.frequency.value = 1100; b.connect(g); osc('sawtooth', n.f, len + 0.6, -7, b); osc('sawtooth', n.f, len + 0.6, 7, b); g.connect(this.wet); break; }
      case 'bell': fall(n.g * 0.5, 1.8); osc('sine', n.f, 1.8); { const h = c.createGain(); h.gain.value = 0.22; h.connect(g); osc('sine', n.f * 2.76, 0.7, 0, h); } g.connect(this.wet); break;
    }
  }
}
/** Something that plays along with the workout. */
export interface Deck { start(): void; stop(): void; next(): void; volume(v: number, sec: number): void; mood(m: Mood, force: number): void; close(): void }
/** The band, kept a little ahead of the clock. A page in the background gets fewer turns, so it plans further ahead there. */
export class LiveBand implements Deck {
  private ctx?: AudioContext; private band?: Band; private timer?: ReturnType<typeof setInterval>; private at = 0; private n = 0; private seed = 1 + Math.floor(Math.random() * 1e6); private m: Mood = 'high'; private force = 1; private v = 0.5; private want?: Mood;
  start() {
    if (this.timer) return; const C = globalThis.AudioContext; if (!C) return;
    if (!this.ctx) { this.ctx = new C(); this.band = new Band(this.ctx, this.ctx.destination); }
    void this.ctx.resume().catch(() => {}); const b = this.band!.out.gain, t = this.ctx.currentTime; b.cancelScheduledValues(t); b.setValueAtTime(0.0001, t); b.setTargetAtTime(this.v, t, 0.3); this.at = Math.max(this.at, t + 0.08); this.timer = setInterval(() => this.plan(), 60); this.plan();
  }
  private plan() {
    const c = this.ctx!; if (c.state !== 'running') { if (this.at < c.currentTime) this.at = c.currentTime + 0.08; return; }
    if (this.at < c.currentTime - 0.05) this.at = c.currentTime + 0.05;
    while (this.at < c.currentTime + (globalThis.document?.hidden ? 3 : 0.4)) {
      if (this.want && this.want !== this.m) { this.m = this.want; this.n = 0; } const spb = beat(this.m); this.band!.tone(this.force, this.at);
      for (const x of bar(this.m, this.n, this.seed, this.force)) this.band!.play(x, this.at + x.at * spb, spb); this.at += 4 * spb; this.n++;
    }
  }
  stop() { clearInterval(this.timer); this.timer = undefined; const c = this.ctx; if (!c) return; this.band!.out.gain.setTargetAtTime(0.0001, c.currentTime, 0.12); setTimeout(() => { if (!this.timer) void c.suspend().catch(() => {}); }, 700); }
  next() { this.seed = 1 + Math.floor(Math.random() * 1e6); this.n = 0; }
  volume(v: number, sec: number) { this.v = v; if (this.ctx && this.timer) this.band!.out.gain.setTargetAtTime(Math.max(0.0001, v), this.ctx.currentTime, sec / 3); }
  mood(m: Mood, force: number) { this.want = m; this.force = force; if (!this.timer) this.m = m; }
  close() { this.stop(); const c = this.ctx; this.ctx = undefined; if (c) setTimeout(() => void c.close().catch(() => {}), 800); }
}
