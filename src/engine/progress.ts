// What to do next time, from what the user just did. Double progression: reps climb first when the next weight is a big jump.
// Two good sessions in a row before adding weight follows the American College of Sports Medicine's 2009 position stand.
import type { Exercise } from '../data/exercises.ts';
import type { Goal } from './generate.ts';
import type { SetLog } from './log.ts';
import { inLb, step, type GearSet, type Lift } from './weights.ts';

export interface Did {
  /** What the app asked for: the weight shown and the reps or seconds in each set. */
  shown?: Lift; want?: number; sets: SetLog[];
  /** The working weight before this workout. It differs from `shown` in easy or heavy weeks. */
  base?: Lift; /** Reps already added on top of the plan. */ extra: number; /** Good sessions in a row. */ streak: number;
  /** 1 too light, 0 right, -1 too heavy. */ rate?: number; /** 0 easy to 3 all out, for the whole workout. */ effort?: number; goal?: Goal; gear: GearSet[]; /** The user's own pace of progress. */ rules?: typeof USUAL;
}
export interface Next { kind: 'up' | 'reps' | 'same' | 'down'; lift?: Lift; extra: number; streak: number; why: string }
const USUAL = { good: 2, jump: 11, by: 2, most: 6 };
const w = (l: Lift) => `${l.v} ${l.u}`;

export function advise(e: Exercise, d: Did): Next {
  const R = d.rules ?? USUAL, reps = d.sets.flatMap((s) => (s.r === undefined ? [] : [s.r])), low = reps.length ? Math.min(...reps) : undefined, want = d.want ?? low ?? 0;
  const top = d.sets.filter((s) => s.v).sort((a, b) => inLb(b.v!, b.u ?? 'lb') - inLb(a.v!, a.u ?? 'lb'))[0], real: Lift | undefined = top ? { v: top.v!, u: top.u ?? 'lb' } : d.shown;
  // An easy week does not lower the working weight, and lifting something else than shown changes it.
  const other = real && d.shown && Math.abs(inLb(real.v, real.u) - inLb(d.shown.v, d.shown.u)) > 0.05, base = other ? real : d.base ?? real;
  const same = (why: string, streak = d.streak): Next => ({ kind: 'same', lift: base, extra: d.extra, streak, why });
  const missed = low !== undefined && low < want - 1, over = low !== undefined && want > 0 && low >= want + 2;
  if (d.rate === -1 || (missed && d.rate !== 1)) {
    if (d.rate !== -1 && d.streak > 0) return same(`You did ${low} of ${want} reps. Try the same again.`, 0);
    if (d.extra > 0 && d.rate !== -1) return { kind: 'down', lift: base, extra: Math.max(0, d.extra - 2), streak: 0, why: `You did ${low} of ${want} reps, so take two off.` };
    const l = base && step(e, d.gear, base, -1); if (!base) return { kind: 'down', extra: Math.max(-4, d.extra - 2), streak: 0, why: `You did ${low} of ${want} reps, so take two off.` };
    return l && inLb(l.v, l.u) < inLb(base.v, base.u) ? { kind: 'down', lift: l, extra: 0, streak: 0, why: d.rate === -1 ? 'It felt too heavy.' : `You did ${low} of ${want} reps.` } : same('This is the lightest weight you own.', 0);
  }
  if (d.effort === 3 && d.rate !== 1) return same('You went all out, so repeat it before adding more.');
  const streak = d.streak + 1, now = d.rate === 1 || over || d.effort === 0;
  if (!now && streak < R.good) return same(R.good - streak === 1 ? 'One more session like this and it goes up.' : `${R.good - streak} more sessions like this and it goes up.`, streak);
  const why = d.rate === 1 ? 'It felt too light.' : over ? `You did ${low} reps when the plan was ${want}.` : d.effort === 0 ? 'The workout felt easy.' : R.good === 1 ? 'A good session.' : R.good === 2 ? 'Two good sessions in a row.' : `${R.good} good sessions in a row.`, more = (t = ''): Next => (d.goal?.r ? same('You are at your target reps.', 0) : d.extra + R.by > R.most ? same('You have added all the reps that help. Try a harder version of this move.', 0) : { kind: 'reps', lift: base, extra: d.extra + R.by, streak: 0, why: why + t });
  if (!base) return more();
  if (d.goal?.v && inLb(base.v, base.u) >= inLb(d.goal.v, d.goal.u ?? 'lb') * 0.995 && d.rate !== 1) return same(`You are at your target of ${d.goal.v} ${d.goal.u ?? 'lb'}.`, 0);
  const up = step(e, d.gear, base, 1), from = inLb(base.v, base.u), to = up ? inLb(up.v, up.u) : from;
  if (!up || to <= from) return more(' This is your heaviest weight.');
  if (to / from - 1 > R.jump / 100 && d.extra + R.by < R.most && !d.goal?.r) return more(` The next weight, ${w(up)}, is ${Math.round((to / from - 1) * 100)}% heavier, so add reps first.`);
  return { kind: 'up', lift: up, extra: 0, streak: 0, why };
}
