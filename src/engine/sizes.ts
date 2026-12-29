// Body measurements taken with a tape, one record a day. Everything is stored in centimeters.
import type { Body } from './log.ts';

/** `d` is the day, YYYY-MM-DD. `c` holds centimeters by spot. The user's own spots start with "o:". */
export interface Size { d: string; c: Record<string, number> }
export type Len = 'in' | 'cm';
export const AREA = { torso: 'Neck and torso', arms: 'Arms', legs: 'Legs' } as const;
export interface Spot { id: string; name: string; area: keyof typeof AREA; /** Where the tape goes. */ how: string; /** openScale's name for the same place. */ x?: string }
const both = (id: string, name: string, area: Spot['area'], how: string): Spot[] => [{ id: `${id}L`, name: `Left ${name}`, area, how }, { id: `${id}R`, name: `Right ${name}`, area, how }];
export const SPOTS: Spot[] = [
  { id: 'neck', name: 'Neck', area: 'torso', how: 'Just below the Adam’s apple, or the middle of the neck', x: 'neck' }, { id: 'shoulders', name: 'Shoulders', area: 'torso', how: 'Around both shoulders at the widest point, arms down' }, { id: 'chest', name: 'Chest', area: 'torso', how: 'Around the fullest part, after a normal breath out', x: 'chest' }, { id: 'under', name: 'Under the bust', area: 'torso', how: 'Right below the chest, tape level' },
  { id: 'waist', name: 'Waist', area: 'torso', how: 'Halfway between the lowest rib and the top of the hip bone, after a normal breath out', x: 'waist' }, { id: 'belly', name: 'Belly', area: 'torso', how: 'Level with the navel, without pulling in' }, { id: 'hips', name: 'Hips', area: 'torso', how: 'Around the widest part of the buttocks, feet together', x: 'hips' },
  ...both('bi', 'biceps, flexed', 'arms', 'Elbow bent to 90° and flexed, at the highest point of the biceps'), ...both('tri', 'upper arm, relaxed (triceps)', 'arms', 'Arm hanging loose, halfway between shoulder and elbow'), ...both('fore', 'forearm', 'arms', 'The widest part, just below the elbow'), ...both('wrist', 'wrist', 'arms', 'Right above the wrist bone'),
  ...both('thigh', 'thigh, upper', 'legs', 'Just below the buttock, weight on both feet'), ...both('quad', 'quads, mid-thigh', 'legs', 'Halfway between the hip crease and the top of the kneecap'), ...both('calf', 'calf', 'legs', 'The widest part, standing'), ...both('ankle', 'ankle', 'legs', 'The narrowest part, above the ankle bone'),
];
const BY = new Map(SPOTS.map((s) => [s.id, s]));
export const spotName = (id: string) => (id.startsWith('o:') ? id.slice(2) : BY.get(id)?.name ?? id);
/** The key of a spot the user made up, or an empty string when the name does not work. */
export function ownSpot(name: string) { const n = name.replace(/\s+/g, ' ').trim().slice(0, 40); if (!n) return ''; const known = SPOTS.find((s) => s.name.toLowerCase() === n.toLowerCase()); return known ? known.id : `o:${n}`; }
const isSpot = (id: string) => BY.has(id) || /^o:.{1,40}$/.test(id);
export const LOW = 5, HIGH = 300;
/** Two decimals, so that a length typed in eighths of an inch reads back the same. */
export const toCm = (v: number, u: Len) => Math.round(v * (u === 'in' ? 2.54 : 1) * 100) / 100;
export const fromCm = (cm: number, u: Len) => (u === 'in' ? Math.round((cm / 2.54) * 100) / 100 : Math.round(cm * 10) / 10);
export const lenText = (cm: number, u: Len) => `${fromCm(cm, u)} ${u}`;
/** Reads "15.5", "15,5" and "15 1/2". */
export function readLen(t: string): number {
  const s = t.trim().replace(',', '.'), f = /^(?:(\d+)[ -]+)?(\d+)\/(\d+)$/.exec(s); if (f) return +f[3] ? (f[1] ? +f[1] : 0) + +f[2] / +f[3] : NaN;
  return /^\d*\.?\d+$|^\d+\.$/.test(s) ? parseFloat(s) : NaN;
}
/** Sane records only, newest first and one a day. */
export function readSizes(v: unknown): Size[] {
  const by = new Map<string, Size>();
  for (const x of Array.isArray(v) ? v : []) {
    if (!x || typeof x !== 'object' || !/^\d{4}-\d\d-\d\d$/.test(String(x.d)) || Number.isNaN(Date.parse(x.d)) || !x.c || typeof x.c !== 'object') continue;
    const c = Object.fromEntries(Object.entries(x.c as Record<string, unknown>).filter(([k, n]) => isSpot(k) && typeof n === 'number' && n >= LOW && n <= HIGH).slice(0, 80)) as Record<string, number>;
    if (Object.keys(c).length) by.set(x.d, { d: x.d, c });
  }
  return [...by.values()].sort((a, b) => (a.d < b.d ? 1 : -1)).slice(0, 2000);
}
/** Adds to a day. An undefined value takes that spot away, and a day without spots goes too. */
export function putSizes(l: Size[], d: string, c: Record<string, number | undefined>): Size[] {
  const now = { ...l.find((x) => x.d === d)?.c, ...c }; return readSizes([...l.filter((x) => x.d !== d), { d, c: now }]);
}
/** Where openScale's tape values go. It does not say which arm or leg was measured. */
const SCALE: [string, string][] = [...SPOTS.flatMap((s): [string, string][] => (s.x ? [[s.x, s.id]] : [])), ['biceps', 'o:Biceps'], ['thigh', 'o:Thigh']];
export interface Track { id: string; name: string; /** Oldest first. */ pts: { d: string; v: number }[] }
/** Every spot with readings, in body order and then the user's own. Tape values from openScale join in where the app has none for that day. */
export function tracks(l: Size[], body: Body[] = []): Track[] {
  const by = new Map<string, Map<string, number>>(), put = (id: string, d: string, v: number) => { const m = by.get(id) ?? new Map<string, number>(); if (!m.has(d)) m.set(d, v); by.set(id, m); };
  for (const x of l) for (const [k, v] of Object.entries(x.c)) put(k, x.d, v);
  const day = (at: string) => { const t = new Date(at); return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`; };
  for (const b of body) if (b.x) for (const [x, id] of SCALE) { const v = b.x[x]; if (v && v >= LOW && v <= HIGH) put(id, day(b.at), v); }
  const at = (id: string) => { const i = SPOTS.findIndex((s) => s.id === id); return i < 0 ? 999 : i; };
  return [...by].sort((a, b) => at(a[0]) - at(b[0]) || a[0].localeCompare(b[0])).map(([id, m]) => ({ id, name: spotName(id), pts: [...m].sort((a, b) => (a[0] < b[0] ? -1 : 1)).map(([d, v]) => ({ d, v })) }));
}
