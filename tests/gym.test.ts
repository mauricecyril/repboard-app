import { describe, expect, it } from 'vitest';
import { BY_ID, EXERCISES, HITS, RIDES } from '../src/data/exercises.ts';
import { fit as fitTo, ABLE } from '../src/engine/able.ts';
import { FORMATS, generate, type Focus, type Request } from '../src/engine/generate.ts';
import { kind } from '../src/engine/joints.ts';
import { MODELS, newSet, setsFor, withModel, RIDE, type Ride } from '../src/engine/weights.ts';

const FULL = withModel(newSet('club'), 'full');
const base: Request = { focus: 'strength', minutes: 40, area: 'full', format: 'auto', level: 2, lowImpact: false, seats: [], bar: false, dips: false, rings: false, straps: false, bike: false, rope: false, wheel: false, ball: false, dome: false, rack: false, land: false, belt: false, hack: false, hyper: false, ghd: false, band: false, anchor: false, loop: false, step: false, sets: [FULL], mix: false, seed: 1 };
const ALL = { rower: true, tread: true, ellip: true, stairs: true, airbike: true, bag: true, jab: true, dend: true, speed: true, kicks: true, bike: true, rope: true };
const rigs = (r: Request) => [...new Set(generate(r).segments.flatMap((s) => (s.kind === 'work' && s.ex ? [BY_ID[s.ex].rig] : [])))];

describe('the commercial gym', () => {
  it('gives every machine move a machine that fits it', () => {
    const l = EXERCISES.filter((e) => e.rig === 'cable' || e.rig === 'mach' || e.rig === 'smith'); expect(l.length).toBeGreaterThan(50);
    for (const e of l) expect(setsFor(e, [FULL]).length, e.id).toBe(1);
    for (const m of MODELS.filter((x) => x.kind === 'club' && x.id !== 'custom')) expect(EXERCISES.some((e) => setsFor(e, [withModel(newSet('club'), m.id)]).length), m.id).toBe(true);
  });
  it('builds strength on machines alone, with a weight each time', () => {
    for (let seed = 1; seed < 40; seed++) for (const s of generate({ ...base, seed }).segments) if (s.ex && ['cable', 'mach', 'smith'].includes(BY_ID[s.ex].rig ?? '')) expect(s.weight, s.ex).toBeGreaterThan(0);
    expect(rigs(base).some((x) => x === 'cable' || x === 'mach' || x === 'smith')).toBe(true);
  });
  it('stays on one cardio machine and one bag in a workout', () => {
    for (const focus of ['cardio', 'hiit', 'lean'] as Focus[]) for (const f of FORMATS[focus]) for (let seed = 1; seed < 12; seed++) { const l = rigs({ ...base, ...ALL, focus, format: f.id, seed }); expect(l.filter((x) => RIDES.has(x)).length, `${f.id} ${seed}`).toBeLessThan(2); expect(l.filter((x) => HITS.has(x)).length).toBeLessThan(2); }
  });
  it('does the cardio on what was picked', () => {
    for (const k of Object.keys(RIDE) as Ride[]) { const l = rigs({ ...base, ...ALL, focus: 'cardio', cardioOn: k }); expect(l.some((x) => (k === 'box' ? HITS.has(x) : x === k)), k).toBe(true); }
  });
  it('asks before kicks', () => {
    for (let seed = 1; seed < 40; seed++) for (const s of generate({ ...base, focus: 'hiit', bag: true, seed }).segments) if (s.ex) expect(BY_ID[s.ex].rig === 'bag' && BY_ID[s.ex].on === 'feet').toBe(false);
  });
  it('keeps bags and moving belts away from bodies they do not suit', () => {
    for (const e of EXERCISES) { if (HITS.has(e.rig)) { expect(fitTo(e, { ...ABLE, preg: 1 }), e.id).toBeNull(); expect(kind(e, { shoulder: 2 }) && e.on !== 'feet', e.id).toBe(false); } if (e.rig === 'tread' || e.rig === 'stairs') expect(fitTo(e, { ...ABLE, balance: true }), e.id).toBeNull(); }
    expect(kind(BY_ID['leg-press'], { knee: 2 })).toBe(false); expect(kind(BY_ID['smith-squat'], { neck: 1 })).toBe(false); expect(kind(BY_ID['ellip-easy'], { knee: 1 })).toBe(true); expect(kind(BY_ID['machine-hip-in'], { groin: 1 })).toBe(false);
  });
});
