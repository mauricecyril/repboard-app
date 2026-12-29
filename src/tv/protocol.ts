import { readMusic, type Music } from '../engine/music.ts';
import { decode, encode, type Figure } from '../coach/figure.ts';
import { BY_ID } from '../data/exercises.ts';
import type { Block, Focus, Segment, Workout } from '../engine/generate.ts';
import { BEEPS, BUZZERS, CUES, type Beep, type Buzzer, type Cue } from '../engine/audio.ts';
import { readPace, readTempo, type Pace } from '../engine/tempo.ts';
import type { ClipRef, Hype } from '../engine/hype.ts';
import { AREAS, FOCUS, ZONES } from '../engine/generate.ts';
import { readZones } from '../engine/pro.ts';
import type { Live } from '../pulse.ts';
import type { Status } from '../engine/player.ts';

export const LOOKS = ['classic', 'safe', 'night'] as const;
export type Look = (typeof LOOKS)[number];
export const NAMESPACE = 'urn:x-cast:app.repboard';
export interface ShowOptions { figure: Figure; look: Look; buzzer: Buzzer; beep?: Beep; cues?: Partial<Record<Cue, string>>; hype?: Hype; clips?: ClipRef[]; count: number; sound: boolean; voice: boolean; volume: number; /** How the pace of each rep is shown. */ pace?: Pace; /** Heart rate zones, voice speed and camera sway from the advanced settings. */ zones?: number[]; rate?: number; turn?: number; /** Seconds each form tip stays on the board. 0 hides them. */ tips?: number; /** Music the screen plays by itself. */ music?: Music;
  /** What the user did last time, by exercise, ready to show. */
  past?: Record<string, string> }
export type ToTv = { t: 'load'; workout: Workout; opt: ShowOptions; at?: Status } | { t: 'cmd'; c: 'toggle' | 'next' | 'prev' | 'add' | 'part' | 'stop' } | { t: 'clip'; id: string; i: number; n: number; d: string } | { t: 'hello' } | { t: 'music'; m: Music } | { t: 'pulse'; p: Live[] };
export type FromTv = { t: 'status'; id: string; s: Status } | { t: 'idle' } | { t: 'need'; ids: string[] };

const num = (v: unknown, lo: number, hi: number) => (typeof v === 'number' && Number.isFinite(v) && v >= lo && v <= hi ? v : undefined);
const str = (v: unknown, n = 80) => (typeof v === 'string' ? v.slice(0, n) : '');
const oneOf = <T extends string>(v: unknown, l: readonly T[]) => (l.includes(v as T) ? (v as T) : undefined);

