import { describe, expect, it } from 'vitest';
import { merge, print, stamp, type Copy } from '../src/engine/merge.ts';
import { Channel, type Hooks, type Who } from '../src/engine/secure.ts';
import type { Entry } from '../src/engine/log.ts';
import type { State } from '../src/store.ts';

const blank = (): State => ({ settings: { level: 2, sound: true, volume: 0.8, health: { scale: '', read: false } }, draft: {}, plan: null, plans: [], booked: [], customs: [], history: [], saved: {}, streak: {}, extra: {}, goals: {}, weightsSet: false, body: [] }) as unknown as State;
const entry = (at: string, p: Partial<Entry> = {}): Entry => ({ at, title: 'A', focus: 'hiit', minutes: 20, ex: [], lifts: {}, ...p });
class Side { c: Copy = { state: blank(), stamps: {} }; set(p: Partial<State>, at: number) { const old = this.c.state, state = { ...old, ...p }; this.c = { state, stamps: stamp(old, state, this.c.stamps, at) }; } }
const both = (a: Side, b: Side) => { const x = merge(a.c, b.c, blank()), y = merge(b.c, a.c, blank()); expect(print(x)).toBe(print(y)); a.c = x; b.c = y; };

describe('joining two devices', () => {
  it('keeps workouts from both and the newer change to each', () => {
    const a = new Side(), b = new Side(); a.set({ history: [entry('2026-01-02')] }, 10); b.set({ history: [entry('2026-01-01')], saved: { row: { v: 30, u: 'lb' } } }, 20); both(a, b);
    expect(a.c.state.history.map((e) => e.at)).toEqual(['2026-01-02', '2026-01-01']); expect(a.c.state.saved.row.v).toBe(30);
    a.set({ history: a.c.state.history.map((e) => (e.at === '2026-01-01' ? { ...e, notes: 'older' } : e)) }, 30); b.set({ history: b.c.state.history.map((e) => (e.at === '2026-01-01' ? { ...e, notes: 'newer' } : e)) }, 40); both(a, b); expect(a.c.state.history[1].notes).toBe('newer');
  });
  it('keeps deleted things deleted, through a third device too', () => {
    const a = new Side(), b = new Side(), c = new Side(); a.set({ history: [entry('1'), entry('2')] }, 10); both(a, b); both(b, c); a.set({ history: [entry('2')], saved: {} }, 20); both(a, b); both(c, b); both(a, c); for (const s of [a, b, c]) expect(s.c.state.history.map((e) => e.at)).toEqual(['2']);
  });
  it('lets chosen settings win over untouched ones, and leaves device settings alone', () => {
    const a = new Side(), b = new Side(); a.c.state = { ...blank(), settings: { ...blank().settings, level: 3, volume: 0.2 } }; both(a, b); expect(b.c.state.settings.level).toBe(3); expect(b.c.state.settings.volume).toBe(0.8); expect(a.c.state.settings.volume).toBe(0.2);
    b.set({ settings: { ...b.c.state.settings, level: 1 } }, 50); both(a, b); expect(a.c.state.settings.level).toBe(1);
  });
  it('keeps the plan that lost among the past ones', () => { const a = new Side(), b = new Side(), p = (seed: number, start: string) => ({ goal: 'lean', days: [0, 2], minutes: 30, seed, start, done: {} }) as unknown as State['plan']; a.set({ plan: p(1, '2026-01-01') }, 10); b.set({ plan: p(2, '2026-02-01') }, 20); both(a, b); expect(a.c.state.plan!.seed).toBe(2); expect(a.c.state.plans.map((x) => [x.seed, x.ended])).toEqual([[1, '2026-02-01']]); });
  it('keeps custom workouts when a device with an older version passes the profile on', () => {
    const a = new Side(), c = { id: 'c1', name: 'Mine' } as unknown as State['customs'][number]; a.set({ customs: [c] }, 10); const { customs: _, ...older } = a.c.state, old: Copy = { state: older as State, stamps: a.c.stamps };
    expect(merge(a.c, old, blank()).state.customs).toEqual([c]); expect(merge(old, a.c, blank()).state.customs).toEqual([c]); a.set({ customs: [] }, 20); expect(merge(a.c, { state: { ...blank(), customs: [c] }, stamps: { 'customs.c1': 10 } }, blank()).state.customs).toEqual([]);
  });
  it('does nothing when nothing changed', () => { const a = new Side(); a.set({ history: [entry('1')] }, 10); const t = a.c.stamps; a.set({ history: [...a.c.state.history] }, 20); expect(a.c.stamps).toBe(t); });
});

