import { describe, expect, it } from 'vitest';
import { BY_ID, EXERCISES } from '../src/data/exercises.ts';
import { ABLE, capOf, fit, packAble, unpackAble, type Able } from '../src/engine/able.ts';
import { capAt, easeOf, readIll, soften, WELL } from '../src/engine/ease.ts';
import { FORMATS, generate, swapExercise, type Focus, type Request } from '../src/engine/generate.ts';
import { newSet, withModel } from '../src/engine/weights.ts';
import { buildCustom, newBlock } from '../src/engine/custom.ts';

const BODIES: Record<string, Partial<Able>> = {
  well: {}, first: { preg: 1 }, second: { preg: 2 }, third: { preg: 3 }, after: { preg: 4 }, wheelchair: { chair: true, ll: 2, lr: 2, floor: false }, trunk: { chair: true, trunk: true, ll: 2, lr: 2, floor: false },
  belowKnee: { lr: 4 }, belowKneeOn: { lr: 4, legOn: true }, aboveKnee: { ll: 5, floor: false }, forearm: { al: 4 }, arm: { ar: 5 }, arms: { al: 5, ar: 5 }, sling: { ar: 3 }, boot: { ll: 3 }, stroke: { al: 1, ll: 1 }, hemi: { al: 2, ll: 1, balance: true }, balance: { balance: true }, nofloor: { floor: false },
  most: { al: 2, ar: 3, ll: 3, lr: 5, floor: false, trunk: true, chair: true },
};
const PB = withModel(newSet('powerblock'), 'pro50');
const base: Request = { focus: 'hiit', minutes: 20, area: 'full', format: 'auto', level: 2, lowImpact: false, seats: ['chair'], bar: false, dips: false, rings: false, straps: false, bike: false, rope: false, wheel: false, ball: false, dome: false, rack: false, land: false, belt: false, hack: false, hyper: false, ghd: false, band: false, anchor: false, loop: false, step: false, sets: [], mix: true, seed: 1 };
const HARD = ['easy', 'base', 'push', 'max'];

describe('workouts for every body', () => {
  for (const [name, p] of Object.entries(BODIES)) it(`${name}: only moves that suit, exact time, no gaps`, () => {
    const able = { ...ABLE, ...p }, bad = new Set<string>(); let seed = 1;
    for (const focus of Object.keys(FORMATS) as Focus[]) for (const f of FORMATS[focus]) for (const minutes of [10, 30, 60]) for (const kit of [0, 1]) {
      const r: Request = { ...base, focus, format: f.id, minutes, able, seed: seed++, level: (1 + (seed % 3)) as 1, sets: kit ? [PB] : [], band: !!kit, anchor: !!kit, loop: !!kit, step: !!kit, bar: !!kit, seats: able.chair ? ['wheel', 'chair'] : ['chair'] }, tag = `${focus}/${f.id}/${minutes}/${kit}`;
      let w; try { w = generate(r); } catch (e) { bad.add(`${tag}: ${e}`); continue; }
      if (w.segments.reduce((a, s) => a + s.sec, 0) !== minutes * 60) bad.add(`${tag}: time`);
      const cap = capOf(able), work = w.segments.filter((s) => s.ex);
      if (!work.length) bad.add(`${tag}: empty`);
      for (const s of work) { const e = BY_ID[s.ex!]; if (!e) { bad.add(`${tag}: ${s.ex}`); continue; } if (!fit(e, able)) bad.add(`${tag}: ${e.id} does not suit`); if (cap && s.zone && HARD.indexOf(s.zone) > HARD.indexOf(cap)) bad.add(`${tag}: ${s.zone}`); if (s.split && s.side) bad.add(`${tag}: ${e.id} both sides on one side`); if (able.chair && e.seat && s.seat !== 'wheel' && e.seat.includes('wheel')) bad.add(`${tag}: ${e.id} on ${s.seat}`); }
      const i = w.segments.findIndex((s) => s.kind === 'work' && s.block > 0), x = i < 0 ? w : swapExercise(w, w.segments[i].ex!, r, 1); for (const s of x.segments) if (s.ex && !fit(BY_ID[s.ex], able)) bad.add(`${tag}: swapped to ${s.ex}`);
    }
    expect([...bad].slice(0, 12)).toEqual([]);
  }, 30000);
  it('packs and draws the same body', () => {
    for (const p of Object.values(BODIES)) { const a = { ...ABLE, ...p }; expect(unpackAble(packAble(a))).toEqual(a); }
    const a = unpackAble('00010000401'); expect([a.lr, a.legOn, a.floor]).toEqual([4, true, true]); expect(unpackAble('9')).toEqual(ABLE);
    expect(EXERCISES.filter((e) => fit(e, { ...ABLE, ...BODIES.most })).length).toBeGreaterThan(4);
  });
});

describe('gentler workouts', () => {
  const ill = readIll({ now: 'ill', ill: { effort: 50, weight: 40 } });
  it('reads only sensible settings', () => {
    expect(readIll(null)).toEqual(WELL); expect(readIll({ now: 'x', ill: { effort: 5, weight: 'a' } })).toEqual(WELL); expect(easeOf(WELL)).toBeUndefined(); expect(easeOf(ill)).toEqual({ effort: 50, weight: 40 });
    expect([20, 50, 60, 80, 100].map(capAt)).toEqual(['easy', 'easy', 'base', 'push', 'max']);
  });
  it('keeps the time but lowers effort, reps and weight', () => {
    for (const focus of ['hiit', 'strength', 'lean', 'cardio'] as Focus[]) for (let seed = 1; seed < 8; seed++) {
      const r: Request = { ...base, focus, sets: [PB], seed }, w = generate(r), e = generate({ ...r, ease: easeOf(ill) });
      expect(e.minutes).toBe(w.minutes); expect(e.segments.reduce((a, s) => a + s.sec, 0)).toBe(1200);
      for (const s of e.segments) if (s.kind === 'work') { expect(s.zone ?? 'easy').toBe('easy'); expect(BY_ID[s.ex!].impact ?? false).toBe(false); }
      const top = (x: typeof w) => Math.max(0, ...x.segments.map((s) => s.weight ?? 0)); if (top(e)) expect(top(e)).toBeLessThan(Math.max(top(w), 30));
      const once = soften(w, undefined, { effort: 50, weight: 40 }); once.segments.forEach((s, i) => { if (s.reps && w.segments[i].reps! > 3 && s.goal === 'required') expect(s.reps).toBeLessThan(w.segments[i].reps!); });
    }
  });
  it('softens a workout the user built, and respects their body', () => {
    const c = { id: 'a', name: 'Mine', focus: 'strength' as const, warm: 0, cool: 0, at: 1, blocks: [{ ...newBlock(), rounds: 2, moves: [{ ex: 'curl', reps: [12] }, { ex: 'one-arm-row', reps: [12] }] }] }, req = { ...base, sets: [PB] };
    const a = buildCustom(c, req), b = buildCustom(c, { ...req, ease: easeOf(ill) }), reps = (w: typeof a) => w.segments.filter((s) => s.reps).map((s) => s.reps!);
    expect(reps(a).length).toBeGreaterThan(0); expect(Math.max(...reps(b))).toBeLessThan(Math.max(...reps(a)));
  });
});
