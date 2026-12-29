import { describe, expect, it } from 'vitest';
import { BY_ID, EXERCISES } from '../src/data/exercises.ts';
import { generate, swapExercise, type Focus, type Request } from '../src/engine/generate.ts';
import { JOINTS, kind, loads, strain, type Joint, type Sore } from '../src/engine/joints.ts';
import { advise, type Did } from '../src/engine/progress.ts';
import { newSet, step } from '../src/engine/weights.ts';

const all = Object.keys(JOINTS) as Joint[], gear = [newSet('powerblock')];
const base: Request = { focus: 'strength', minutes: 30, area: 'full', format: 'auto', level: 2, lowImpact: false, seats: ['bench', 'chair'], bar: true, dips: true, rings: false, straps: true, bike: false, rope: false, wheel: true, ball: true, dome: true, rack: false, land: false, belt: false, hack: false, hyper: false, ghd: false, band: false, anchor: false, loop: false, step: false, sets: gear, mix: true, seed: 1 };
describe('sore joints', () => {
  it('knows the clear cases', () => {
    expect(strain(BY_ID['jump-squat'], 'knee')).toBe(2); expect(strain(BY_ID['glute-bridge'], 'knee')).toBe(0); expect(strain(BY_ID['squat'], 'knee')).toBe(1);
    expect(strain(BY_ID['shoulder-press'], 'shoulder')).toBe(2); expect(strain(BY_ID['curl'], 'shoulder')).toBe(0); expect(strain(BY_ID['bb-deadlift'], 'back')).toBe(2); expect(strain(BY_ID['plank'], 'back')).toBe(0); expect(strain(BY_ID['plank'], 'wrist')).toBe(0); expect(strain(BY_ID['pushup'], 'wrist')).toBe(2);
    expect(loads(BY_ID['jump-squat'], { knee: 1, wrist: 2 })).toEqual(['knee']);
  });
  const sores: Sore[] = [...all.flatMap((j) => [{ [j]: 1 }, { [j]: 2 }] as Sore[]), { knee: 2, shoulder: 2, back: 2, wrist: 2 }, { knee: 1, back: 1 }];
  it.each((['hiit', 'strength', 'cardio', 'lean', 'abs', 'mobility'] as Focus[]))('never puts a straining move in %s', (focus) => {
    for (const sore of sores) for (const kit of [gear, []]) for (let seed = 1; seed <= 6; seed++) {
      const r = { ...base, focus, sore, sets: kit, seed, level: ((seed % 3) + 1) as 1 | 2 | 3, area: (['full', 'upper', 'lower'] as const)[seed % 3], tune: undefined }; let w = generate(r); const first = w.segments.find((s) => s.kind === 'work')?.ex; if (first) w = swapExercise(w, first, r, 1);
      const bad = [...new Set(w.segments.flatMap((s) => (s.ex && !kind(BY_ID[s.ex], sore) ? [s.ex] : [])))]; expect(bad, `${focus} ${JSON.stringify(sore)} ${seed}`).toEqual([]);
      expect(w.segments.reduce((a, s) => a + s.sec, 0)).toBe(1800);
    }
  }, 60000);
  it('keeps some variety for one sore joint', () => { for (const j of all) for (const p of ['core', 'cardio']) expect(EXERCISES.filter((e) => e.pattern === p && !e.rig && !e.seat && kind(e, { [j]: 1 })).length, `${j} ${p}`).toBeGreaterThan(5); });
});
describe('what to do next time', () => {
  const e = BY_ID['bench-press'], at = { v: 30, u: 'lb' as const }, sets = (r: number, v?: number) => [1, 2, 3].map(() => ({ r, ...(v ? { v, u: 'lb' as const } : {}) }));
  const did = (p: Partial<Did> = {}): Did => ({ shown: at, base: at, want: 10, sets: sets(10, 30), extra: 0, streak: 0, gear, ...p });
  it('waits for two good sessions', () => { expect(advise(e, did())).toMatchObject({ kind: 'same', streak: 1, lift: at }); const n = advise(e, did({ streak: 1 })); expect(n.kind).toBe('up'); expect(n.lift).toEqual(step(e, gear, at, 1)); });
  it('listens to the user', () => { expect(advise(e, did({ rate: 1 })).kind).toBe('up'); expect(advise(e, did({ rate: -1 })).lift!.v).toBeLessThan(30); expect(advise(e, did({ effort: 3, streak: 1 })).kind).toBe('same'); expect(advise(e, did({ sets: sets(13, 30) })).kind).toBe('up'); });
  it('repeats once after a miss, then goes lighter', () => { expect(advise(e, did({ sets: sets(6, 30), streak: 1 }))).toMatchObject({ kind: 'same', streak: 0 }); expect(advise(e, did({ sets: sets(6, 30) })).kind).toBe('down'); });
  it('adds reps before a big jump', () => { const g = [{ ...newSet('dumbbells'), list: [10, 20], unit: 'lb' as const }], b = { v: 10, u: 'lb' as const }, d = did({ gear: g, base: b, shown: b, sets: sets(10, 10), streak: 1 }); expect(advise(e, d)).toMatchObject({ kind: 'reps', extra: 2, lift: b }); expect(advise(e, { ...d, extra: 4 })).toMatchObject({ kind: 'up', extra: 0 }); });
  it('keeps the working weight through an easy week', () => { const easy = { v: 25, u: 'lb' as const }; expect(advise(e, did({ shown: easy, sets: sets(10, 25) })).lift).toEqual(at); });
  it('stops at the target', () => { expect(advise(e, did({ streak: 1, goal: { v: 30, u: 'lb' } })).kind).toBe('same'); });
  it('adds reps to bodyweight moves', () => { expect(advise(BY_ID.pushup, { want: 10, sets: sets(10), extra: 0, streak: 1, gear: [] })).toMatchObject({ kind: 'reps', extra: 2 }); const r = { ...base, sets: [], format: 'straight' }; const a = generate(r), s = a.segments.find((x) => x.goal === 'required' && x.kind === 'work' && !x.split)!; const n = generate({ ...r, extra: { [s.ex!]: 2 } }).segments.find((x) => x.ex === s.ex && x.goal === 'required')!; expect(n.reps!).toBeGreaterThan(s.reps!); });
});
