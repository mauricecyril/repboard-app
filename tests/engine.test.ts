import { describe, expect, it } from 'vitest';
import { BY_ID, EXERCISES, nameOf, type Seat } from '../src/data/exercises.ts';
import { AUTO, FORMATS, generate, PARTS, swapExercise, type Part, type Area, type Focus, type Request } from '../src/engine/generate.ts';
import { allWeights, chooseWeight, inUse, loads, MODELS, newSet, setName, setsFor, step, withModel, type GearSet, type Level, type SetKind } from '../src/engine/weights.ts';
import { Player, repView, setOf } from '../src/engine/player.ts';
import { fromIso, planDays, planWorkout, weeklySets } from '../src/engine/plan.ts';
import { readToTv } from '../src/tv/protocol.ts';
import { CAST, decode, figureFor } from '../src/coach/figure.ts';
import { cycle, poseAt } from '../src/coach/pose.ts';

const PB = withModel(newSet('powerblock'), 'pro50'), KB: GearSet = { ...newSet('kettlebells'), unit: 'kg', list: [8, 12, 16, 24] }, RACK = [PB, KB, withModel(newSet('pbkettle'), 'pbk35'), newSet('barbell')];
const base: Request = { focus: 'hiit', minutes: 30, area: 'full', format: 'auto', level: 2, lowImpact: false, seats: ['bench', 'incline', 'decline'], bar: false, dips: false, rings: false, straps: false, bike: false, rope: false, wheel: false, ball: false, dome: false, rack: false, land: false, belt: false, hack: false, hyper: false, ghd: false, band: false, anchor: false, loop: false, step: false, sets: [PB], mix: true, seed: 1 };
const every = (fn: (r: Request) => void) => {
  let seed = 1;
  for (const focus of Object.keys(FORMATS) as Focus[]) for (const f of FORMATS[focus]) for (const minutes of [10, 15, 20, 30, 45, 60]) for (const level of [1, 2, 3] as Level[]) for (const area of (focus === 'strength' || focus === 'lean' ? ['full', 'upper', 'lower', 'push', 'pull'] : ['full']) as Area[])
    for (const kit of [0, 1, 2, 3]) fn({ ...base, vary: (kit % 3) as 0 | 1 | 2, focus, format: f.id, minutes, level, area, seed: seed++, lowImpact: kit === 0, sets: [[], [PB], RACK, [KB]][kit], seats: ([[], ['stool'], ['bench', 'incline'], ['chair']] as Seat[][])[kit], bar: kit % 2 === 0, dips: kit === 0, rings: kit === 2, straps: kit === 1, bike: kit === 2, rope: kit === 3, wheel: kit === 1, ball: kit === 0, dome: kit === 0, rack: kit === 2, land: kit === 2, belt: kit === 2, hack: kit === 1 || kit === 2, hyper: kit > 0, ghd: kit === 3, mix: kit !== 1 });
};

