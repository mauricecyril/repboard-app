// Time under tension: how long the lowering, the pause and the lifting take in every rep.
// Presets follow NASM's tempo guide and the 2021 review by Wilk, Zajac and Tufano. See docs/training.md.
import { cycle, poseAt } from '../coach/pose.ts';
import type { Exercise } from '../data/exercises.ts';

/** Seconds. Written in the usual order: lowering, pause at the bottom, lifting, pause at the top. */
export interface Tempo { down: number; hold: number; up: number; top: number }
export const TEMPOS = {
  muscle: { name: 'Build muscle', t: [3, 1, 2, 0], why: 'The usual muscle-building tempo. Eight reps take 48 seconds.' },
  strong: { name: 'Get stronger', t: [2, 1, 1, 0], why: 'Lower under control, then lift fast. Leaves room for heavier weights.' },
  first: { name: 'Learn the move', t: [2, 0, 2, 0], why: 'Even and steady, for beginners.' },
  slow: { name: 'Slow lowering', t: [5, 0, 1, 0], why: 'Most of the work is on the way down. Expect sore muscles at first.' },
  pause: { name: 'Long pause', t: [3, 3, 1, 0], why: 'Holds the hardest position, so there is no bounce.' },
  control: { name: 'Control', t: [3, 3, 3, 0], why: 'Slow in every phase, with light weights. Good for coming back.' },
} as const satisfies Record<string, { name: string; t: readonly [number, number, number, number]; why: string }>;
export type TempoId = keyof typeof TEMPOS;
const of = (t: readonly number[]): Tempo => ({ down: t[0], hold: t[1], up: t[2], top: t[3] });
export const tempoOf = (id: TempoId) => of(TEMPOS[id].t);
export const NORMAL = tempoOf('muscle');
export const MOST = 30;
const tidy = (v: unknown, lo: number, or: number) => { const n = Number(v); return v !== null && v !== '' && Number.isFinite(n) ? Math.max(lo, Math.min(MOST, Math.round(n * 100) / 100)) : or; };
/** Keeps every phase within reach. Moving phases need at least a fifth of a second. */
export const readTempo = (t: Partial<Tempo> | null | undefined, or: Tempo = NORMAL): Tempo => ({ down: tidy(t?.down, 0.2, or.down), hold: tidy(t?.hold, 0, or.hold), up: tidy(t?.up, 0.2, or.up), top: tidy(t?.top, 0, or.top) });
export const total = (t: Tempo) => Math.round((t.down + t.hold + t.up + t.top) * 100) / 100;
export const same = (a: Tempo, b: Tempo) => a.down === b.down && a.hold === b.hold && a.up === b.up && a.top === b.top;
/** 3-1-2-0 */
export const code = (t: Tempo) => [t.down, t.hold, t.up, t.top].join('-');
/** Slow reps need less weight. A rep at everyday speed takes about three seconds. */
export const lighten = (t: Tempo) => Math.max(0.6, Math.min(1, 1 - 0.035 * (total(t) - 3.5)));

