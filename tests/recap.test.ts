import { describe, expect, it } from 'vitest';
import type { Entry, SetLog } from '../src/engine/log.ts';
import { cheer, compare, glow, numbers, observations, records, trained, weeksRunning } from '../src/engine/recap.ts';

const DAY = 864e5, now = +new Date(2026, 5, 17, 12), set = (r: number, v?: number): SetLog => ({ r, ...(v ? { v, u: 'lb' as const } : {}) });
const day = (back: number, v = 30, p: Partial<Entry> = {}): Entry => ({ at: new Date(now - back * DAY).toISOString(), title: 'Lift', focus: 'strength', minutes: 40, ex: [], lifts: {}, log: [{ id: 'bench-press', sets: [set(10, v), set(10, v)] }], ...p });
describe('after a workout', () => {
  it('counts sets for each muscle and lights the busiest most', () => { const t = trained(day(0).log); expect(t[0]).toEqual(['chest', 2]); const g = glow(t); expect(g.chest).toBe(1); for (const [, v] of Object.entries(g)) expect(v).toBeGreaterThanOrEqual(0.3); expect(glow([])).toEqual({}); expect(trained([{ id: 'gone', sets: [set(1)] }])).toEqual([]); });
  it('compares with the last one or the usual', () => { const h = [day(0, 40), day(2, 30), day(4, 20), day(1, 99, { focus: 'hiit' })]; const a = compare(h[0], h, 'last')!, b = compare(h[0], h, 'usual')!; expect(a.n).toBe(1); expect(b.n).toBe(2); const lb = (c: typeof a) => c.rows.find((r) => r.k === 'lb')!; expect(lb(a).was).toBe(numbers(h[1]).lb); expect(lb(b).was).toBe(Math.round((numbers(h[1]).lb! + numbers(h[2]).lb!) / 2)); expect(compare(h[2], h, 'last')).toBeNull(); });
  it('finds real records only', () => { const h = [day(0, 35), day(3, 30)]; expect(records(h[0], h)).toHaveLength(1); expect(records(day(0, 30), [day(3, 30)])).toEqual([]); expect(records(day(0, 35), [])).toEqual([]); expect(observations(h[0], h)[0]).toContain('New best'); });
  it('knows streaks and fitting words', () => { const h = [day(0), day(7), day(14), day(21)]; expect(weeksRunning(h[0], h)).toBe(4); expect(weeksRunning(day(0), [day(14)])).toBe(1); expect(cheer(day(0), [])).toContain('first workout'); expect(cheer(day(0, 30, { early: true }), h)).toMatch(/counts|bank/); expect(cheer(day(0), [day(20)])).toMatch(/back|break/); expect(observations(day(0), h).join(' ')).toContain('4 weeks in a row'); expect(observations(day(0), h).length).toBeLessThanOrEqual(5); });
});
