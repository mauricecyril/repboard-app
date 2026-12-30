import { describe, expect, it } from 'vitest';
import { BY_ID } from '../src/data/exercises.ts';
import { buildCustom, fromTemplate } from '../src/engine/custom.ts';
import { onFloor } from '../src/engine/able.ts';
import { AUTO, FORMATS, generate, shiftNow, swapNow, type Focus, type Request, type Workout } from '../src/engine/generate.ts';
import { newSet, type GearSet } from '../src/engine/weights.ts';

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