describe('generator', () => {
  it('lands exactly on the requested time and respects the kit', () => {
    const bad: string[] = []; let n = 0;
    every((r) => {
      const w = generate(r), tag = `${r.focus}/${r.format}/${r.minutes}/${r.level}/${r.area}/${r.seed}`;
      const want = (ok: boolean, what: string) => { if (!ok) bad.push(`${tag}: ${what}`); };
      const sum = (f: (s: (typeof w.segments)[0]) => boolean) => w.segments.filter(f).reduce((a, s) => a + s.sec, 0) / (r.minutes * 60);
      want(sum(() => true) === 1, 'total time');
      for (const s of w.segments) {
        want(s.sec > 0 && Number.isInteger(s.sec), 'whole seconds'); want(!!w.blocks[s.block], 'block');
        if (!s.ex) continue;
        const e = BY_ID[s.ex];
        want(!e.seat || (!!s.seat && e.seat.includes(s.seat) && (r.seats.includes(s.seat) || (r.focus === 'recovery' && s.seat === 'chair' && !r.seats.length))), `${e.id} needs a seat`); want(!e.rig || (e.rig === 'gym' || e.rig === 'mach' || e.rig === 'cable' || e.rig === 'smith' ? s.weight !== undefined : e.rig === 'bag' ? !!(r.bag || r.stand) : e.rig === 'wall' || (e.rig === 'band' ? r.band || r.loop : !!r[e.rig]) || (e.rig === 'straps' && r.rings && s.tool === 'rings')), `${e.id} needs ${e.rig}`); want(e.kb !== 'only' || s.weight !== undefined, `${e.id} without a kettlebell`); want(!e.bb || s.weight !== undefined, `${e.id} without a bar`); want(!r.lowImpact || !e.impact, `${e.id} jumps`);
        want(s.weight === undefined || setsFor(e, r.sets).some((x) => x.unit === s.unit && loads(e, x).includes(s.weight!)), `${e.id} weight ${s.weight}`);
        want(s.goal !== 'required' || s.reps! * s.repSec! <= s.sec + 0.01, `${e.id} reps do not fit`);
        want((s.goal !== 'required' && s.goal !== 'optional') || s.reps! > 0, `${e.id} reps`);
      }
      if (r.focus !== 'mobility') {
        const work = sum((s) => s.kind === 'work'), easy = sum((s) => s.kind === 'warm' || s.kind === 'cool');
        want(work > (r.focus === 'recovery' ? 0.02 : r.format === 'skills' ? 0.08 : r.focus === 'strength' ? 0.15 : r.minutes === 10 ? 0.2 : 0.24), `work share ${work}`); want(easy < 0.5 || r.focus === 'recovery', `easy share ${easy}`);
      }
      n++;
    });
    expect(bad.slice(0, 10)).toEqual([]); expect(n).toBeGreaterThan(2000);
  }, 90000);
  it('follows the user’s own sets, reps and timing', () => {
    const work = (r: Partial<Request>) => { const w = generate({ ...base, ...r }); expect(w.segments.reduce((a, s) => a + s.sec, 0)).toBe(w.minutes * 60); return w; };
    for (let seed = 0; seed < 25; seed++) {
      const a = work({ seed, focus: 'strength', format: 'straight', minutes: 45, tune: { ...AUTO, sets: 5, reps: 5, setRest: 120 } }), sets = a.segments.filter((s) => s.goal === 'required' && a.blocks[s.block].name === 'Lift 1');
      expect(sets).toHaveLength(5); expect(setOf(a, sets[2])).toEqual({ n: 3, of: 5 }); for (const s of a.segments) if (s.goal === 'required' && BY_ID[s.ex!].sides === 'both' && s.repSec! >= 1.3) expect(s.reps).toBe(5);
      expect(a.segments[a.segments.indexOf(sets[0]) + 1]).toMatchObject({ kind: 'rest', sec: 120 });
      const h = work({ seed, format: 'stations', tune: { ...AUTO, work: 30, rest: 20, sets: 2, ready: 20 } }); expect(h.segments[0].sec).toBe(20); for (const s of h.segments) if (s.kind === 'work') expect(s.sec).toBe(30);
      for (const focus of ['hiit', 'strength', 'cardio', 'lean', 'abs'] as Focus[]) for (const [warm, cool] of [[false, false], [true, false], [false, true]]) {
        const w = work({ seed, focus, tune: { ...AUTO, warm, cool } }); expect(w.segments.some((s) => s.kind === 'warm')).toBe(warm); expect(w.segments.some((s) => s.kind === 'cool')).toBe(cool); expect(w.segments.every((s) => !!w.blocks[s.block] && s.sec > 0 && (s.goal !== 'required' || s.reps! * s.repSec! <= s.sec + 0.01))).toBe(true); expect(w.segments[0].block).toBe(0);
      }
    }
  });
  it('aims at the chosen body parts', () => {
    const m = (e: string, p: Part[]) => p.some((x) => (PARTS[x].m as readonly string[]).some((y) => [...BY_ID[e].muscles, ...BY_ID[e].also].includes(y as never)));
    const bad: string[] = [];
    for (const p of [...(Object.keys(PARTS) as Part[]).map((x) => [x]), ['chest', 'back'], ['legs', 'calves', 'lowerback']] as Part[][]) for (const focus of ['strength', 'hiit', 'lean'] as Focus[]) for (const sets of [[], [PB], [KB]]) for (const level of [1, 2, 3] as Level[]) for (let seed = 0; seed < 4; seed++) {
      const w = generate({ ...base, focus, parts: p, sets, level, seats: [], seed }), ids = [...new Set(w.segments.filter((s) => s.kind === 'work').map((s) => s.ex!))];
      const off = ids.filter((x) => !m(x, p) && !(focus === 'lean' && BY_ID[x].pattern === 'cardio')); if (off.length) bad.push(`${p}/${focus}/${sets.length}/${level}: ${off}`); if (ids.length < 3) bad.push(`${p}/${focus}/${level}: only ${ids}`);
      if (w.segments.reduce((a, s) => a + s.sec, 0) !== 1800) bad.push(`${p}/${focus}: time`);
    }
    expect(bad.slice(0, 12)).toEqual([]); expect(generate({ ...base, focus: 'strength', parts: ['chest', 'back'] }).title).toMatch(/^Chest and back: /);
  }, 20000);
  it('is repeatable for a seed and varied across seeds', () => {
    expect(generate(base)).toEqual(generate(base));
    const seen = new Set<string>(); const recent: string[][] = [];
    for (let i = 0; i < 12; i++) { const ids = [...new Set(generate({ ...base, focus: 'strength', format: 'supersets', seed: i * 99, recent: [...recent] }).segments.filter((s) => s.kind === 'work').map((s) => s.ex!))]; recent.unshift(ids); ids.forEach((x) => seen.add(x)); }
    expect(seen.size).toBeGreaterThan(25);
  });
  it('mostly avoids the last session', () => {
    let over = 0, all = 0;
    for (let i = 0; i < 30; i++) { const a = generate({ ...base, seed: i }), A = new Set(a.segments.filter((s) => s.kind === 'work').map((s) => s.ex!)); const c = generate({ ...base, seed: i + 500, recent: [[...A]] }); const B = new Set(c.segments.filter((s) => s.kind === 'work').map((s) => s.ex!)); B.forEach((x) => { all++; if (A.has(x)) over++; }); }
    expect(over / all).toBeLessThan(0.15);
  });
  it('honours the target area', () => {
    for (let i = 0; i < 20; i++) for (const s of generate({ ...base, focus: 'strength', area: 'upper', seed: i }).segments) if (s.kind === 'work') expect(['push', 'press', 'pull', 'arms', 'core']).toContain(BY_ID[s.ex!].pattern);
  });
  it('swaps an exercise without changing the clock', () => {
    const w = generate({ ...base, focus: 'strength' });
    for (const id of new Set(w.segments.flatMap((s) => (s.ex ? [s.ex] : [])))) { const n = swapExercise(w, id, base, 3); expect(n.segments.map((s) => s.sec)).toEqual(w.segments.map((s) => s.sec)); expect(n.segments.some((s) => s.ex === id)).toBe(false); for (const s of n.segments) if (s.goal === 'required') expect(s.reps! * s.repSec!).toBeLessThanOrEqual(s.sec); }
  });
});
describe('weights', () => {
  it('lists every block dumbbell model with its published steps', () => {
    const w = (id: string, max = 999, kind: SetKind = 'powerblock') => allWeights({ ...withModel(newSet(kind), id), max });
    expect(w('sport24')).toEqual([3, 6, 9, 12, 15, 18, 21, 24]); expect(w('pro50')).toHaveLength(19);
    expect(w('elite90')).toEqual([5, 7.5, 10, 15, 17.5, 20, 25, 27.5, 30, 35, 37.5, 40, 45, 47.5, 50, 55, 57.5, 60, 65, 67.5, 70, 75, 77.5, 80, 85, 87.5, 90]);
    expect(w('pro100')).toEqual([5, 10, 15, 17.5, 20, 25, 27.5, 30, 35, 37.5, 40, 45, 47.5, 50, 55, 57.5, 60, 65, 67.5, 70, 75, 77.5, 80, 85, 87.5, 90, 95, 97.5, 100]);
    expect(w('com100')).toHaveLength(20); expect(w('com175')).toEqual([12.5, 20, 27.5, 35, 42.5, 50, 57.5, 65, 72.5, 80, 87.5, 95, 102.5, 110, 120, 125, 137.5, 145, 152.5, 160, 167.5, 175]);
    expect(w('sportexp', 50).pop()).toBe(50); expect(w('pbk62', 999, 'pbkettle')).toEqual([35, 44, 53, 62]);
    expect(MODELS.filter((m) => m.kind === 'powerblock')).toHaveLength(17);
    for (const m of MODELS) for (const c of m.caps ?? []) expect(m.weights, m.name).toContain(c);
  });
  it('lets people describe their own adjustable dumbbells', () => {
    const own = newSet('adjustable'), curl = BY_ID['curl'];
    expect(allWeights(own)).toEqual([5, 10, 15, 20, 25, 30, 35, 40, 45, 50]); expect(setName(own)).toBe('Adjustable dumbbells'); expect(setName({ ...own, name: 'Garage pair' })).toBe('Garage pair');
    const list: GearSet = { ...own, by: 'list', list: [24, 4, 8, 14] }; expect(allWeights(list)).toEqual([4, 8, 14, 24]); expect(chooseWeight(curl, [list], 2, 1, { v: 15, u: 'lb' })).toMatchObject({ weight: 14, tool: 'db' });
    const plates: GearSet = { ...own, by: 'plates', min: 5, list: [10, 5, 2.5] }; expect(allWeights(plates)).toEqual([5, 10, 15, 20, 25, 30, 35, 40]);
    expect(chooseWeight(curl, [plates], 2, 1, { v: 30, u: 'lb' })).toMatchObject({ weight: 30, plates: '10 + 2.5 lb each side' }); expect(chooseWeight(curl, [plates], 2, 1, { v: 5, u: 'lb' })!.plates).toBe('Empty handle');
    // A known model ignores what was typed before it was picked.
    expect(allWeights(withModel(list, 'bf1090'))[0]).toBe(10);
  });
  it('never suggests a removed weight, and steps between owned ones', () => {
    const w = [{ ...PB, removed: [35] }], g = BY_ID['goblet-squat'], lb = (v: number) => ({ v, u: 'lb' as const });
    expect(chooseWeight(g, w, 2, 1)!.weight).toBe(37.5);
    expect(step(g, w, lb(32.5), 1)).toEqual(lb(37.5)); expect(step(g, w, lb(50), 1)).toEqual(lb(50)); expect(step(g, w, lb(5), -1)).toEqual(lb(5));
    expect(chooseWeight(BY_ID['lateral-raise'], [{ ...newSet('dumbbells'), list: [40] }], 1, 1)).toBeNull();
  });
  it('picks across several sets, in each set’s own units', () => {
    expect(chooseWeight(BY_ID.swing, RACK, 2, 1)).toMatchObject({ tool: 'kb' }); expect(chooseWeight(BY_ID.curl, RACK, 2, 1)).toMatchObject({ tool: 'pb', unit: 'lb' });
    expect(chooseWeight(BY_ID.swing, [KB], 2, 1)).toMatchObject({ weight: 12, unit: 'kg' });
    // One kettlebell cannot load a move that needs two, and dumbbells cannot stand in for kettlebell moves.
    expect(chooseWeight(BY_ID.rdl, [KB], 2, 1)).toBeNull(); expect(chooseWeight(BY_ID.rdl, [{ ...KB, pair: true }], 2, 1)).toMatchObject({ tool: 'kb' }); expect(chooseWeight(BY_ID['kb-clean'], [PB], 2, 1)).toBeNull();
    expect(step(BY_ID.swing, [KB], { v: 12, u: 'kg' }, 1)).toEqual({ v: 16, u: 'kg' });
    expect(inUse(RACK, 'kb')).toHaveLength(2); expect(inUse(RACK, 'bw')).toHaveLength(0); expect(inUse([{ ...PB, on: false }])).toHaveLength(0);
  });
  it('keeps lifting sessions weighted when mixing is off', () => {
    for (let i = 0; i < 20; i++) for (const s of generate({ ...base, focus: 'strength', format: 'straight', mix: false, seed: i }).segments) if (s.goal === 'required' && BY_ID[s.ex!].pattern !== 'core') expect(s.weight, s.ex).toBeDefined();
  });
  it('builds kettlebell and calisthenics sessions', () => {
    const ids = (r: Partial<Request>) => new Set(Array.from({ length: 30 }, (_, seed) => generate({ ...base, focus: 'strength', level: 3, ...r, seed }).segments.filter((s) => s.kind === 'work').map((s) => s.ex!)).flat());
    const k = ids({ sets: [KB] }), c = ids({ sets: [], bar: true, dips: true });
    expect([...k].filter((x) => BY_ID[x].kb).length).toBeGreaterThan(12); expect(c.has('pull-up') && c.has('dip')).toBe(true); expect([...c].every((x) => BY_ID[x].kb !== 'only')).toBe(true);
  });
});
describe('exercise library', () => {
  it('has unique ids, three cues and sound movement data', () => {
    expect(new Set(EXERCISES.map((e) => e.id)).size).toBe(EXERCISES.length);
    for (const e of EXERCISES) {
      expect(e.cues).toHaveLength(3); expect(e.muscles.length).toBeGreaterThan(0); if (e.db) expect(e.load, e.id).toBeGreaterThan(0);
      for (let i = 0; i < 24; i++) { const s = poseAt(e.frames, (i / 24) * cycle(e.frames)).solved; for (const p of Object.values(s.pos)) { expect(Number.isFinite(p.x + p.y + p.z), e.id).toBe(true); expect(p.y, e.id).toBeGreaterThan(-0.1); } }
    }
  });
});

