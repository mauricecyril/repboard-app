import { describe, expect, it } from 'vitest';
import { BY_ID, EXERCISES } from '../src/data/exercises.ts';
import { onFloor } from '../src/engine/able.ts';
import { AUTO, Builder, FORMATS, generate, swapExercise, swapNow, type Focus, type Part, type Request } from '../src/engine/generate.ts';
import { newSet } from '../src/engine/weights.ts';

const none = { bar: false, dips: false, rings: false, straps: false, bike: false, rope: false, wheel: false, ball: false, dome: false, rack: false, land: false, belt: false, hack: false, hyper: false, ghd: false, band: false, anchor: false, loop: false, step: false };
const db = newSet('dumbbells'), gym = newSet('machine');
const kits: Partial<Request>[] = [{ sets: [db] }, { sets: [db], seats: ['bench', 'incline'], bar: true, band: true }, { sets: [db, gym], seats: ['bench'], bike: true, ball: true, step: true }, { sets: [], bar: true, dips: true, band: true, loop: true }];
const each = (p: Partial<Request>, fn: (r: Request, w: ReturnType<typeof generate>) => void) => { let seed = 1; for (const kit of kits) for (const focus of Object.keys(FORMATS) as Focus[]) for (const f of FORMATS[focus]) for (const level of [1, 3] as const) for (const warmLoad of [false, true]) { const r = { ...none, seats: [], mix: true, lowImpact: level === 1, area: 'full', minutes: 30, format: f.id, focus, level, vary: 2, skills: true, seed: seed++, parts: seed % 5 ? [] : (['chest', 'legs'] as Part[]), tune: { ...AUTO, warmLoad, coolLoad: warmLoad }, hand: kit.sets, ...kit, ...p } as Request; fn(r, generate(r)); } };

describe('choosing which moves to use', () => {
  it('knows floor moves', () => {
    for (const id of 'pushup plank crunch glute-bridge childs-pose hip-flexor russian-twist burpee side-plank floor-press dead-bug decline-pushup handstand ball-ham-curl worlds-greatest z-press get-up ball-plank'.split(' ')) expect(onFloor(BY_ID[id]), id).toBe(true);
    for (const id of 'squat bench-press bb-bench hip-thrust ball-press ball-crunch pull-up dip row deadlift swing incline-pushup bench-dip leg-press gym-row reverse-hyper hamstring-stretch pistol-squat sus-row rack-row wall-sit decline-situp'.split(' ')) if (BY_ID[id]) expect(onFloor(BY_ID[id]), id).toBe(false);
  });
  it('leaves every floor move out, from warm-up to stretches', () => each({ noFloor: true }, (r, w) => {
    const low = (x: typeof w) => x.segments.filter((s) => s.ex && onFloor(BY_ID[s.ex])).map((s) => s.ex);
    expect(low(w), `${r.focus} ${r.format} ${r.seed}`).toEqual([]); expect(w.segments.reduce((a, s) => a + s.sec, 0)).toBe(1800);
    const i = w.segments.findIndex((s) => s.kind === 'work'); if (i > 0) { expect(low(swapExercise(w, w.segments[i].ex!, r, 1))).toEqual([]); expect(low(swapNow(w, i, r, 2))).toEqual([]); }
  }));
  it('uses equipment in every main move', () => {
    let on = 0, all = 0;
    each({ onlyGear: true, noFloor: true }, (r, w) => {
      const b = new Builder(r); all++; if (!b.geared) return; on++;
      const bare = (x: typeof w) => x.segments.filter((s) => s.kind === 'work' && !b.uses(BY_ID[s.ex!])).map((s) => s.ex);
      expect(bare(w), `${r.focus} ${r.format} ${r.seed}`).toEqual([]);
      const i = w.segments.findIndex((s) => s.kind === "work"); expect(bare(swapExercise(w, w.segments[i].ex!, r, 1)), JSON.stringify([r.focus, r.format, r.level, r.seed, w.segments[i].ex, [...new Set(w.segments.filter((s) => s.kind === "work").map((s) => s.ex))]])).toEqual([]); expect(bare(swapNow(w, i, r, 2))).toEqual([]);
    });
    expect(on / all).toBeGreaterThan(0.7);
  });
  it('falls back to bodyweight moves when there is no equipment', () => { const r = { ...none, sets: [], seats: [], mix: true, focus: 'strength', area: 'full', minutes: 30, format: '', level: 2, lowImpact: false, seed: 4, onlyGear: true } as Request; expect(new Builder(r).geared).toBe(false); expect(generate(r).segments.some((s) => s.kind === 'work')).toBe(true); });
  it('changes nothing when both are off', () => { const r = { ...none, sets: [db], seats: [], mix: true, focus: 'strength', area: 'full', minutes: 30, format: '', level: 2, lowImpact: false, seed: 4 } as Request; expect(generate({ ...r, noFloor: false, onlyGear: false })).toEqual(generate(r)); expect(EXERCISES.filter(onFloor).length).toBeGreaterThan(100); });
});
