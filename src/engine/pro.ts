// Fine settings for people who want to dial everything in. Each one has the value Repboard used before it could be changed.
import { BY_ID } from '../data/exercises.ts';

export interface Pro {
  /** Good sessions in a row before a lift goes up. */ good: number;
  /** Percent. When the next weight is a bigger jump, reps go up first. */ jump: number;
  /** Reps added at a time, and at most. */ by: number; most: number;
  /** Where heart rate zones 2 to 5 start, in percent of the maximum. */ zones: number[];
  /** Speed of the spoken coaching. */ rate: number;
  /** How far the camera sways to each side, in degrees. */ turn: number;
  /** Moves that never appear in generated workouts. */ skip: string[];
}
export const PRO: Pro = { good: 2, jump: 11, by: 2, most: 6, zones: [60, 70, 80, 90], rate: 1.05, turn: 9, skip: [] };
/** Belongs to one device, so it does not travel with a profile. */
export interface Screen { quality: 'auto' | 'low' | 'high'; shadows: boolean; /** Frames a second. 0 follows the screen. */ fps: 0 | 30; /** How often a copy of everything is kept on this device. */ copies: 'day' | 'week' | 'off'; keep: number }
export const SCREEN: Screen = { quality: 'auto', shadows: true, fps: 0, copies: 'day', keep: 7 };

const num = (v: unknown, lo: number, hi: number, or: number, by = 1) => { const n = Number(v); return v !== null && v !== '' && typeof v !== 'object' && Number.isFinite(n) ? Math.round(Math.max(lo, Math.min(hi, n)) / by) * by : or; };
export function readZones(v: unknown): number[] {
  const z = Array.isArray(v) && v.length === 4 ? v.map((x, i) => num(x, 30, 99, PRO.zones[i])) : PRO.zones; return z.every((x, i) => !i || x > z[i - 1]) ? z : PRO.zones;
}
export function readPro(v: unknown): Pro {
  const p = (v && typeof v === 'object' ? v : {}) as Partial<Pro>;
  return { good: num(p.good, 1, 5, PRO.good), jump: num(p.jump, 3, 50, PRO.jump), by: num(p.by, 1, 5, PRO.by), most: num(p.most, 0, 20, PRO.most), zones: readZones(p.zones), rate: Math.round(num(p.rate, 0.6, 1.8, PRO.rate, 0.05) * 100) / 100, turn: num(p.turn, 0, 45, PRO.turn), skip: Array.isArray(p.skip) ? [...new Set(p.skip)].filter((x) => typeof x === 'string' && Object.prototype.hasOwnProperty.call(BY_ID, x)) : [] };
}
export function readScreen(v: unknown): Screen {
  const p = (v && typeof v === 'object' ? v : {}) as Partial<Screen>;
  return { quality: p.quality === 'low' || p.quality === 'high' ? p.quality : 'auto', shadows: p.shadows !== false, fps: p.fps === 30 ? 30 : 0, copies: p.copies === 'week' || p.copies === 'off' ? p.copies : 'day', keep: num(p.keep, 1, 30, SCREEN.keep) };
}
