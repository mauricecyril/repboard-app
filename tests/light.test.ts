import { describe, expect, it } from 'vitest';
import { BY_ID } from '../src/data/exercises.ts';
import { buildCustom, fromTemplate } from '../src/engine/custom.ts';
import { onFloor } from '../src/engine/able.ts';
import { AUTO, FORMATS, generate, shiftNow, swapExercise, swapNow, type Focus, type Request, type Workout } from '../src/engine/generate.ts';
import { inLb, newSet, type GearSet } from '../src/engine/weights.ts';

const none = { bar: false, dips: false, rings: false, straps: false, bike: false, rope: false, wheel: false, ball: false, dome: false, rack: false, land: false, belt: false, hack: false, hyper: false, ghd: false, band: false, anchor: false, loop: false, step: false };
const only = (kind: Parameters<typeof newSet>[0], v: number): GearSet => ({ ...newSet(kind), list: [v], pair: true } as GearSet);
const pb = newSet('powerblock'), gym = newSet('machine'), bar = newSet('barbell'), kb = newSet('kettlebells');
const ends = (w: Workout) => w.segments.filter((s) => s.ex && (s.kind === 'warm' || s.kind === 'cool'));
/** What the user picked, and the hand weights on the shelf. */
const kits: [string, GearSet[], GearSet[]][] = [['dumbbells', [pb], [pb]], ['machines, dumbbells on the shelf', [gym], [pb]], ['bodyweight day', [], [pb]], ['kettlebells', [kb], [kb]], ['one heavy pair', [only('dumbbells', 40)], [only('dumbbells', 40)]], ['barbell only', [bar], []], ['machines only', [gym], []]];
const req = (sets: GearSet[], hand: GearSet[], o: Partial<Request> = {}) => ({ ...none, seats: ['bench'], mix: true, lowImpact: false, area: 'full', minutes: 30, format: '', focus: 'strength', level: 2, seed: 1, sets, hand, tune: { ...AUTO, always: true }, ...o }) as Request;

