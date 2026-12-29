import { describe, expect, it } from 'vitest';
import { backup, bodyCsv, csv, ics, journalCsv, readBackup, setsCsv } from '../src/engine/export.ts';
import { journal, monthGrid, reasons, refBooked, refOf, shiftMonth, tally, timeOn } from '../src/engine/journal.ts';
import type { Entry } from '../src/engine/log.ts';
import { fromIso, planDays, planEnd, type Length, type Plan } from '../src/engine/plan.ts';
import { generate } from '../src/engine/generate.ts';
import { get, removeEntry, everyone, restore, set } from '../src/store.ts';

const plan = (len?: Length, p: Partial<Plan> = {}): Plan => ({ goal: 'balanced', days: [0, 2, 4], minutes: 30, seed: 7, start: '2026-01-05', len, done: {}, ...p });
const entry = (day: string, p: Partial<Entry> = {}): Entry => { const d = fromIso(day); d.setHours(18); return { at: d.toISOString(), title: 'T', focus: 'strength', minutes: 30, ex: [], lifts: {}, ...p }; };
const w = generate({ focus: 'strength', area: 'full', minutes: 20, seed: 1, format: 'auto', level: 2, lowImpact: false, sets: [], seats: [], bar: false, dips: false, rings: false, straps: false, bike: false, rope: false, wheel: false, ball: false, dome: false, rack: false, land: false, belt: false, hack: false, hyper: false, ghd: false, band: false, anchor: false, loop: false, step: false, mix: true });

