import { beforeEach, describe, expect, it, vi } from 'vitest';
import { generate, type Request } from '../src/engine/generate.ts';
import { best, fromKg, gains, lifted, mergeBody, pastText, period, planned, readCsv, sum, within, type Entry } from '../src/engine/log.ts';
import { Player } from '../src/engine/player.ts';
import { newSet } from '../src/engine/weights.ts';

const base: Request = { focus: 'strength', minutes: 30, area: 'full', format: 'straight', level: 2, lowImpact: false, seats: [], bar: false, dips: false, rings: false, straps: false, bike: false, rope: false, wheel: false, ball: false, dome: false, rack: false, land: false, belt: false, hack: false, hyper: false, ghd: false, band: false, anchor: false, loop: false, step: false, sets: [newSet('powerblock')], mix: false, seed: 3 };
const entry = (at: string, r: number, v: number): Entry => ({ at: new Date(at).toISOString(), title: 'x', focus: 'strength', minutes: 30, ex: ['row'], lifts: {}, log: [{ id: 'row', sets: [{ r, v, u: 'lb' }, { r: r - 2, v, u: 'lb' }] }] });
const now = new Date(2026, 11, 30, 9); // a Wednesday

describe('custom length', () => {
  it('fills any length from 5 to 180 minutes exactly', () => {
    for (const minutes of [5, 7, 8, 11, 13, 22, 37, 52, 76, 95, 121, 180]) for (const focus of ['hiit', 'strength', 'cardio', 'lean', 'abs', 'mobility'] as const) for (let seed = 0; seed < 5; seed++) {
      const w = generate({ ...base, focus, format: 'auto', minutes, seed }), at = `${focus} ${minutes} ${w.format}`;
      expect(w.segments.reduce((a, s) => a + s.sec, 0), at).toBe(minutes * 60); expect(w.segments.every((s) => s.sec > 0), at).toBe(true); expect(w.segments.some((s) => s.kind === 'work' || focus === 'mobility'), at).toBe(true); expect(w.segments.length, at).toBeLessThanOrEqual(600);
      expect(Math.max(...w.segments.map((s) => s.sec)), at).toBeLessThanOrEqual(300);
    }
  });
});
describe('workout log', () => {
  it('assumes the planned reps and weight only for sets that were done', () => {
    let t = 0; const w = generate(base), p = new Player(w, () => t), work = w.segments.map((s, i) => [s, i] as const).filter(([s]) => s.kind === 'work');
    p.play(); while (p.i <= work[1][1]) { t += 1000; p.tick(); } p.skip(1); const at = p.i; if (p.seg.kind === 'work') p.skip(1); p.stop();
    expect([...p.did]).toEqual([work[0][1], work[1][1]]); expect(p.did.has(at)).toBe(false);
    const l = planned(w, p.did), s = work[0][0]; expect(l.flatMap((x) => x.sets)).toHaveLength(2); expect(l[0].sets[0]).toEqual({ r: s.split ? Math.ceil(s.reps! / 2) : s.reps, v: s.weight, u: s.unit });
  });
  it('counts both dumbbells, and picks the heaviest set', () => {
    expect(lifted([{ id: 'row', sets: [{ r: 10, v: 30, u: 'lb' }] }])).toBe(600); expect(best([{ r: 12, v: 20 }, { r: 8, v: 30 }, { r: 10, v: 30 }])).toEqual({ r: 10, v: 30 });
  });
  it('reminds by calendar week and month', () => {
    const h = [entry('2026-12-29T10:00', 10, 40), entry('2026-12-23T10:00', 10, 35), entry('2026-11-10T10:00', 8, 30)];
    expect(within(h, period('week', 1, now))).toEqual([h[1]]); expect(within(h, period('month', 1, now))).toEqual([h[2]]);
    expect(pastText(h, 'row', { week: true, month: true }, now)).toBe('Last week: 10 reps at 35 lb. Last month: 8 reps at 30 lb'); expect(pastText(h, 'row', { week: false, month: false }, now)).toBe(''); expect(pastText(h, 'squat', { week: true, month: true }, now)).toBe('');
    expect(sum(within(h, period('week', 0, now)))).toMatchObject({ workouts: 1, sets: 2 }); expect(gains(h, 'week', now)[0]).toMatchObject({ now: { r: 10, v: 40 }, was: { r: 10, v: 35 } });
  });
});
describe('weigh-ins', () => {
  it('reads an openScale export and other files', () => {
    const a = readCsv('DATE,TIME,SOURCE,BODY_FAT,WEIGHT\n2026-12-01,07:30:00,manual,21.5,80\n2026-12-02,07:31:00,"ble:x, y",,79.5\n', 'kg'); expect(a).toHaveLength(2); expect(a[1]).toMatchObject({ kg: 80, fat: 21.5 }); expect(+new Date(a[1].at)).toBe(+new Date(2026, 11, 1, 7, 30));
    expect(fromKg(readCsv('Date;Weight (lb)\n2026-12-01;176,4\n', 'kg')[0].kg, 'lb')).toBe(176.4); expect(readCsv('a,b\n1,2', 'kg')).toEqual([]);
  });
  it('drops copies and impossible values', () => { const x = { at: '2026-12-01T07:30:10.000Z', kg: 80, src: 'openscale' }; expect(mergeBody([x], [{ ...x, src: 'connect' }, { at: x.at, kg: 0, src: 'you' }, { at: 'soon', kg: 70, src: 'you' }])).toHaveLength(1); });
});
describe('profiles', () => {
  beforeEach(() => { const m = new Map<string, string>(); vi.stubGlobal('localStorage', { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => m.set(k, v), removeItem: (k: string) => m.delete(k) }); vi.resetModules(); });
  it('keep their own equipment, coach and history, and survive a restart', async () => {
    let s = await import('../src/store.ts'); s.setGear({ rings: true, bench: 'both' }); s.setSettings({ coach: 'f' }); s.set({ history: [entry('2026-12-29T10:00', 10, 40)], saved: { row: { v: 40, u: 'lb' } } });
    s.addProfile('Hotel', true); expect(s.get()).toMatchObject({ history: [], saved: { row: { v: 40 } }, settings: { coach: 'f', gear: { rings: true, bench: 'both' } } }); s.setGear({ rings: false });
    s.addProfile('Sam', false); expect(s.get().settings.gear).toMatchObject({ rings: false, bench: 'none' }); expect(s.get().saved).toEqual({});
    s.switchProfile('main'); expect(s.get().settings.gear.rings).toBe(true); expect(s.get().history).toHaveLength(1);
    vi.resetModules(); s = await import('../src/store.ts'); expect(s.profiles().list.map((p) => p.name)).toEqual(['My profile', 'Hotel', 'Sam']); expect(s.get().settings.coach).toBe('f');
    s.removeProfile('main'); expect(s.profiles().list).toHaveLength(2); expect(s.get().settings.gear).toMatchObject({ rings: false, bench: 'both' });
  });
  it('read settings saved by earlier versions', async () => {
    localStorage.setItem('repboard.v1', JSON.stringify({ settings: { gear: { sets: [], bench: true, bar: true, dips: false, mix: true } }, draft: { minutes: 45 } })); const s = await import('../src/store.ts');
    expect(s.get().settings).toMatchObject({ remind: { week: true, month: true }, logAs: 'assume', gear: { bench: 'flat', chair: false, bar: true, rings: false } }); expect(s.request().seats).toEqual(['bench']); expect(s.get().draft.parts).toEqual([]);
  });
});
