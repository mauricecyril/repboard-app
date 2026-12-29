import { expect, test } from 'vitest';
import { addPerson, antStep, getPeople, heard, live, maxOf, readRate, summary, zoneOf } from '../src/pulse.ts';
import { readToTv } from '../src/tv/protocol.ts';

test('reads one and two byte heart rates', () => {
  const v = (...b: number[]) => new DataView(new Uint8Array(b).buffer);
  expect(readRate(v(0x06, 142))).toBe(142); expect(readRate(v(0x07, 0x2c, 0x01))).toBe(300); expect(readRate(v(0x01, 5))).toBe(0); expect(readRate(v(0))).toBe(0);
});
test('zones follow the share of maximum heart rate', () => {
  expect([90, 120, 140, 160, 180, 205].map((b) => zoneOf(b, 200))).toEqual([0, 1, 2, 3, 4, 4]);
  expect(maxOf({ age: 40 })).toBe(180); expect(maxOf({ age: 40, max: 191 })).toBe(191);
});
test('several people show at once and a silent sensor drops out', () => {
  addPerson({ id: 'a', name: 'Strap' }, 'Ana', 'main'); addPerson({ id: 'b', name: 'Watch' }, 'Ben'); addPerson({ id: 'a', name: 'Strap' }, 'Twice');
  expect(getPeople().length).toBe(2); heard('a', 150, 1000); heard('b', 120, 9000); heard('b', 999, 9500);
  expect(live(9600).map((p) => p.bpm)).toEqual([0, 120]);
});
test('a PineTime keeps its last rate until it loses the pulse', () => {
  const p = () => live(40_000).find((x) => x.name === 'Pia')!.bpm;
  addPerson({ id: 'p', name: 'PineTime A1B2' }, 'Pia'); heard('p', 131, 10_000, true); expect(p()).toBe(131); heard('p', 0, 39_000, true); expect(p()).toBe(0);
  heard('p', 131, 10_000); expect(p()).toBe(0);
});
test('summary weighs readings by time and ignores long gaps', () => {
  const h = summary([[0, 100], [60, 160], [90, 160], [5000, 100]], 180, 'connect')!;
  expect(h).toEqual({ avg: 143, max: 160, z: [60, 0, 0, 150, 0], src: 'connect' }); expect(summary([[0, 100]], 180, 'live')).toBeUndefined();
});
test('the TV only accepts sane heart rates', () => {
  const m = readToTv({ t: 'pulse', p: [...Array(12)].map((_, i) => ({ id: `${i}`, name: 'x'.repeat(50), bpm: i ? 5000 : 130, max: 185 })) });
  expect(m?.t === 'pulse' && [m.p.length, m.p[0].bpm, m.p[1].bpm, m.p[0].name.length]).toEqual([8, 130, 0, 16]); expect(readToTv({ t: 'pulse', p: 3 })).toBeNull();
});
test('ANT+ setup asks for the next missing part only', () => {
  const a = { plugins: true, radio: true, usb: true, built: false, stick: true, state: 'ok' };
  expect([a, { ...a, usb: false }, { ...a, stick: false }, { ...a, built: true, usb: false, stick: false }, { ...a, state: 'none' }, { ...a, state: 'full' }, { ...a, radio: false, state: 'none' }].map(antStep)).toEqual(['ready', 'apps', 'stick', 'ready', 'stick', 'full', 'apps']);
});
