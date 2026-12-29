// Built-in music. Each style is a set of rules, played live by the device, so there is nothing to download and nothing to license.
import type { Focus, Segment, Workout } from './generate.ts';
import { GROOVES, type Groove, type GrooveId } from './grooves.ts';

export const MOODS = { high: 'High energy', urban: 'Urban', chill: 'Chill', relax: 'Relax', stretch: 'Stretching' } as const;
/** Styles by name. Their patterns are in grooves.ts. */
export const GENRES: Record<GrooveId, string> = { pop: 'Pop', euro: 'Europop', house: 'House', trance: 'Trance', techno: 'Techno', dnb: 'Drum and bass', dubstep: 'Dubstep', happy: 'Happy hardcore', hiphop: 'Modern hip-hop', school: 'Old school hip-hop', synth: 'Synthwave', epic: '80s epic', cine: 'Epic orchestral', chip: '8-bit', disco: 'Disco', funk: 'Funk', rock: 'Rock', metal: 'Power metal', latin: 'Latin', reggaeton: 'Reggaeton', reggae: 'Reggae', dancehall: 'Dancehall', afro: 'Afrobeat', tribal: 'Tribal drums', drumline: 'Drumline' };
/** How the settings group them. */
export const FAMILIES: [string, GrooveId[]][] = [['Dance and electronic', ['house', 'trance', 'techno', 'dnb', 'dubstep', 'happy', 'euro', 'disco']], ['Pop, rock and epic', ['pop', 'rock', 'metal', 'epic', 'synth', 'cine', 'chip']], ['Hip-hop and funk', ['hiphop', 'school', 'funk']], ['Latin, Caribbean and African', ['latin', 'reggaeton', 'reggae', 'dancehall', 'afro']], ['Drums only', ['tribal', 'drumline']]];
export const TUNES = { ...MOODS, ...GENRES };
type Vibe = keyof typeof MOODS;
export type Mood = keyof typeof TUNES;
const isGroove = (m: Mood): m is GrooveId => m in GENRES;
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
  return { from: one(x.from, ['off', 'built', 'mine', 'app'] as const, 'off'), mood: one(x.mood, ['auto', ...(Object.keys(TUNES) as Mood[])] as const, 'auto'), volume: typeof x.volume === 'number' && x.volume >= 0 && x.volume <= 1 ? x.volume : 0.5, calm: x.calm !== false, duck: x.duck !== false,
    lists: (Array.isArray(x.lists) ? x.lists : []).filter((l) => l && typeof l.url === 'string' && l.url.length < 600 && placeOf(l.url)).slice(0, 30).map((l) => ({ name: String(l.name || placeOf(l.url)).slice(0, 60), url: l.url })) };
}
const FITS: Record<Focus, Mood> = { hiit: 'high', cardio: 'high', lean: 'high', strength: 'urban', abs: 'urban', tempo: 'chill', mobility: 'stretch', recovery: 'relax' };
/** The style for this moment, and how full it sounds from 0 to 1. */
export function feel(m: Pick<Music, 'mood' | 'calm'>, w: Workout, s: Segment): { mood: Mood; force: number } {
  const kind = w.blocks[s.block]?.kind, gentle = w.focus === 'mobility' || w.focus === 'recovery', mood = m.mood !== 'auto' ? m.mood : kind === 'cool' && !gentle ? 'stretch' : kind === 'warm' && FITS[w.focus] === 'high' ? 'urban' : FITS[w.focus];
  return { mood, force: s.kind === 'rest' || s.kind === 'ready' || (kind === 'cool' && isGroove(mood)) ? (m.calm ? 0.35 : 0.8) : kind === 'warm' ? 0.7 : 1 };
}

/* ---------- The composer ---------- */
export type Voice = 'kick' | 'snare' | 'clap' | 'hat' | 'open' | 'shaker' | 'bass' | 'sub' | 'stab' | 'pluck' | 'keys' | 'pad' | 'bell'
  | 'rim' | 'tom' | 'conga' | 'tumba' | 'crash' | 'ride' | 'reese' | 'piano' | 'organ' | 'skank' | 'brass' | 'strings' | 'lead' | 'guitar' | 'fuzz'
  | 'floor' | 'march' | 'gate' | 'cow' | 'boom' | 'bit' | 'bitbass' | 'wobble';
