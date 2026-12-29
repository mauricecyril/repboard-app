import { describe, expect, it } from 'vitest';
import { cycle } from '../src/coach/pose.ts';
import { BY_ID, EXERCISES } from '../src/data/exercises.ts';
import { buildCustom, fromTemplate, fromWorkout, missing, newBlock, newId, newMove, readCustoms, TEMPLATES, type Custom } from '../src/engine/custom.ts';
import { AUTO, FORMATS, generate, type Request } from '../src/engine/generate.ts';
import { mainSets, planned } from '../src/engine/log.ts';
import { canTempo, lighten, NORMAL, phaseAt, readPace, readTempo, steps, TEMPOS, tempoOf, total, type TempoId } from '../src/engine/tempo.ts';
import { newSet, withModel } from '../src/engine/weights.ts';
import { readToTv } from '../src/tv/protocol.ts';
import { slim } from '../src/tv/roku.ts';

const base: Request = { focus: 'tempo', minutes: 30, area: 'full', format: 'auto', level: 2, lowImpact: false, seats: ['bench'], bar: true, dips: false, rings: false, straps: false, bike: false, rope: false, wheel: false, ball: false, dome: false, rack: false, land: false, belt: false, hack: false, hyper: false, ghd: false, band: false, anchor: false, loop: false, step: false, sets: [withModel(newSet('powerblock'), 'pro50')], mix: true, seed: 1 };
const { focus: _f, area: _a, minutes: _m, seed: _s, format: _o, ...kit } = base;
const secs = (w: { segments: { sec: number }[] }) => w.segments.reduce((a, s) => a + s.sec, 0);

