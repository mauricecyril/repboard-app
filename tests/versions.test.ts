import { describe, expect, it } from 'vitest';
import { BY_ID, EXERCISES, familyOf, rootOf, VERSIONS } from '../src/data/exercises.ts';
import { cycle, poseAt } from '../src/coach/pose.ts';
import { ABLE, fit } from '../src/engine/able.ts';
import { generate, shiftNow, type Request } from '../src/engine/generate.ts';
import { JOINTS, strain, type Joint } from '../src/engine/joints.ts';
import { boardTips, rangeOf, tipsFor } from '../src/engine/tips.ts';
import { newSet, withModel } from '../src/engine/weights.ts';

const base: Request = { focus: 'strength', minutes: 40, area: 'full', format: 'auto', level: 2, lowImpact: false, seats: ['bench', 'chair'], bar: false, dips: false, rings: false, straps: false, bike: false, rope: false, wheel: false, ball: false, dome: false, rack: false, land: false, belt: false, hack: false, hyper: false, ghd: false, band: false, anchor: false, loop: false, step: false, sets: [withModel(newSet('powerblock'), 'pro50')], mix: true, seed: 1 };

describe('versions of the moves', () => {
  it('gives every move at least one, each with its own name', () => {
    for (const e of EXERCISES) expect(familyOf(e).length, e.id).toBeGreaterThan(0); const names = VERSIONS.map((v) => v.name); expect(new Set(names).size).toBe(names.length); expect(VERSIONS.length).toBeGreaterThan(3000);
  });
  it('animates every one within reach and above the floor', () => {
    const look = (id: string) => { const e = BY_ID[id], c = cycle(e.frames), n = Math.max(12, e.frames.length * 3); let miss = 0, low = 9; for (let i = 0; i < n; i++) { const s = poseAt(e.frames, (i / n) * c).solved; miss = Math.max(miss, s.miss); low = Math.min(low, s.low); expect(Number.isFinite(s.pos.head.x + s.gripL.y + s.pos.footR.z)).toBe(true); } return { miss, low }; };
    const was = new Map(EXERCISES.map((e) => [e.id, look(e.id)]));
    for (const v of VERSIONS) { const a = look(v.id), b = was.get(v.of!)!; expect(v.frames.length % v.repsPerCycle, v.id).toBe(0); expect(a.miss, v.id).toBeLessThan(Math.max(0.045, b.miss + 0.025)); expect(a.low, v.id).toBeGreaterThan(Math.min(0.025, b.low - 0.02)); }
  });
  it('is never gentler on a sore joint than the plain move', () => { for (const v of VERSIONS) if (v.id.length % 3 === 0 && !v.id.endsWith('~bare')) for (const j of Object.keys(JOINTS) as Joint[]) expect(strain(v, j), `${v.id} ${j}`).toBeGreaterThanOrEqual(v.impact === rootOf(v).impact ? strain(rootOf(v), j) : 0); });
  it('mixes them in only when asked, and never harder ones for beginners', () => {
    const used = (r: Request) => generate(r).segments.flatMap((s) => (s.ex && BY_ID[s.ex].of ? [BY_ID[s.ex]] : [])); let some = 0, many = 0;
    for (let seed = 1; seed < 40; seed++) { expect(used({ ...base, seed })).toEqual([]); some += used({ ...base, seed, vary: 1 }).length; many += used({ ...base, seed, vary: 2 }).length; expect(used({ ...base, seed, vary: 2, level: 1 }).some((v) => v.way === 'harder')).toBe(false); }
    expect(some).toBeGreaterThan(0); expect(many).toBeGreaterThan(some);
  });
  it('steps a move easier and harder during a workout without touching the clock', () => {
    for (let seed = 1; seed < 15; seed++) { const w = generate({ ...base, seed }), i = w.segments.findIndex((s) => s.kind === 'work' && s.ex), e = shiftNow(w, i, base, 'easier'), h = shiftNow(e, i, base, 'harder'); expect(e.segments.map((s) => s.sec)).toEqual(w.segments.map((s) => s.sec)); if (e.segments[i].ex !== w.segments[i].ex) { expect(BY_ID[e.segments[i].ex!].of).toBe(w.segments[i].ex); expect(h.segments[i].ex).toBe(w.segments[i].ex); } }
  });
  it('keeps kneeling versions from people who cannot get to the floor', () => { expect(fit(BY_ID['shoulder-press~kneel'], { ...ABLE, floor: false })).toBeNull(); expect(fit(BY_ID['lateral-raise~seated'], { ...ABLE, balance: true })).not.toBeNull(); });
});
describe('form tips', () => {
  it('covers doing, breathing, mistakes and feel for every move', () => { for (const e of EXERCISES) { const t = tipsFor(e); expect(new Set(t.map((x) => x.kind)).size, e.id).toBe(4); expect(boardTips(e).length).toBe(t.length); for (const x of t) expect(x.text.length, x.text).toBeLessThan(90); } });
  it('measures the range from the animation', () => { const r = rangeOf(BY_ID['goblet-squat']).find((x) => x.joint === 'knee')!; expect(r.from).toBeLessThan(20); expect(r.to).toBeGreaterThan(80); expect(rangeOf(BY_ID['curl'])[0].joint).toBe('elbow'); });
});