describe('always use light weights', () => {
  for (const [name, sets, hand] of kits) it(`gives every warm-up and cool-down move a weight: ${name}`, () => {
    let seed = 1;
    for (const focus of (Object.keys(FORMATS) as Focus[]).filter((f) => f !== 'mobility' && f !== 'recovery')) for (const minutes of [10, 30, 60, 120]) for (const noFloor of [false, true]) for (const level of [1, 3] as const) {
      const r = req(sets, hand, { focus, minutes, noFloor, level, seed: seed++ }), w = generate(r), l = ends(w), why = `${focus} ${minutes} ${noFloor} ${r.seed}`;
      expect(l.some((s) => s.kind === 'warm') && l.some((s) => s.kind === 'cool'), why).toBe(true); expect(w.segments.reduce((a, s) => a + s.sec, 0), why).toBe(minutes * 60);
      expect(l.filter((s) => !(s.weight! > 0)).map((s) => s.ex), why).toEqual([]); if (noFloor) expect(l.some((s) => onFloor(BY_ID[s.ex!])), why).toBe(false);
      for (const kind of ['warm', 'cool']) { const i = w.segments.findIndex((s) => s.kind === kind); for (const x of [swapNow(w, i, r, 1), shiftNow(w, i, r, 'easier'), shiftNow(w, i, r, 'harder')]) expect(ends(x).filter((s) => !(s.weight! > 0)).map((s) => s.ex), `${why} swap`).toEqual([]); }
    }
  }, 30000);
  it('covers workouts the user builds', () => { const r = req([pb], [pb]), w = buildCustom({ ...fromTemplate('five', r), id: 'x' }, r); expect(ends(w).length).toBeGreaterThan(2); expect(ends(w).every((s) => s.weight! > 0)).toBe(true); });
  it('still lets either part be skipped', () => { const w = generate(req([pb], [pb], { tune: { ...AUTO, always: true, cool: false } })); expect(ends(w).every((s) => s.kind === 'warm' && s.weight! > 0)).toBe(true); });
  it('changes nothing while it is off', () => { const r = req([pb], [pb], { tune: { ...AUTO, warmLoad: true } }); expect(generate({ ...r, tune: { ...r.tune!, always: false } })).toEqual(generate(r)); });
  it('has nothing to add without equipment', () => { const w = generate(req([], [])); expect(ends(w).length).toBeGreaterThan(2); });
});
describe('a minimum weight for main moves', () => {
  const lb = (s: { weight?: number; unit?: 'lb' | 'kg' }) => inLb(s.weight!, s.unit ?? 'lb'), main = (w: Workout) => w.segments.filter((s) => s.kind === 'work' && s.weight !== undefined);
  for (const [name, sets, hand] of [['blocks', [pb], [pb]], ['dumbbells and kettlebells', [newSet('dumbbells'), kb], [newSet('dumbbells'), kb]], ['machines', [gym], [pb]], ['everything', [pb, kb, gym, bar], [pb, kb]]] as [string, GearSet[], GearSet[]][]) it(`splits main and light weights: ${name}`, () => {
    let seed = 1, n = 0;
    for (const least of [{ v: 15, u: 'lb' as const }, { v: 20, u: 'lb' as const }, { v: 10, u: 'kg' as const }]) for (const focus of ['strength', 'lean', 'hiit', 'tempo', 'abs'] as Focus[]) for (const always of [false, true]) for (const minutes of [15, 45]) {
      const r = req(sets, hand, { focus, minutes, vary: 2, seed: seed++, saved: { 'goblet-squat': { v: 10, u: 'lb' } }, tune: { ...AUTO, warmLoad: true, coolLoad: true, always, least } }), w = generate(r), min = inLb(least.v, least.u), why = `${focus} ${minutes} ${least.v} ${r.seed}`;
      const right = (x: Workout, t: string) => { for (const s of main(x)) expect(lb(s), `${why} ${t} main ${s.ex}`).toBeGreaterThanOrEqual(min - 0.01); for (const s of ends(x)) if (s.weight !== undefined && s.tool !== 'bb') { n++; expect(lb(s), `${why} ${t} light ${s.ex}`).toBeLessThan(min); } };
      right(w, 'new'); const id = main(w)[0]?.ex; if (id) right(swapExercise(w, id, r, 1), 'swap'); for (const kind of ['warm', 'work', 'cool']) { const i = w.segments.findIndex((s) => s.kind === kind); right(swapNow(w, i, r, 1), kind); right(shiftNow(w, i, r, 'easier'), kind); }
    }
    expect(n).toBeGreaterThan(100);
  }, 30000);
  it('gives way to what the user owns', () => {
    const small = { ...newSet('dumbbells'), list: [5, 10] }, big = only('dumbbells', 30), at = (set: GearSet, v: number) => generate(req([set], [set], { tune: { ...AUTO, always: true, least: { v, u: 'lb' } } }));
    expect(main(at(small, 20)).length).toBeGreaterThan(0); expect(main(at(small, 20)).every((s) => s.weight === 10)).toBe(true); expect(ends(at(big, 20)).every((s) => s.weight === 30)).toBe(true);
  });
  it('waits while the user is ill, and changes nothing when unset', () => {
    const r = req([pb], [pb], { tune: { ...AUTO, least: { v: 25, u: 'lb' } }, ease: { effort: 50, weight: 40 } }); expect(main(generate(r)).some((s) => s.weight! < 25)).toBe(true);
    const p = req([pb], [pb], { tune: { ...AUTO, warmLoad: true } }); expect(generate({ ...p, tune: { ...p.tune!, least: undefined } })).toEqual(generate(p));
  });
  it('reaches workouts the user builds, but not weights they typed', () => { const r = req([pb], [pb], { tune: { ...AUTO, least: { v: 30, u: 'lb' } }, saved: { curl: { v: 20, u: 'lb' } } }), c = { ...fromTemplate('five', r), id: 'x' }, b = c.blocks[0]; const w = buildCustom({ ...c, blocks: [{ ...b, moves: [{ ex: 'curl', reps: [8] }, { ex: 'row', reps: [8], v: 15, u: 'lb' }] }] }, r); expect(main(w).filter((s) => s.ex === 'curl').every((s) => s.weight! >= 30)).toBe(true); expect(main(w).filter((s) => s.ex === 'row').every((s) => s.weight === 15)).toBe(true); });
});
