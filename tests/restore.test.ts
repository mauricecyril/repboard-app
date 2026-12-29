import { describe, expect, it } from 'vitest';
import { CAST, decode, encode, HAIRS, LOOKS, STYLES, type Style } from '../src/coach/figure.ts';
import { BY_ID } from '../src/data/exercises.ts';
import { backup, readBackup } from '../src/engine/export.ts';
import { generate, swapNow, type Request } from '../src/engine/generate.ts';
import { PRO, readPro, readScreen, SCREEN } from '../src/engine/pro.ts';
import { tidy } from '../src/engine/tidy.ts';
import { zoneOf } from '../src/engine/zones.ts';
import { addProfile, everyone, get, profiles, request, restore, set, setSettings, switchProfile, useSettings } from '../src/store.ts';

const entry = (at: string) => ({ at, title: 'T', focus: 'strength' as const, minutes: 30, ex: [], lifts: {} });
describe('backups', () => {
  it('brings back every profile, on another platform too', () => {
    set({ history: [entry('2026-01-05T18:00:00.000Z')] }); setSettings({ level: 3, style: 'ink', pro: { ...PRO, good: 4, skip: ['burpee'] } });
    const text = backup(everyone(), [], 'full', 'test'), b = readBackup(text)!; expect(b.version).toBe(2); expect(b.profiles.length).toBe(profiles().list.length);
    set({ history: [] }); setSettings({ level: 1, style: 'real', pro: PRO }); restore(b.profiles, 'replace');
    expect(get().history.map((e) => e.at)).toEqual(['2026-01-05T18:00:00.000Z']); expect(get().settings).toMatchObject({ level: 3, style: 'ink', pro: { good: 4, skip: ['burpee'] } }); expect(request().avoid).toContain('burpee');
  });
  it('combines without losing newer workouts or doubling old ones', () => {
    set({ history: [entry('2026-01-05T18:00:00.000Z')] }); const b = readBackup(backup(everyone(), [], 'full', 'test'))!;
    set({ history: [entry('2026-02-01T18:00:00.000Z'), ...get().history] }); const n = profiles().list.length; restore(b.profiles, 'join');
    expect(get().history.map((e) => e.at)).toEqual(['2026-02-01T18:00:00.000Z', '2026-01-05T18:00:00.000Z']); expect(profiles().list.length).toBe(n);
  });
  it('adds people as new and keeps the ones here', () => {
    const b = readBackup(backup(everyone(), [], 'full', 'test'))!, n = profiles().list.length; restore(b.profiles, 'add'); expect(profiles().list.length).toBe(n + b.profiles.length);
  });
  it('takes settings alone and leaves the workouts', () => { set({ history: [entry('2026-03-01T18:00:00.000Z')] }); useSettings({ settings: { level: 1, style: 'water', nonsense: 1 } }); expect(get().settings).toMatchObject({ level: 1, style: 'water' }); expect(get().history.length).toBe(1); });
  it('refuses what is not a backup', () => { for (const t of ['', '[]', 'null', '{"version":2}', '{"profiles":[]}', '{"version":2,"profiles":"x"}']) expect(readBackup(t)).toBeNull(); });
  it('survives a damaged record', () => {
    const s = tidy({ history: [null, 5, { at: 'x' }, entry('2026-01-05T18:00:00.000Z')], settings: { level: 'high', volume: 40, look: 'classic', gear: 3, pro: { zones: [90, 10] } }, body: 'none' }, get()); expect(s.history.length).toBe(1); expect(s.settings.level).toBeUndefined(); expect(s.settings.look).toBe('classic');
    useSettings({ settings: { gear: 'x', pro: { zones: [90, 10, 1], skip: [4, 'plank', 'gone'] }, looks: { f: null } } }); expect(get().settings.pro.zones).toEqual(PRO.zones); expect(get().settings.pro.skip).toEqual(['plank']); expect(get().settings.looks.f.hair in HAIRS).toBe(true); expect(Array.isArray(get().settings.gear.sets)).toBe(true);
  });
  it('switches people safely', () => { addProfile('B', false); const id = profiles().active; expect(get().history).toEqual([]); switchProfile(profiles().list[0].id); expect(profiles().active).not.toBe(id); });
});
describe('fine settings', () => {
  it('stay inside sensible limits', () => { expect(readPro({ good: 99, jump: 'x', rate: 0, zones: [60, 70, 80, 90] })).toMatchObject({ good: 5, jump: 11, rate: 0.6 }); expect(readPro(null)).toEqual(PRO); expect(readScreen('x')).toEqual(SCREEN); expect(readScreen({ keep: 500, fps: 30 })).toMatchObject({ keep: 30, fps: 30 }); });
  it('keep the usual zones', () => { expect([100, 120, 140, 160, 180].map((b) => zoneOf(b, 200))).toEqual([0, 1, 2, 3, 4]); });
});
describe('coaches', () => {
  it('travel as text in every style', () => { for (const style of Object.keys(STYLES) as Style[]) for (const l of LOOKS) { const s = { sex: l.sex, ...l.look, style, glow: 'red' as const }; expect(decode(encode(s))).toEqual(s); } });
  it('start in the studio style and read older or odd text', () => { expect(CAST.style).toBe('studio'); for (const t of ['f', 'm', '', null, 7, 'f.9.9.constructor.9.toString.9.x.y']) expect(decode(t).style).toBe('studio'); });
});
describe('a different move during a set', () => {
  it('keeps the time, the sets before it and the muscles', () => {
    for (const [focus, seed] of [['hiit', 3], ['strength', 4], ['abs', 5], ['lean', 6]] as const) {
      const r: Request = { ...request('bw'), focus, area: 'full', minutes: 30, seed, format: 'auto', parts: [], sets: [], avoid: [] }, w0 = generate(r), i = w0.segments.findIndex((s, k) => k > 8 && s.kind === 'work'), first = w0.segments[i].ex!, seen: string[] = []; let w = w0;
      for (let c = 0; c < 4; c++) { seen.push(w.segments[i].ex!); const n = swapNow(w, i, r, c + 1, seen, first), id = n.segments[i].ex!; expect(seen).not.toContain(id); expect(n.segments.length).toBe(w.segments.length); expect(n.segments[i].sec).toBe(w.segments[i].sec); expect(n.segments.slice(0, i)).toEqual(w.segments.slice(0, i)); expect(BY_ID[id].muscles.some((m) => BY_ID[first].muscles.includes(m))).toBe(true); w = n; }
    }
  });
});