export type Phase = 'down' | 'hold' | 'up' | 'top';
export const SAY: Record<Phase, string> = { down: 'Lower', hold: 'Pause', up: 'Lift', top: 'Hold' };
interface Leg { dir: 'down' | 'up'; d: number; from: number }
const cache = new Map<string, Leg[][] | null>();
/** Moves that only work fast, or that have no lowering and lifting. */
const NOT = new Set('muscle-up muscle-up-slow ring-muscle-up toes-to-bar hanging-wipers skin-cat clap-pushup typewriter front-raise-lever hollow-rock seat-twist seat-chop seat-circle seat-knee seat-cat seat-side toe-tap quad-side-bend pelvic-floor assist-twist assist-chop assist-rock assist-raise assist-bend assist-push assist-pull lean-hand step-jump step-climber band-thruster band-chop band-seat-chop band-dead-bug chair-knee chair-step woodchop halo windmill get-up inchworm man-maker burpee squat-thrust high-pull kb-high-pull bb-clean kb-clean kb-clean-press clean-press snatch push-press bb-push-press swing one-arm-swing squat-pulse calf-pulse belt-pulse split-pulse wipers russian-twist lm-twist flutter bicycle swimmer snow-angel plank-walkup plank-drag ball-stir bear-crawl shoulder-tap seated-tuck heel-tap dog-cobra hindu-pushup suitcase-march goblet-march overhead-march belt-march renegade-row lunge-twist dead-bug wt-dead-bug bird-dog slow-climber cross-climber dome-climber gym-kickback leg-swing donkey-kick fire-hydrant standing-crunch'.split(' '));
const BY_NAME = new Set(['belt-squat', 'belt-calf', 'ball-tuck', 'prone-pulldown']);
/** The body or the weight going down is the lowering phase. Pulling a cable down is the opposite, so those go by name. */
function legs(e: Exercise): Leg[][] | null {
  if (cache.has(e.id)) return cache.get(e.id)!;
  const c = cycle(e.frames), at = (t: number) => { const s = poseAt(e.frames, t === c ? 0 : t).solved, hands = (s.gripL.y + s.gripR.y) / 2, one = e.db === 'one' ? s.gripL.y : hands; return e.db || e.bb || e.plates ? one : Object.values(s.pos).reduce((a, p) => a + p.y, 0) / 18; };
  let out: Leg[][] | null = null, t = 0;
  if (!e.of && !e.hold && !e.impact && e.pattern !== 'cardio' && e.pattern !== 'mobility' && !e.tags.includes('pow') && !NOT.has(e.id)) {
    const n = e.frames.length, all: Leg[] = [];
    for (let i = 1; i <= n; i++) {
      const f = e.frames[i % n], from = t, a = at(t); t = Math.min(c, t + f.d); const b = i === n ? at(0) : at(t);
      const named = /^(Lower|Return|Open|Hinge|Reach|Forward|Hips up|Roll out|Back)/.test(f.label ?? ''); all.push({ dir: (BY_NAME.has(e.id) || e.station || e.rig === 'wheel' || e.rig === 'straps' || e.rig === 'rings' && e.on ? named : b < a) ? 'down' : 'up', d: f.d, from });
    }
    const k = n / e.repsPerCycle; out = Number.isInteger(k) && k >= 2 ? Array.from({ length: e.repsPerCycle }, (_, r) => all.slice(r * k, (r + 1) * k)) : null;
    if (out?.some((l) => !l.some((x) => x.dir === 'down') || !l.some((x) => x.dir === 'up'))) out = null;
  }
  cache.set(e.id, out); return out;
}
export const canTempo = (e: Exercise) => !!legs(e);
/** The phases of one rep in the order this move does them. */
export interface Step { phase: Phase; sec: number; /** Animation seconds at the start and end. */ a: number; b: number }
export function steps(e: Exercise, t: Tempo, rep = 0): Step[] {
  const l = legs(e)?.[rep % e.repsPerCycle]; if (!l) return [];
  const turns = (to: 'down' | 'up') => l.filter((x, i) => x.dir === to && l[(i + 1) % l.length].dir !== to).length, sum = (dir: 'down' | 'up') => l.reduce((a, x) => a + (x.dir === dir ? x.d : 0), 0), out: Step[] = [], base = l[0].from;
  l.forEach((x, i) => {
    out.push({ phase: x.dir, sec: (t[x.dir] * x.d) / sum(x.dir), a: x.from - base, b: x.from - base + x.d });
    if (l[(i + 1) % l.length].dir !== x.dir) { const p: Phase = x.dir === 'down' ? 'hold' : 'top', sec = t[p] / turns(x.dir); if (sec > 0) out.push({ phase: p, sec, a: x.from - base + x.d, b: x.from - base + x.d }); }
  });
  return out;
}
/** Where a rep stands `sec` seconds in. */
export function phaseAt(e: Exercise, t: Tempo, sec: number, rep = 0) {
  const l = steps(e, t, rep); let at = 0;
  for (const [i, s] of l.entries()) { if (sec < at + s.sec || i === l.length - 1) { const q = Math.max(0, Math.min(1, (sec - at) / s.sec)); return { phase: s.phase, left: Math.max(0, at + s.sec - sec), sec: s.sec, q, anim: s.a + (s.b - s.a) * q, i }; } at += s.sec; }
  return null;
}

/** How far a rep has been lifted, 0 to 1, from the animation. Null for moves without a clear way up and down. */
export function height(e: Exercise, anim: number): number | null {
  const all = legs(e); if (!all) return null; const one = cycle(e.frames) / e.repsPerCycle, r = Math.floor(anim / one + 1e-6), l = all[r % all.length], base = l[0].from; let t = Math.max(0, anim - r * one), i = 0;
  while (i < l.length - 1 && t >= l[i].from - base + l[i].d) i++;
  // Two lifting steps in a row, such as a curl and then a press, count as one way up.
  let a = i, b = i; while (a > 0 && l[a - 1].dir === l[i].dir) a--; while (b < l.length - 1 && l[b + 1].dir === l[i].dir) b++;
  const len = l[b].from + l[b].d - l[a].from; t -= l[a].from - base; const q = Math.max(0, Math.min(1, t / len)); return l[i].dir === 'up' ? q : 1 - q;
}
/** What shows the pace of each rep. */
export interface Pace { style: 'bar' | 'circle' | 'both' | 'off'; /** Fill once a rep, or fill on the way up and empty on the way down. */ fill: 'rep' | 'lift'; size: 's' | 'm' | 'l'; /** A soft tick at each part of the rep. */ tick: boolean }
export const PACE: Pace = { style: 'bar', fill: 'rep', size: 'm', tick: false };
export const readPace = (p?: Partial<Pace>): Pace => ({ style: (['bar', 'circle', 'both', 'off'] as const).find((x) => x === p?.style) ?? 'bar', fill: p?.fill === 'lift' ? 'lift' : 'rep', size: p?.size === 's' || p?.size === 'l' ? p.size : 'm', tick: p?.tick === true });