describe('plans of any length', () => {
  it('runs for weeks, months and years', () => {
    expect(planEnd(plan())).toBe('2026-02-02'); expect(planEnd(plan({ n: 3, unit: 'month' }))).toBe('2026-04-05'); expect(planEnd(plan({ n: 1, unit: 'month' }, { start: '2026-01-31' }))).toBe('2026-02-28');
    expect(planDays(plan())).toHaveLength(12); expect(planDays(plan({ n: 10, unit: 'week' }))).toHaveLength(30); expect(planDays(plan({ n: 1, unit: 'year' }))).toHaveLength(157);
    const five = planDays(plan({ n: 5, unit: 'year' })); expect(five.length).toBeGreaterThan(780); expect(five[five.length - 1].date < '2031-01-05').toBe(true); expect(new Set(five.map((d) => d.key)).size).toBe(five.length);
  });
  it('eases off every fourth week and keeps old plans as they were', () => {
    const d = planDays(plan({ n: 6, unit: 'month' })); for (const x of d) expect(/ease off/i.test(x.phase.name)).toBe(x.week % 4 === 3); expect(planDays(plan()).map((x) => x.phase.name)).toContain('Peak');
  });
});
describe('journal', () => {
  const p = plan(), d = planDays(p);
  it('knows done, moved, skipped, extra and upcoming days', () => {
    const j = journal({ plan: { ...p, skip: [d[4].key] }, plans: [], booked: [{ id: 'x', date: '2026-01-10', w }], history: [entry('2026-01-05', { ref: refOf(p, d[0]) }), entry('2026-01-08', { ref: refOf(p, d[1]) }), entry('2026-01-06')] }, '2026-01-10'), at = (x: string) => (j.get(x) ?? []).map((m) => m.status);
    expect(at('2026-01-05')).toEqual(['done']); expect(at('2026-01-07')).toEqual(['moved']); expect(at('2026-01-08')).toEqual(['done']); expect(at('2026-01-09')).toEqual(['skipped']); expect(at('2026-01-06')).toEqual(['extra']); expect(at('2026-01-10')).toEqual(['open']); expect(at('2026-01-14')).toEqual(['skipped']); expect(at('2026-01-12')).toEqual(['open']);
    expect(tally(j, '2026-01-05', '2026-01-12')).toEqual({ done: 2, skipped: 1, extra: 1, open: 1 });
  });
  it('keeps the reason a day was skipped, for days chosen and days missed', () => {
    const q = { ...p, skip: [d[4].key], why: { [d[4].key]: 'ill', [d[1].key]: 'busy', [d[0].key]: 'nonsense' } }, j = journal({ plan: q, plans: [], booked: [{ id: 'x', date: '2026-01-06', w, skip: true, why: 'ill' }], history: [] }, '2026-01-20');
    expect(j.get('2026-01-07')!.map((m) => [m.status, m.why])).toEqual([['skipped', 'busy']]); expect(j.get('2026-01-05')![0].why).toBeUndefined();
    expect(reasons(j, '2026-01-01', '2026-02-01')).toEqual([['ill', 2], ['busy', 1]]); expect(reasons(j, '2026-01-07', '2026-01-08')).toEqual([['busy', 1]]);
  });
  it('keeps reasons and body settings through a backup, and drops what it does not know', () => {
    const s = get(), was = { ...s }; set({ plan: { ...p, skip: [d[0].key], why: { [d[0].key]: 'travel' } }, booked: [{ id: 'x', date: '2026-01-10', w, skip: true, why: 'hurt' }], settings: { ...s.settings, able: { ...s.settings.able, lr: 4, legOn: true }, ill: { ...s.settings.ill, now: 'back' }, skills: true } });
    const b = readBackup(backup(everyone()))!; restore(b.profiles, 'replace'); const t = get();
    expect(t.plan!.why).toEqual({ [d[0].key]: 'travel' }); expect(t.booked[0].why).toBe('hurt'); expect(t.settings.able.lr).toBe(4); expect(t.settings.able.legOn).toBe(true); expect(t.settings.ill.now).toBe('back'); expect(t.settings.skills).toBe(true); set(was);
  });
  it('keeps a replaced plan’s past but not its future', () => {
    const j = journal({ plan: null, plans: [{ ...p, ended: '2026-01-09' }], booked: [], history: [entry('2026-03-01')] }, '2026-03-02'); expect([...j.keys()].sort()).toEqual(['2026-01-05', '2026-01-07', '2026-03-01']); expect(j.get('2026-03-01')![0].status).toBe('done');
  });
  it('matches workouts saved before references existed', () => {
    const e = entry('2026-01-05'); expect(journal({ plan: { ...p, done: { [d[0].key]: e.at } }, plans: [], booked: [], history: [e] }, '2026-01-06').get('2026-01-05')!.map((m) => m.status)).toEqual(['done']);
  });
  it('lays out months and gives past workouts their own time', () => {
    expect(monthGrid('2026-02')).toHaveLength(35); expect(monthGrid('2026-02')[6]).toBe('2026-02-01'); expect(shiftMonth('2026-12', 1)).toBe('2027-01');
    const a = entry('2026-01-05', { at: timeOn('2026-01-05', []) }); expect(timeOn('2026-01-05', [a])).not.toBe(a.at);
  });
  it('deleting a workout reopens the day it was for', () => {
    const e = entry('2026-01-05', { ref: 'b:q' }); set({ history: [e], booked: [{ id: 'q', date: '2026-01-05', w, done: e.at }] }); removeEntry(e.at); expect(get().history).toEqual([]); expect(get().booked[0].done).toBeUndefined(); expect(refBooked(get().booked[0])).toBe('b:q');
  });
});
describe('export', () => {
  const h = [entry('2026-01-05', { title: 'Push, "hard"', notes: 'a\nb; c', effort: 2, heart: { avg: 140, max: 171, z: [1, 2, 3, 4, 5], src: 'live' }, log: [{ id: 'goblet-squat', tool: 'db', sets: [{ r: 10, v: 30, u: 'lb' }, { r: 9, v: 30, u: 'lb' }] }] })];
  it('writes one row per set and quotes commas', () => {
    const l = setsCsv(h).trim().split('\r\n'); expect(l).toHaveLength(3); expect(l[1]).toMatch(/^2026-01-05,18:00,"Push, ""hard""",Strength,30,Goblet squat,1,10,,30,lb,no,no,no$/); expect(csv([[1, undefined, 'x']])).toBe('\uFEFF1,,x\r\n');
    const j = journalCsv(journal({ plan: null, plans: [], booked: [], history: h })); expect(j).toContain('Hard,140,171,1,2,3,4,5,"a\nb; c"'); expect(bodyCsv([{ at: h[0].at, kg: 80, src: 'you' }])).toContain('2026-01-05,18:00,80,176.4,,,,,,,,you');
  });
  it('writes a calendar with folded lines', () => {
    const c = ics(journal({ plan: plan(), plans: [], booked: [], history: h }, '2026-01-05')); expect(c.match(/BEGIN:VEVENT/g)!.length).toBe(13); expect(c).toContain('DTSTART;VALUE=DATE:20260131'.replace('31', '30')); expect(c.split('\r\n').every((l) => new TextEncoder().encode(l).length <= 75)).toBe(true); expect(c).toContain('DESCRIPTION:a\\nb\\; c');
  });
  it('restores a backup as a new profile', () => {
    set({ history: h }); const b = readBackup(backup(everyone()))!; restore(b.profiles, 'add'); expect(get().history).toEqual(JSON.parse(JSON.stringify(h))); expect(readBackup('{}')).toBeNull(); expect(readBackup('x')).toBeNull();
  });
});