const clipId = (v: unknown) => (typeof v === 'string' && /^[a-z0-9]{4,12}$/.test(v) ? v : undefined);
function sounds(o: Partial<ShowOptions>): Pick<ShowOptions, 'cues' | 'hype' | 'clips'> {
  const cues: Partial<Record<Cue, string>> = {}, h = o.hype; for (const k of Object.keys(CUES) as Cue[]) { const id = clipId(o.cues?.[k]); if (id) cues[k] = id; }
  return { cues, hype: h && typeof h === 'object' ? { form: h.form === true, cheer: h.cheer === true, from: oneOf(h.from, ['voice', 'mine', 'both'] as const) ?? 'both', often: h.often === 1 || h.often === 3 ? h.often : 2 } : undefined, clips: Array.isArray(o.clips) ? o.clips.slice(0, 60).flatMap((c) => { const id = clipId(c?.id), sec = num(c?.sec, 0, 31); return id && sec !== undefined ? [{ id, sec, when: oneOf(c.when, ['work', 'rest', 'end'] as const) ?? 'work' }] : []; }) : undefined };
}
/** Every sound of the user's own that a workout can play. */
export const soundIds = (o: ShowOptions) => [...new Set([...Object.values(o.cues ?? {}), ...(o.hype?.cheer && o.hype.from !== 'voice' ? (o.clips ?? []).map((c) => c.id) : [])])];
/** Anything on the network can reach the TV, so a workout is rebuilt field by field before it is shown. */
export function readWorkout(v: unknown): Workout | null {
  const w = v as Partial<Workout> | null;
  if (!w || typeof w !== 'object' || !Array.isArray(w.segments) || !Array.isArray(w.blocks) || !w.segments.length || w.segments.length > 600 || w.blocks.length > 60) return null;
  const blocks: Block[] = w.blocks.map((b) => ({ name: str(b?.name, 40), detail: str(b?.detail), kind: oneOf(b?.kind, ['warm', 'main', 'cool'] as const) ?? 'main' }));
  const segments: Segment[] = [];
  for (const s of w.segments as Partial<Segment>[]) {
    const kind = oneOf(s?.kind, ['ready', 'warm', 'work', 'rest', 'cool'] as const), sec = num(s?.sec, 1, 3600), block = num(s?.block, 0, blocks.length - 1);
    if (!kind || sec === undefined || block === undefined || (s.ex !== undefined && !Object.prototype.hasOwnProperty.call(BY_ID, s.ex))) return null;
    segments.push({
      kind, sec, block, ex: s.ex, zone: oneOf(s.zone, Object.keys(ZONES) as (keyof typeof ZONES)[]), reps: num(s.reps, 1, 1000), repSec: num(s.repSec, 0.05, 600), goal: oneOf(s.goal, ['required', 'optional', 'hold', 'time'] as const),
      split: s.split === true, weight: num(s.weight, 0, 1500), unit: oneOf(s.unit, ['lb', 'kg'] as const), tool: oneOf(s.tool, ['pb', 'db', 'kb', 'stack', 'rings', 'bb', 'plates', 'stand'] as const), plates: s.plates ? str(s.plates, 60) : undefined, seat: oneOf(s.seat, ['bench', 'incline', 'decline', 'chair', 'stool', 'wheel'] as const), side: s.side ? str(s.side, 24) : undefined, atMax: s.atMax === true, tempo: s.tempo && typeof s.tempo === 'object' ? readTempo(s.tempo) : undefined, most: s.most === true || undefined, round: num(s.round, 1, 99), rounds: num(s.rounds, 1, 99), station: num(s.station, 1, 99), stations: num(s.stations, 1, 99), note: s.note ? str(s.note) : undefined,
    });
  }
  return {
    id: str(w.id), title: str(w.title, 60), focus: oneOf(w.focus, Object.keys(FOCUS) as Focus[]) ?? 'hiit', area: oneOf(w.area, Object.keys(AREAS) as (keyof typeof AREAS)[]) ?? 'full', format: str(w.format, 40), why: str(w.why, 200),
    minutes: num(w.minutes, 1, 240) ?? 30, seed: num(w.seed, 0, 2 ** 32) ?? 0, blocks, segments,
  };
}
/** A TV only plays the built-in music. Songs and playlist links stay on the phone. */
export const forTv = (m: Music): Music => ({ ...m, from: m.from === 'built' ? 'built' : 'off', lists: [] });
export function readToTv(raw: unknown): ToTv | null {
  let m: Record<string, unknown>;
  try { m = (typeof raw === 'string' ? JSON.parse(raw) : raw) as Record<string, unknown>; } catch { return null; }
  if (!m || typeof m !== 'object') return null;
  if (m.t === 'hello') return { t: 'hello' };
  if (m.t === 'music') return { t: 'music', m: forTv(readMusic(m.m)) };
  if (m.t === 'cmd') { const c = oneOf(m.c, ['toggle', 'next', 'prev', 'add', 'part', 'stop'] as const); return c ? { t: 'cmd', c } : null; }
  if (m.t === 'pulse') return Array.isArray(m.p) ? { t: 'pulse', p: (m.p as Partial<Live>[]).slice(0, 8).map((x, i) => ({ id: str(x?.id, 20) || String(i), name: str(x?.name, 16), bpm: num(x?.bpm, 25, 250) ?? 0, max: num(x?.max, 100, 240) ?? 180 })) } : null;
  if (m.t === 'clip') { const id = clipId(m.id), n = num(m.n, 1, 45), i = num(m.i, 0, 44); return id && n && i !== undefined && Number.isInteger(i) && i < n && typeof m.d === 'string' && m.d.length <= 50000 ? { t: 'clip', id, i, n, d: m.d } : null; }
  if (m.t !== 'load') return null;
  const workout = readWorkout(m.workout); if (!workout) return null;
  const o = (m.opt ?? {}) as Partial<ShowOptions>, a = m.at as Partial<Status> | undefined;
  const at = a && num(a.i, 0, workout.segments.length - 1) !== undefined && num(a.left, 0, 3600) !== undefined ? { i: Math.floor(a.i!), left: a.left!, playing: a.playing === true, done: false } : undefined;
  return { t: 'load', workout, at, opt: { figure: encode(decode(o.figure)), look: oneOf(o.look, LOOKS) ?? 'classic', buzzer: oneOf(o.buzzer, Object.keys(BUZZERS) as Buzzer[]) ?? 'arena', beep: oneOf(o.beep, Object.keys(BEEPS) as Beep[]), ...sounds(o), count: num(o.count, 0, 10) ?? 3, sound: o.sound !== false, voice: o.voice === true, volume: num(o.volume, 0, 1) ?? 0.8, pace: readPace(o.pace), zones: o.zones ? readZones(o.zones) : undefined, rate: num(o.rate, 0.6, 1.8), turn: num(o.turn, 0, 45), tips: num(o.tips, 0, 30), music: o.music ? forTv(readMusic(o.music)) : undefined, past: o.past && typeof o.past === 'object' ? Object.fromEntries(Object.entries(o.past).filter(([k, v]) => Object.prototype.hasOwnProperty.call(BY_ID, k) && typeof v === 'string').slice(0, 200).map(([k, v]) => [k, v.slice(0, 140)])) : undefined } };
}
export function readFromTv(raw: unknown): FromTv | null {
  try { const m = (typeof raw === 'string' ? JSON.parse(raw) : raw) as FromTv; if (m?.t === 'idle') return m; if (m?.t === 'need' && Array.isArray(m.ids)) return { t: 'need', ids: m.ids.flatMap((x) => clipId(x) ?? []).slice(0, 70) }; if (m?.t === 'status' && typeof m.id === 'string' && m.s && typeof m.s === 'object') return m; } catch { /* ignore */ }
  return null;
}