function pair(tamper?: (s: string, fromA: boolean) => string, keys: [Record<string, string>, Record<string, string>] = [{}, {}]) {
  const log: { code: string[]; ready: string[]; got: unknown[]; fail: string[]; strange: number } = { code: [], ready: [], got: [], fail: [], strange: 0 }; let A!: Channel, B!: Channel; const q: (() => void)[] = [];
  const hooks = (k: Record<string, string>, n: string): Hooks => ({ keyOf: (id) => k[id], ready: (p) => { log.ready.push(`${n}:${p.id}`); }, stranger: () => { log.strange++; }, code: (_: Who, d) => { log.code.push(d); }, paired: (p, key) => { k[p.id] = key; }, message: (_, m) => { log.got.push(m); }, failed: (_, why) => { log.fail.push(`${n}:${why}`); } });
  const go = (s: string, fromA: boolean) => { const t = tamper ? tamper(s, fromA) : s; q.push(() => void (fromA ? B : A).receive(t)); };
  A = new Channel(true, (s) => go(s, true), { id: 'aaaaaaaa1', name: 'Phone' }, hooks(keys[0], 'a')); B = new Channel(false, (s) => go(s, false), { id: 'bbbbbbbb1', name: 'TV' }, hooks(keys[1], 'b'));
  const settle = async () => { for (let i = 0; i < 60; i++) { while (q.length) q.shift()!(); await new Promise((r) => setTimeout(r, 1)); } };
  return { A, B, log, settle, keys };
}
describe('the private channel', () => {
  it('pairs with the same digits, talks, and reconnects without asking', async () => {
    const p = pair(); await p.settle(); expect(p.log.strange).toBe(2); await p.A.pair(); await p.settle(); expect(p.log.code).toHaveLength(2); expect(p.log.code[0]).toBe(p.log.code[1]); expect(p.log.code[0]).toMatch(/^\d{3} \d{3}$/);
    await p.A.confirm(true); await p.settle(); expect(p.log.ready).toEqual([]); await p.B.confirm(true); await p.settle(); expect(p.log.ready.sort()).toEqual(['a:bbbbbbbb1', 'b:aaaaaaaa1']);
    const big = 'x'.repeat(200000); p.A.send({ k: 'doc', big }); p.A.send({ k: 'n', n: 2 }); await p.settle(); expect(p.log.got).toEqual([{ k: 'doc', big }, { k: 'n', n: 2 }]);
    const r = pair(undefined, p.keys); await r.settle(); expect(r.log.ready).toHaveLength(2); expect(r.log.code).toEqual([]);
  });
  it('refuses a wrong key, a changed message and a changed pairing key', async () => {
    const good = btoa(String.fromCharCode(...new Uint8Array(32).fill(1))), other = btoa(String.fromCharCode(...new Uint8Array(32).fill(2)));
    const a = pair(undefined, [{ bbbbbbbb1: good }, { aaaaaaaa1: other }]); await a.settle(); expect(a.log.ready).toEqual([]); expect(a.log.fail).toContain('a:broken');
    const b = pair((s, f) => (f && s.includes('"a":"p3"') ? s.replace(/"n":"./, '"n":"9') : s)); await b.settle(); await b.A.pair(); await b.settle(); expect(b.log.fail).toContain('b:broken'); expect(b.log.code).toHaveLength(1);
    const c = pair(undefined, [{ bbbbbbbb1: good }, { aaaaaaaa1: good }]); await c.settle(); let copy = ''; const d = pair((s, f) => { if (f && s.includes('"a":"x"')) copy = s; return s; }, [{ bbbbbbbb1: good }, { aaaaaaaa1: good }]); await d.settle(); await d.B.receive(copy); expect(d.log.fail).toContain('b:broken');
  });
  it('stops when one side says no', async () => { const p = pair(); await p.settle(); await p.A.pair(); await p.settle(); await p.B.confirm(false); await p.settle(); expect(p.log.fail.sort()).toEqual(['a:stopped', 'b:stopped']); expect(p.keys).toEqual([{}, {}]); });
});