describe('tempo', () => {
  it('keeps every part of a rep for as long as it was set, in order', () => {
    const t = readTempo({ down: 3.25, hold: 0.5, up: 1.05, top: 0.75 }); expect(total(t)).toBe(5.55);
    for (const e of EXERCISES.filter(canTempo)) for (let r = 0; r < e.repsPerCycle; r++) {
      const l = steps(e, t, r); expect(l.reduce((a, s) => a + s.sec, 0), e.id).toBeCloseTo(5.55, 5); for (const p of ['down', 'hold', 'up', 'top'] as const) expect(l.reduce((a, s) => a + (s.phase === p ? s.sec : 0), 0), `${e.id} ${p}`).toBeCloseTo(t[p], 5);
      const c = cycle(e.frames); for (let i = 1; i < l.length; i++) { const gap = Math.abs(l[i].a - l[i - 1].b) % c; expect(Math.min(gap, c - gap), e.id).toBeCloseTo(0, 5); }
    }
  });
  it('lowers first in a squat and lifts first in a curl', () => { expect(steps(BY_ID.squat, NORMAL)[0].phase).toBe('down'); expect(steps(BY_ID.curl, NORMAL)[0].phase).toBe('up'); expect(phaseAt(BY_ID.squat, NORMAL, 3.2)!.phase).toBe('hold'); });
  it('refuses nonsense and suggests less weight for slower reps', () => { const t = readTempo({ down: -4, hold: NaN, up: 1e9, top: 'x' as unknown as number }); expect(t.down).toBeGreaterThanOrEqual(0.2); expect(t.up).toBeLessThanOrEqual(30); expect(Number.isFinite(total(t))).toBe(true); expect(lighten(tempoOf('slow'))).toBeLessThan(lighten(tempoOf('strong'))); expect(readPace({ style: 'x' as never })).toMatchObject({ style: 'bar', fill: 'rep' }); });
  it('is a workout type of its own, and an option in every other', () => {
    for (const f of FORMATS.tempo) for (const minutes of [10, 20, 45]) for (const id of Object.keys(TEMPOS) as TempoId[]) {
      const w = generate({ ...base, format: f.id, minutes, tune: { ...AUTO, tempo: tempoOf(id) } }), slow = w.segments.filter((s) => s.kind === 'work' && s.tempo); expect(secs(w)).toBe(minutes * 60); expect(slow.length, `${f.id} ${id}`).toBeGreaterThan(0);
      for (const s of slow) if (s.reps && s.repSec) expect(s.sec, `${f.id} ${id} ${s.ex}`).toBeGreaterThanOrEqual(s.reps * s.repSec - 1);
    }
    for (const focus of ['hiit', 'strength', 'lean', 'abs'] as const) { const r = { ...base, focus }; expect(generate({ ...r, tune: { ...AUTO, slow: true } }).segments.some((s) => s.tempo), focus).toBe(true); expect(generate(r).segments.some((s) => s.tempo), focus).toBe(false); }
  });
  it('reaches the TV unchanged', () => { const w = generate(base), m = readToTv(JSON.stringify({ t: 'load', workout: w, opt: { figure: 'f', look: 'classic', buzzer: 'arena', count: 3, sound: true, voice: false, volume: 0.8, pace: { style: 'both', fill: 'lift', size: 'l', tick: true } } })); expect(m).toMatchObject({ t: 'load', opt: { pace: { style: 'both', fill: 'lift', size: 'l', tick: true } } }); if (m?.t === 'load') expect(m.workout.segments.map((s) => s.tempo)).toEqual(w.segments.map((s) => s.tempo)); });
});
describe('light weights in the warm-up and cool-down', () => {
  it('shows a weighted move with its weight in every slot', () => {
    for (const focus of ['hiit', 'strength', 'lean', 'cardio', 'abs', 'tempo'] as const) for (let seed = 1; seed < 9; seed++) {
      const w = generate({ ...base, focus, seed, tune: { ...AUTO, warmLoad: true, coolLoad: true } }); expect(secs(w)).toBe(1800);
      for (const s of w.segments.filter((x) => x.kind === 'warm' || x.kind === 'cool')) if (s.ex) expect(s.weight, `${focus} ${seed} ${s.ex}`).toBeGreaterThan(0);
    }
  });
});
describe('custom workouts', () => {
  const c = (): Custom => ({ id: newId(), name: 'Mine', focus: 'strength', warm: 5, cool: 3, at: 1, blocks: [{ ...newBlock(), rounds: 4, rest: 45, moves: [{ ex: 'goblet-squat', reps: [12, 10, 8], tempo: { down: 4, hold: 1.5, up: 1, top: 0 } }, { ...newMove('plank') }] }] });
  it('plays the sets, reps and timing that were typed', () => {
    const w = buildCustom(c(), kit), sq = w.segments.filter((s) => s.kind === 'work' && s.ex === 'goblet-squat'); expect(sq.map((s) => s.reps)).toEqual([12, 10, 8, 8]); expect(sq[0]).toMatchObject({ tempo: { down: 4, hold: 1.5, up: 1, top: 0 }, repSec: 6.5 }); expect(sq[0].sec).toBeGreaterThanOrEqual(78); expect(w.segments.filter((s) => s.ex === 'plank' && s.kind === 'work')).toHaveLength(4);
    expect(missing(c(), kit)).toEqual([]); expect(missing(c(), { ...kit, sets: [] }).length).toBe(1);
  });
  it('reads back what it saved and drops what it does not know', () => { const x = c(); expect(readCustoms(JSON.parse(JSON.stringify([x])))[0]).toMatchObject({ name: 'Mine', blocks: [{ rounds: 4, rest: 45, moves: [{ ex: 'goblet-squat', reps: [12, 10, 8] }, { ex: 'plank' }] }] }); expect(readCustoms([{ ...x, blocks: [{ rounds: 1e9, moves: [{ ex: 'nope' }, { ex: 'plank', sec: 1e9 }] }] }])[0].blocks[0]).toMatchObject({ rounds: 20, moves: [{ ex: 'plank', sec: 1800 }] }); expect(readCustoms('x')).toEqual([]); });
  it('makes every template and any generated workout editable', () => { for (const t of TEMPLATES) for (const sets of [kit.sets, []]) { const w = buildCustom(fromTemplate(t.id, { ...kit, sets }), { ...kit, sets }); expect(w.segments.some((s) => s.kind === 'work'), t.id).toBe(true); expect(w.segments.every((s) => s.sec > 0)).toBe(true); } const g = generate({ ...base, focus: 'strength', format: 'supersets' }), again = buildCustom(fromWorkout(g), kit); expect([...new Set(again.segments.filter((s) => s.kind === 'work').map((s) => s.ex))].sort()).toEqual([...new Set(g.segments.filter((s) => s.kind === 'work').map((s) => s.ex))].sort()); });
  it('judges progress by the full sets, not the drop sets', () => { const x = c(); x.blocks[0].moves = [{ ex: 'bench-press', reps: [8] , last: 'drop' }]; const w = buildCustom(x, kit), did = new Set(w.segments.map((_, i) => i)), l = planned(w, did)[0], m = mainSets(w, did, l)!; expect(m.want).toBe(8); expect(m.sets.every((s) => s.r === 8 && s.v === m.seg.weight)).toBe(true); expect(l.sets.length).toBeGreaterThan(m.sets.length); });
});
describe('Roku', () => {
  it('gets every word, number and picture it needs, in lowercase keys', () => {
    const w = generate({ ...base, tune: { ...AUTO, warmLoad: true } }), { msg, shots } = slim({ t: 'load', workout: w, opt: { figure: 'f', look: 'classic', buzzer: 'arena', count: 3, sound: true, voice: false, volume: 0.8 } } as Parameters<typeof slim>[0]);
    expect(msg.segs.map((s) => s.sec)).toEqual(w.segments.map((s) => s.sec)); for (const s of msg.segs) for (const k of [s.key, s.key2]) if (k) expect(shots.has(k) && msg.moves[k].cyc > 0).toBe(true);
    const keys = (v: unknown): string[] => (Array.isArray(v) ? v.flatMap(keys) : v && typeof v === 'object' ? Object.entries(v).flatMap(([k, x]) => [k, ...keys(x)]) : []); expect(keys(msg).filter((k) => k !== k.toLowerCase())).toEqual([]);
    expect(msg.segs.find((s) => s.steps.length)!.steps[0].map((x) => x.say)).toContain('Lower'); expect(JSON.stringify(msg).length).toBeLessThan(200000);
  });
});