/** `at` and `len` are beats into the bar. */
export interface Note { v: Voice; at: number; len: number; /** Hertz. */ f: number; g: number }
interface Style { bpm: number; /** Half steps above A. */ root: number; swing: number; chords: number[][][] }
const m7 = [0, 3, 7, 10], M7 = [0, 4, 7, 11], m9 = [0, 3, 7, 10, 14], up = (r: number, c: number[]) => c.map((x) => x + r);
export const STYLES: Record<Vibe, Style> = {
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
  if (isGroove(mood)) return groove(GROOVES[mood], n, seed, force);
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
const DRUMS = new Set<Voice>(['kick', 'snare', 'clap', 'open', 'tom', 'crash', 'ride', 'floor', 'march', 'gate']);
/** One bar from a table of patterns, in parts of eight bars like the others. */
function groove(st: Groove, n: number, seed: number, force: number): Note[] {
  const part = Math.floor(n / 8), at = n % 8, P = dice(seed * 7919 + part * 104729 + 1), R = dice(seed * 31 + n * 977 + 5), out: Note[] = [], prog = st.chords[Math.floor(P() * st.chords.length)], shift = [0, 0, 2, -2, 5][Math.floor(dice(seed + Math.floor(part / 4) * 13)() * 5)], root = st.root + shift, chord = prog[at % prog.length], next = prog[(at + 1) % prog.length], full = force > 0.5;
  // Now and then the drums and bass leave for four bars and come back with a roll.
  const down = !!st.drop && full && part % 4 === 3 && at < 4, roll = full && (at === 7 || (down && at === 3)), quiet = full ? 1 : 0.6;
  const add = (v: Voice, i: number, len: number, semi: number, g: number) => out.push({ v, at: i / 4 + (i % 2 ? st.swing : 0), len, f: hz(semi), g: Math.max(0.02, Math.min(1, g * st.vol * (0.94 + R() * 0.12))) });
  const pick = (l: string[]) => { const p = l[Math.floor(P() * l.length)]; return p.length > 16 ? p.slice((n % 2) * 16, (n % 2) * 16 + 16) : p; }, held = (p: string, i: number) => { let k = 1; while (p[i + k] === '-') k++; return k / 4; }, low = (x: number) => { let s = x + root - 24; while (s < -26) s += 12; while (s > -12) s -= 12; return s; };
  if (full && at === 0 && (st.fill === 'tom' || st.drop)) add('crash', 0, 1, 0, 0.35);
  for (const [v, ...l] of st.drums) { const p = pick(l); if (!full && st.comp.length && DRUMS.has(v) && !(v === 'kick' && p[0] !== '.')) continue; if (down && v !== 'hat' && v !== 'shaker') continue; for (let i = 0; i < (roll && DRUMS.has(v) ? 12 : 16); i++) if (p[i] !== '.' && (full || v !== 'kick' || i === 0)) add(v, i, 0.25, 0, (+p[i] / 9) * quiet); }
  if (roll) for (let i = 0; i < (st.fill === 'conga' ? 4 : 8); i++) { const t = st.fill === 'conga' ? 12 + i : 12 + i / 2; if (st.fill === 'tom') { if (Number.isInteger(t)) add('tom', t, 0.3, -9 - i * 1.5, 0.75); } else add(st.fill, t, 0.2, 0, 0.3 + i * 0.05); }
  const [bv, bg, ...bl] = st.bass, bp = pick(bl); if (!down) for (let i = 0; i < 16; i++) { const c = bp[i], s = c === 'r' ? chord[0] : c === 't' ? chord[1] : c === 'f' ? chord[0] + 7 : c === 'o' ? chord[0] : c === 'n' ? next[0] : null; if (s !== null) add(bv, i, held(bp, i) * 0.92, low(s) + (c === 'o' ? 12 : 0), bg * quiet); }
  // Chords stay close together instead of jumping up and down the keyboard.
  const near = chord.map((c) => (c > 9 ? c - 12 : c)); for (const [v, g, ...l] of st.comp) { const p = pick(l); for (let i = 0; i < 16; i++) if (p[i] >= '1' && p[i] <= '9') for (const c of v === 'guitar' ? [chord[0], chord[0] + 7, chord[0] + 12] : near) add(v, i, held(p, i), root + c - (v === 'guitar' ? 12 : 0), (g * +p[i]) / 9 * (chord.length > 3 && v !== 'guitar' ? 0.8 : 1) * quiet); }
  if (st.pad) for (const c of near) add('pad', 0, 4, root + c, 0.25 * st.pad * (down ? 1.5 : 1));
  if (st.lead) { const [v, g, ...l] = st.lead, p = pick(l), own = dice(seed * 17 + part * 53 + 3), tune = Array.from({ length: 32 }, () => Math.floor(own() * 5)); if (full) for (let i = 0; i < 16; i++) { const c = p[i], k = c === '?' ? tune[(n % 2) * 16 + i] : c >= '0' && c <= '6' ? +c : -1; if (k >= 0) add(v, i, held(p, i), root + (v === 'fuzz' ? 0 : 12) + chord[k % chord.length] - (chord[k % chord.length] > 11 ? 12 : 0) + (k >= chord.length ? 12 : 0), g); } }
  return out;
}
/** Seconds a beat takes. */
export const beat = (m: Mood) => 60 / (isGroove(m) ? GROOVES[m] : STYLES[m]).bpm;

/* ---------- The players ---------- */
type Ctx = BaseAudioContext;
/** Plays the composer's notes on simple synthetic instruments. */
export class Band {
  readonly out: GainNode; private bus: BiquadFilterNode; private wet: GainNode; private amp: WaveShaperNode; private noise: AudioBuffer;
  constructor(private ctx: Ctx, to: AudioNode) {
    this.out = ctx.createGain(); this.bus = ctx.createBiquadFilter(); this.bus.type = 'lowpass'; this.bus.frequency.value = 16000; const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4; const trim = ctx.createGain(); trim.gain.value = 0.62; this.bus.connect(comp); comp.connect(trim); trim.connect(this.out); this.out.connect(to);
    // A short echo gives the room.
    const d = ctx.createDelay(1), fb = ctx.createGain(), lp = ctx.createBiquadFilter(); this.wet = ctx.createGain(); this.wet.gain.value = 0.35; d.delayTime.value = 0.31; fb.gain.value = 0.38; lp.type = 'lowpass'; lp.frequency.value = 2600; this.wet.connect(d); d.connect(lp); lp.connect(fb); fb.connect(d); lp.connect(this.bus);
    // Guitars share one amplifier: the notes of a chord have to meet before they distort. The filters after it are the speaker.
    this.amp = ctx.createWaveShaper(); this.amp.curve = Float32Array.from({ length: 1025 }, (_, i) => Math.tanh((i / 512 - 1) * 7)); this.amp.oversample = '2x'; const hp = ctx.createBiquadFilter(), sp = ctx.createBiquadFilter(), vol = ctx.createGain(); hp.type = 'highpass'; hp.frequency.value = 100; sp.type = 'lowpass'; sp.frequency.value = 3600; vol.gain.value = 0.2; this.amp.connect(hp); hp.connect(sp); sp.connect(vol); vol.connect(this.bus);
    this.noise = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.5), ctx.sampleRate); const x = this.noise.getChannelData(0), r = dice(9); for (let i = 0; i < x.length; i++) x[i] = r() * 2 - 1;
  }
  /** Muffles the sound a little when it should stay in the background. */
  tone(force: number, t: number) { this.bus.frequency.setTargetAtTime(force > 0.5 ? 16000 : 1800, t, 0.25); }
  play(n: Note, t: number, spb: number) {
    const c = this.ctx, len = n.len * spb, g = c.createGain(); g.connect(n.v === 'guitar' || n.v === 'fuzz' ? this.amp : this.bus);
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
      case 'rim': fall(n.g * 0.45, 0.07); hiss('bandpass', 2400, 0.04, 3); osc('triangle', 1650, 0.06); osc('sine', 820, 0.06); break;
      case 'tom': { fall(n.g * 0.8, 0.34); const o = osc('sine', n.f, 0.34); o.frequency.setValueAtTime(n.f * 1.6, t); o.frequency.exponentialRampToValueAtTime(n.f * 0.8, t + 0.2); break; }
      case 'floor': { fall(n.g * 0.95, 0.45); const o = osc('sine', 88, 0.45); o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(74, t + 0.12); hiss('lowpass', 700, 0.03); break; }
      case 'march': fall(n.g * 0.5, 0.05 + n.g * 0.09); hiss('highpass', 1800, 0.14); osc('triangle', 260, 0.05); break;
      case 'gate': g.gain.setValueAtTime(n.g * 0.5, t); g.gain.setTargetAtTime(n.g * 0.28, t + 0.02, 0.03); g.gain.setValueAtTime(n.g * 0.28, t + 0.24); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.28); hiss('bandpass', 1500, 0.28, 0.4); osc('triangle', 180, 0.14); break;
      case 'cow': { fall(n.g * 0.28, 0.16); const b = c.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = 900; b.connect(g); osc('square', 562, 0.16, 0, b); osc('square', 845, 0.16, 0, b); break; }
      case 'conga': case 'tumba': { const f = n.v === 'conga' ? 330 : 205, end = n.v === 'conga' ? 0.16 : 0.26; fall(n.g * 0.5, end); const o = osc('sine', f, end); o.frequency.setValueAtTime(f * 1.25, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.03); hiss('bandpass', 1500, 0.02, 1); break; }
      case 'crash': fall(n.g * 0.5, 1.6); hiss('highpass', 5200, 0.48); break;
      case 'ride': fall(n.g * 0.3, 0.4); hiss('highpass', 9000, 0.3); osc('square', 5300, 0.2); break;
      case 'reese': { env(0.01, n.g * 0.4, len); const b = cut(700, 240, len, 2); osc('sawtooth', n.f, len, -14, b); osc('sawtooth', n.f, len, 14, b); osc('sine', n.f, len); break; }
      case 'boom': { const e = len + 0.12; env(0.005, n.g * 0.62, e); const o = osc('sine', n.f, e); o.frequency.setValueAtTime(n.f * 2, t); o.frequency.exponentialRampToValueAtTime(n.f, t + 0.05); const h = c.createGain(); h.gain.value = 0.16; h.connect(g); osc('triangle', n.f * 2, e, 0, h); break; }
      case 'wobble': { env(0.01, n.g * 0.42, len); const b = c.createBiquadFilter(), l = c.createOscillator(), d = c.createGain(); b.type = 'lowpass'; b.Q.value = 6; b.frequency.value = 700; b.connect(g); l.frequency.value = [1, 2, 1.5, 3][Math.round(n.at * 4 + n.f) % 4] / spb; d.gain.value = 560; l.connect(d); d.connect(b.frequency); l.start(t); l.stop(t + len + 0.05); osc('sawtooth', n.f * 2, len, -10, b); osc('square', n.f, len, 8, b); osc('sine', n.f, len); break; }
      case 'bit': env(0.003, n.g * 0.26, Math.max(0.06, len * 0.85)); osc('square', n.f, len); break;
      case 'bitbass': env(0.003, n.g * 0.6, Math.max(0.06, len * 0.85)); osc('triangle', n.f * 2, len); break;
      case 'piano': { fall(n.g * 0.5, Math.max(0.5, len + 0.3)); const b = cut(5000, 700, 0.5, 0.7); osc('triangle', n.f, 0.8, 0, b); osc('sawtooth', n.f, 0.5, 3, b); osc('sine', n.f * 2, 0.5, -3, b); g.connect(this.wet); break; }
      case 'organ': { env(0.008, n.g * 0.3, Math.max(0.12, len)); const e = Math.max(0.12, len); osc('sine', n.f, e); osc('sine', n.f * 2, e, 2); osc('sine', n.f * 3, e, -2); break; }
      case 'skank': { fall(n.g * 0.5, 0.11); const b = c.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = 1500; b.Q.value = 0.6; b.connect(g); osc('sawtooth', n.f * 2, 0.11, 0, b); osc('square', n.f, 0.11, 4, b); g.connect(this.wet); break; }
      case 'brass': { env(0.03, n.g * 0.36, Math.max(0.16, len)); const e = Math.max(0.16, len), b = cut(3200, 1200, e, 1); osc('sawtooth', n.f * 2, e, -5, b); osc('sawtooth', n.f, e, 5, b); g.connect(this.wet); break; }
      case 'strings': { env(Math.min(0.18, len * 0.4), n.g * 0.3, len + 0.15); const b = c.createBiquadFilter(); b.type = 'lowpass'; b.frequency.value = 3000; b.connect(g); osc('sawtooth', n.f * 2, len + 0.15, -9, b); osc('sawtooth', n.f * 2, len + 0.15, 9, b); g.connect(this.wet); break; }
      case 'lead': { env(0.008, n.g * 0.3, Math.max(0.1, len * 0.9)); const e = Math.max(0.1, len * 0.9), b = cut(5200, 2000, e, 0.8); for (const d of [-14, 0, 14]) osc('sawtooth', n.f * 2, e, d, b); g.connect(this.wet); break; }
      case 'guitar': case 'fuzz': env(0.004, n.g * 0.3, Math.max(0.1, len * 0.95)); osc('sawtooth', n.f, len, -4); osc('sawtooth', n.f, len, 4); break;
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
