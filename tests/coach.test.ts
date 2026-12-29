import { describe, expect, it } from 'vitest';
import { CAST, decode, encode, figureFor, FIRST, sexOf, STYLES, type CoachPref, type Style } from '../src/coach/figure.ts';
import { BY_ID, EXERCISES, familyOf } from '../src/data/exercises.ts';
import { ABLE, type Preg } from '../src/engine/able.ts';
import { AUTO, generate, swapNow } from '../src/engine/generate.ts';
import { closest, newSet, toolFor, toolsFor } from '../src/engine/weights.ts';

describe('coach', () => {
  it('is a pregnant woman whenever pregnancy is set, whatever was chosen', () => {
    for (const preg of [1, 2, 3, 4] as Preg[]) for (const coach of ['m', 'f', 'random'] as CoachPref[]) for (const style of Object.keys(STYLES) as Style[]) for (const mix of [true, false]) for (const k of ['a', 'b', 7]) {
      const s = decode(figureFor({ ...CAST, coach, style, mix, able: { ...ABLE, preg } }, k)); expect(s.sex).toBe('f'); expect(s.able?.preg).toBe(preg); expect(s.style).toBe(style);
    }
    expect(sexOf({ coach: 'm', able: { ...ABLE } })).toBe('m');
    expect(decode(encode({ sex: 'm', ...FIRST.m, style: 'studio', glow: 'red', able: { ...ABLE, preg: 2 } })).sex).toBe('f');
  });
  it('has whole arms and legs unless the settings say otherwise', () => { for (const coach of ['m', 'f'] as const) expect(decode(figureFor({ ...CAST, coach, able: { ...ABLE } }, 1)).able).toBeUndefined(); });
});
describe('kettlebells', () => {
  const kb = { ...newSet('kettlebells'), pair: true }, db = newSet('dumbbells'), req = { focus: 'strength' as const, area: 'full' as const, minutes: 45, format: '', level: 2 as const, lowImpact: false, seats: ['bench' as const], bar: false, dips: false, straps: false };
  it('are what the coach holds when they are all the user has', () => { for (const e of EXERCISES) if (e.db) expect(toolFor(e, [kb]), e.id).toBe('kb'); });
  it('can be looked at when dumbbells are there too', () => { expect(toolsFor(BY_ID['goblet-squat'], [db, kb])).toEqual(['db', 'kb']); expect(toolsFor(BY_ID['bb-row'], [db, kb])).toEqual([]); });
  it('take turns with dumbbells in workouts', () => {
    const n: Record<string, number> = {}; for (let seed = 1; seed < 25; seed++) for (const s of generate({ ...req, seed, sets: [db, kb] } as never).segments) if (s.kind === 'work' && s.tool) n[s.tool] = (n[s.tool] ?? 0) + 1;
    expect(n.kb / (n.kb + n.db)).toBeGreaterThan(0.25); expect(n.db / (n.kb + n.db)).toBeGreaterThan(0.25);
  });
});
describe('machine variations', () => {
  it('change the stance or the grip of cable moves', () => { for (const id of ['cable-press', 'cable-row', 'cable-fly', 'cable-face-pull', 'cable-rope-curl']) { const l = familyOf(BY_ID[id]).map((v) => v.id.split('~')[1]); expect(l).toContain('tower-kneel'); expect(l).toContain('tower-one'); expect(l.length).toBeGreaterThan(8); } });
});
describe('light weights in the cool-down', () => {
  const pb = newSet('powerblock'), gym = newSet('machine'), kb = newSet('kettlebells'), bar = newSet('barbell'), tune = { ...AUTO, coolLoad: true }, base = { focus: 'strength' as const, area: 'full' as const, format: '', level: 2 as const, lowImpact: false, seats: ['bench' as const], bar: false, dips: false, straps: false, tune };
  const cool = (sets: unknown[], hand: unknown[], minutes: number, seed: number, focus = 'strength') => generate({ ...base, focus, sets, hand, minutes, seed } as never);
  it('reach every move, on machine, barbell, bodyweight and kettlebell days too', () => {
    for (const [sets, hand] of [[[pb], [pb]], [[gym], [pb]], [[bar], [pb]], [[], [pb]], [[kb], [kb]]]) for (const focus of ['strength', 'hiit', 'cardio', 'lean', 'abs']) for (const minutes of [10, 30, 45]) for (let seed = 1; seed < 6; seed++) {
      const l = cool(sets, hand, minutes, seed, focus).segments.filter((s) => s.kind === 'cool'); expect(l.length).toBeGreaterThan(0); for (const s of l) expect(s.weight, `${focus} ${minutes} ${seed} ${s.ex}`).toBeGreaterThan(0);
    }
  }, 20000);
  it('stay when a stretch is swapped', () => {
    const w = cool([pb], [pb], 30, 3), i = w.segments.findIndex((s) => s.kind === 'cool' && s.ex!.startsWith('wt-')), r = { ...base, sets: [pb], hand: [pb], minutes: 30, seed: 3 } as never, n = swapNow(w, i, r, 1).segments[i];
    expect(n.ex).not.toBe(w.segments[i].ex); expect(n.weight).toBeGreaterThan(0); expect(n.sec).toBe(w.segments[i].sec);
  });
});
describe('one weight for many moves', () => {
  it('gives each move the closest weight that is there', () => {
    const pb = newSet('powerblock'), a = closest(BY_ID['curl'], [pb], 2, { v: 21, u: 'lb' })!; expect(a.v).toBeGreaterThan(14); expect(a.v).toBeLessThanOrEqual(21.3);
    expect(closest(BY_ID['curl'], [pb], 2, { v: 1, u: 'lb' })).toBeNull(); expect(closest(BY_ID['curl'], [pb], 2, { v: 500, u: 'lb' })!.v).toBeLessThanOrEqual(50);
  });
});