describe('player', () => {
  const at = (w: ReturnType<typeof generate>) => { let t = 0; const p = new Player(w, () => t); const ev: string[] = []; p.on((e) => ev.push(e)); p.playing = true; return { p, ev, go: (ms: number, step = 50) => { for (const end = t + ms; t < end;) { t += step; p.tick(); } } }; };
  it('runs a whole class to the second and fires each cue once', () => {
    const w = generate({ ...base, minutes: 10 }), { p, ev, go } = at(w);
    go(600_000); expect(p.done).toBe(true);
    expect(ev.filter((e) => e === 'segment')).toHaveLength(w.segments.length - 1); expect(ev.filter((e) => e === 'finish')).toHaveLength(1);
    expect(ev.filter((e) => e === 'count')).toHaveLength(w.segments.length * 3); expect(ev.filter((e) => e === 'half')).toHaveLength(w.segments.filter((s) => s.split).length);
  });
  it('catches up after sleeping, and follows a remote clock', () => {
    const w = generate(base), { p, go } = at(w); go(125_000, 125_000);
    let t = 125, i = 0; while (t >= w.segments[i].sec) t -= w.segments[i++].sec; expect(p.i).toBe(i); expect(p.left).toBeCloseTo(w.segments[i].sec - t);
    p.sync({ i: 9999, left: 1, playing: true, done: false }); expect(p.i).toBe(i); p.sync({ i: 3, left: 5, playing: false, done: false }); expect([p.i, p.left]).toEqual([3, 5]);
  });
  it('counts reps per side and stops at the target', () => {
    const s = { kind: 'work', sec: 40, ex: 'split-squat', block: 0, goal: 'required', reps: 10, repSec: 3, split: true } as const;
    expect(repView(s, 7)).toMatchObject({ n: 2, total: 5, side: 0 }); expect(repView(s, 16)).toMatchObject({ n: 5, done: true }); expect(repView(s, 23.5)).toMatchObject({ n: 1, side: 1 });
  });
});
describe('coach', () => {
  it('follows the preference, and random is steady per workout but mixed overall', () => {
    const r = Array.from({ length: 200 }, (_, i) => figureFor(CAST, `hiit-${i * 7919}`)), f = r.filter((x) => decode(x).sex === 'f').length;
    expect(decode(figureFor({ ...CAST, coach: 'f' }, 'x')).sex).toBe('f'); expect(decode(figureFor({ ...CAST, coach: 'm' }, 'x')).sex).toBe('m'); expect(figureFor(CAST, 'hiit-7919')).toBe(r[1]); expect(f).toBeGreaterThan(70); expect(f).toBeLessThan(130);
  });
});
describe('TV messages', () => {
  it('accepts a real workout and rejects anything malformed', () => {
    const w = generate(base), ok = readToTv(JSON.stringify({ t: 'load', workout: w, opt: { sound: true } }));
    expect(ok?.t === 'load' && ok.workout.segments).toEqual(JSON.parse(JSON.stringify(w.segments)).map((s: object) => expect.objectContaining(s)));
    for (const x of ['{', 'null', { t: 'cmd', c: 'rm' }, { t: 'load', workout: { ...w, segments: [{ ...w.segments[1], ex: '__proto__' }] } }, { t: 'load', workout: { ...w, segments: [{ ...w.segments[1], sec: 1e9 }] } }, { t: 'load', workout: { ...w, blocks: [] } }]) expect(readToTv(x)).toBeNull();
  });
});
describe('plan', () => {
  it('covers four weeks on the chosen days and eases off in week four', () => {
    const p = { goal: 'balanced' as const, days: [0, 2, 4], minutes: 30, seed: 5, start: '2026-12-29', done: {} }, d = planDays(p);
    expect(d).toHaveLength(12); expect(d[0].date).toBe('2026-12-30'); expect(d.every((x) => [1, 3, 5].includes(fromIso(x.date).getDay()))).toBe(true); expect(d[11].phase.name).toBe('Ease off');
    const { sets } = weeklySets(d.slice(0, 3).map((x) => planWorkout(p, x, base))); expect(sets.quads).toBeGreaterThan(0);
  });
});
describe('machines, rings and straps', () => {
  const M = newSet('machine');
  it('loads machine moves only from a stack with that station', () => {
    expect(chooseWeight(BY_ID['gym-pulldown'], [M], 2, 1)).toMatchObject({ tool: 'stack', unit: 'lb', weight: 80 });
    expect(chooseWeight(BY_ID['gym-pulldown'], [{ ...M, stations: ['press'] }], 2, 1)).toBeNull();
    expect(chooseWeight(BY_ID['gym-pulldown'], [PB], 2, 1)).toBeNull(); expect(chooseWeight(BY_ID['row'], [M], 2, 1)).toBeNull();
  });
  it('uses the machine, and rings in place of straps', () => {
    const ids = (r: Partial<Request>) => [...Array(12).keys()].flatMap((seed) => generate({ ...base, seats: [], focus: 'strength', format: 'supersets', seed, ...r }).segments.filter((s) => s.kind === 'work'));
    const gym = ids({ sets: [M] }); expect(new Set(gym.filter((s) => BY_ID[s.ex!].station).map((s) => s.ex)).size).toBeGreaterThan(8); expect(gym.every((s) => !BY_ID[s.ex!].station || s.weight! >= 10)).toBe(true);
    const rings = ids({ sets: [], rings: true }).filter((s) => BY_ID[s.ex!].rig === 'straps'); expect(rings.length).toBeGreaterThan(5); expect(rings.every((s) => s.tool === 'rings' && /^Ring/.test(nameOf(s.ex!, s.tool)))).toBe(true);
    expect(ids({ sets: [] }).some((s) => BY_ID[s.ex!].rig)).toBe(false);
  });
});

