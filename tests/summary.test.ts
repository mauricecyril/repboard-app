import { describe, expect, it } from 'vitest';
import { afterTraining, chance, links, pearson, weekly } from '../src/engine/body.ts';
import { readCsv, type Body, type Entry } from '../src/engine/log.ts';
import { ALERTS, nudges, readAlerts, startOf } from '../src/engine/remind.ts';
import { before, headline, oneRep, rangeOf, summarize } from '../src/engine/summary.ts';
import { isoDay, type Plan } from '../src/engine/plan.ts';

const DAY = 864e5, now = new Date(2026, 5, 17, 12), none = { plan: null, plans: [], booked: [], body: [] as Body[] };
const day = (back: number, p: Partial<Entry> = {}): Entry => ({ at: new Date(+now - back * DAY).toISOString(), title: 'Lift', focus: 'strength', minutes: 40, ex: [], lifts: {}, log: [{ id: 'bench-press', sets: [1, 2, 3].map(() => ({ r: 10, v: 30, u: 'lb' as const })) }], ...p });
describe('summaries', () => {
  it('finds the right days', () => { expect(rangeOf('week', 0, now)).toEqual({ from: '2026-06-15', to: '2026-06-22' }); expect(rangeOf('month', 1, now)).toEqual({ from: '2026-05-01', to: '2026-06-01' }); expect(before({ from: '2026-05-01', to: '2026-06-01' }, 'month', '2026-06-17')).toEqual({ from: '2026-04-01', to: '2026-05-01' }); expect(before({ from: '2026-06-15', to: '2026-06-22' }, 'week', '2026-06-17')).toEqual({ from: '2026-06-08', to: '2026-06-11' }); });
  it('adds up and compares', () => { const s = summarize({ ...none, history: [day(1), day(2), day(9)] }, rangeOf('week', 0, now), 'week', isoDay(now)); expect(s.now.workouts).toBe(2); expect(s.now.minutes).toBe(80); expect(s.was.workouts).toBe(1); expect(s.bars).toHaveLength(7); expect(headline(s)).toContain('2 workouts, 80 minutes'); });
  it('splits any stretch without losing days', () => { for (const [from, to, n] of [['2026-01-10', '2026-06-17', 6], ['2026-05-06', '2026-06-17', 7]] as const) { const s = summarize({ ...none, history: [day(0), day(20), day(40)] }, { from, to: to }, 'own', isoDay(now)); expect(s.bars).toHaveLength(n); expect(s.bars[0].from).toBe(from); expect(s.bars[s.bars.length - 1].to).toBe(to); } });
  it('estimates strength only from sets that say something', () => { expect(oneRep({ r: 10, v: 30, u: 'lb' })).toBeCloseTo(40); expect(oneRep({ r: 20, v: 30, u: 'lb' })).toBe(0); });
  it('suggests what fits', () => { const t = (h: Entry[]) => summarize({ ...none, history: h }, { from: '2026-05-20', to: '2026-06-18' }, 'own', isoDay(now)).tips.map((x) => x.title); expect(t([])[0]).toBe('Start with something short'); expect(t([2, 5, 9, 12, 16, 19, 23].map((d) => day(d, { effort: 3 })))).toContain('Plan an easier week'); expect(t([2, 9, 16, 23].map((d) => day(d, { focus: 'cardio', log: [] })))).toContain('Add strength work'); });
});
describe('body composition', () => {
  it('reads what scales export', () => { const [b] = readCsv('DATETIME,WEIGHT,BODY_FAT,WATER,MUSCLE,LBM,BONE,VISCERAL_FAT,IMPEDANCE\n2026-06-01 07:00,80,20,55,42,64,3.2,8,512\n', 'kg'); expect(b).toMatchObject({ kg: 80, fat: 20, water: 55, muscle: 42, lean: 64, bone: 3.2, visc: 8, ohm: 512 }); });
  it('needs enough weeks, then finds a real link and not a made-up one', () => {
    const make = (tie: boolean, weeks: number) => { const h: Entry[] = [], body: Body[] = []; for (let w = weeks; w >= 0; w--) for (let k = 0; k < [1, 4, 2, 5, 3, 1, 5, 2][Math.floor(w / 2) % 8]; k++) h.push(day(w * 7 + k + 0.2)); for (let d = weeks * 7; d > 0; d -= 2) { const at = new Date(+now - d * DAY).toISOString(), lean = 60 + (tie ? h.filter((e) => e.at < at).length * 0.1 : Math.sin(d * 1.7) * 0.6 + d * 0.01); body.push({ at, kg: lean + 18, lean, src: 'x' }); } return links(body, h).find((l) => l.m === 'lean')!; };
    expect(make(true, 6).state).toBe('soon'); const real = make(true, 40); expect(real.state).toBe('clear'); expect(real.more).toBeGreaterThan(real.less); expect(make(false, 40).state).not.toBe('clear');
  });
  it('measures chance sensibly', () => { expect(pearson([1, 2, 3], [2, 4, 6])).toBeCloseTo(1); expect(chance([1, 2, 3, 4, 5, 6, 7, 8], [1, 2, 3, 4, 5, 6, 7, 8])).toBeLessThan(0.01); expect(chance([1, 2, 3, 4, 5, 6, 7, 8], [3, 1, 4, 1, 5, 2, 6, 1])).toBeGreaterThan(0.1); });
  it('takes one middle value a week and spots readings after training', () => { const body: Body[] = [], h: Entry[] = []; for (let w = 0; w < 8; w++) { h.push(day(w * 7 + 1)); body.push({ at: new Date(+now - (w * 7 + 1) * DAY + 36e5).toISOString(), kg: 80, ohm: 480, src: 'x' }, { at: new Date(+now - (w * 7 + 2) * DAY).toISOString(), kg: 80, ohm: 500, src: 'x' }, { at: new Date(+now - (w * 7 + 3) * DAY).toISOString(), kg: 80, ohm: 500, src: 'x' }); } expect(weekly(body, 'ohm').length).toBeLessThanOrEqual(9); expect(afterTraining(body, h)!.ohm).toBeLessThan(-10); });
});
describe('reminders', () => {
  const plan: Plan = { goal: 'balanced', days: [0, 2, 4], minutes: 30, seed: 3, start: '2026-06-15', done: {} }, a = { ...ALERTS, on: true, at: '18:00', late: true, week: true, month: true };
  it('covers planned days that are not done yet', () => { const l = nudges({ ...none, plan, history: [day(2)] }, a, '', now); expect(l[0].at).toBe(+new Date(2026, 5, 17, 18)); expect(l[0].title).toBe('Workout today'); expect(l[1].at).toBe(+new Date(2026, 5, 17, 20, 30)); expect(l.some((n) => n.title === 'Your week is ready')).toBe(true); const done = nudges({ ...none, plan, history: [day(0, { ref: '3:0-1' })] }, a, '', now); expect(done[0].at).toBeGreaterThan(+new Date(2026, 5, 18)); });
  it('stays quiet when it is off or there is no plan', () => { expect(nudges({ ...none, plan, history: [] }, { ...a, on: false }, '', now)).toEqual([]); expect(nudges({ ...none, history: [] }, a, '', now)).toEqual([]); });
});
describe('more reminders', () => {
  const now = new Date(2026, 5, 15, 7), s = { plan: null, plans: [], booked: [], history: [] };
  it('knows workout times by weekday and asks ahead', () => { const a = readAlerts({ on: true, at: '18:00', days: { 5: '08:30', 9: '01:00', 1: 'x' }, before: 30 }, ALERTS); expect(startOf(a, '2026-06-20')).toBe(510); expect(startOf(a, '2026-06-16')).toBe(1080); expect(a.days).toEqual({ 5: '08:30' }); expect(a.before).toBe(30); });
  it('sends the user\'s own and measuring reminders, even without a plan', () => { const l = nudges(s, { ...ALERTS, body: 'week', own: [{ id: '1', text: 'Drink water', at: '12:00', days: [0, 2] }] }, '', now); expect(l.filter((x) => x.title === 'Drink water')).toHaveLength(4); expect(l[0]).toMatchObject({ title: 'Time to measure', at: +new Date(2026, 5, 15, 8) }); });
  it('drops damaged ones', () => { expect(readAlerts({ own: [{ id: 'a', text: ' ', at: '12:00', days: [] }, null, { id: 'b', text: 'ok', at: '25:00', days: [1] }], before: 7, body: 3 }, ALERTS)).toEqual(ALERTS); });
});