describe('barbells, targets and light sets', () => {
  const BB = newSet('barbell'), all: Request = { ...base, sets: [BB], rack: true, land: true, belt: true, hack: true, hyper: true, ghd: true, band: true, anchor: true, loop: true, step: true, dome: true };
  it('adds plates in pairs and says how to load them', () => {
    expect(allWeights({ ...BB, list: [10, 5] })).toEqual([45, 55, 65, 75]); expect(allWeights({ ...BB, unit: 'kg', min: 20, list: [2.5, 1.25] })).toEqual([20, 22.5, 25, 27.5]);
    const e = BY_ID['bb-squat'], c = chooseWeight(e, [BB], 2, 1)!; expect(c).toMatchObject({ weight: 135, tool: 'bb', plates: '45 lb each side' });
    expect(chooseWeight(BY_ID['lm-squat'], [BB], 2, 1)!).toMatchObject({ tool: 'plates', weight: 70, plates: expect.stringMatching(/^[\d. +]+ lb on the free end$/) });
    expect(chooseWeight(e, [PB], 2, 1)).toBeNull(); expect(chooseWeight(BY_ID.rdl, [BB], 2, 1)).toBeNull(); expect(step(e, [BB], { v: 135, u: 'lb' }, 1)).toEqual({ v: 140, u: 'lb' });
  });
  it('uses every new piece of equipment, and none without it', () => {
    const got = new Set<string>(); for (let seed = 0; seed < 150; seed++) for (const focus of ['strength', 'abs', 'hiit'] as Focus[]) { for (const s of generate({ ...all, focus, seed, minutes: 45 }).segments) if (s.ex) got.add(BY_ID[s.ex].rig ?? ''); for (const s of generate({ ...base, focus, seed }).segments) if (s.ex) expect(BY_ID[s.ex].bb ?? BY_ID[s.ex].rig).toBeUndefined(); }
    for (const x of ['rack', 'land', 'belt', 'hack', 'hyper', 'ghd', 'dome']) expect(got.has(x), x).toBe(true);
  }, 20000);
  it('puts lighter lifts in the warm-up and cool-down and still ends on time', () => {
    let n = 0; for (let seed = 0; seed < 120; seed++) for (const minutes of [10, 20, 45]) for (const [warmLoad, coolLoad] of [[true, true], [true, false], [false, true]]) {
      const w = generate({ ...all, sets: [PB, BB], focus: seed % 3 ? 'strength' : 'hiit', seed, minutes, tune: { ...AUTO, warmLoad, coolLoad, cool: seed % 5 > 0, light: 50, lightReps: 8 } }); expect(w.segments.reduce((a, s) => a + s.sec, 0)).toBe(minutes * 60);
      for (const s of w.segments) { expect(Number.isInteger(s.sec) && s.sec > 0).toBe(true); if (s.kind !== 'work' && s.weight !== undefined) { n++; expect(s.kind === 'warm' ? warmLoad : coolLoad).toBe(true); if (!/^wt-|^(db-good-morning|calf-raise)$/.test(s.ex!)) expect(s.reps! / (s.split ? 2 : 1)).toBeLessThanOrEqual(8); if (s.reps) expect(s.reps * s.repSec!).toBeLessThan(s.sec + 0.001); const m = w.segments.filter((x) => x.kind === 'work' && x.ex === s.ex && x.weight).map((x) => x.weight!); if (m.length) expect(s.weight).toBeLessThan(Math.max(...m)); } }
    } expect(n).toBeGreaterThan(300);
  }, 20000);
  it('starts where the user says and counts their target reps', () => {
    const r: Request = { ...all, focus: 'strength', format: 'straight', minutes: 60, mix: false }; let n = 0;
    for (let seed = 0; seed < 40; seed++) for (const s of generate({ ...r, seed, saved: { 'bb-squat': { v: 185, u: 'lb' } }, goals: { 'bb-squat': { r: 5 } } }).segments) if (s.kind === 'work' && s.ex === 'bb-squat') { n++; expect(s.weight).toBe(185); expect(s.reps).toBe(5); }
    expect(n).toBeGreaterThan(5); const pick = (start: number) => generate({ ...r, seed: 3, start }).segments.find((s) => s.weight)!; expect(pick(0.75).weight!).toBeLessThan(pick(1.25).weight!);
  });
  it('skips the rest of a part', () => {
    const w = generate({ ...base, seed: 5 }), p = new Player(w, () => 0); p.skip(1); expect(p.seg.kind).toBe('warm'); p.skipPart(); expect(p.seg.block).toBe(1); let end = 0; p.on((e) => { if (e === 'finish') end++; }); while (p.seg.kind !== 'cool') p.skipPart(); p.skipPart(); expect(end).toBe(1); expect(p.done).toBe(true);
  });
});
