import { describe, expect, it } from 'vitest';
import { bytesOf, from64, takePiece, tidy, to64, toWav, wavSec, RATE, unpackClips, packClips, allClips } from '../src/engine/clips.ts';
import { moments, NO_HYPE, nth, type Hype } from '../src/engine/hype.ts';
import type { Segment } from '../src/engine/generate.ts';
import { readFromTv, readToTv, soundIds, type ShowOptions } from '../src/tv/protocol.ts';

const seg = (kind: 'work' | 'rest', sec: number, split = false): Segment => ({ kind, sec, block: 0, split });
describe('own sounds', () => {
  it('trims silence, evens out the volume and keeps to the limit', () => {
    const x = new Float32Array(RATE * 3); for (let i = RATE; i < RATE * 2; i++) x[i] = 0.2 * Math.sin(i / 8); const y = tidy(x, RATE, 10); expect(y.length / RATE).toBeCloseTo(1.16, 1); expect(Math.max(...y)).toBeGreaterThan(0.85); expect(Math.max(...y)).toBeLessThan(1);
    expect(tidy(x, RATE, 0.5).length).toBe(RATE / 2); expect(tidy(new Float32Array(500), RATE, 5)).toHaveLength(0);
  });
  it('travels to the TV in pieces and is checked there', () => {
    const wav = toWav(Float32Array.from({ length: RATE * 4 }, (_, i) => Math.sin(i))), t = to64(wav), n = Math.ceil(t.length / 48000), send = (id: string, txt: string) => { let ok = false; for (let i = 0; i < n; i++) { const m = readToTv(JSON.stringify({ t: 'clip', id, i, n, d: txt.slice(i * 48000, (i + 1) * 48000) })); if (m?.t === 'clip') ok = takePiece(m); } return ok; };
    expect(wavSec(wav)).toBe(4); expect(from64(t)).toEqual(wav); expect(n).toBeGreaterThan(3); expect(send('abcd1234', t)).toBe(true); expect(bytesOf('abcd1234')).toEqual(wav);
    expect(send('evil1234', 'A' + t.slice(1))).toBe(false); expect(bytesOf('evil1234')).toBeUndefined(); expect(takePiece({ id: 'late1234', i: 2, n: 3, d: '' })).toBe(false);
    expect(readToTv({ t: 'clip', id: '../x', i: 0, n: 1, d: '' })).toBeNull(); expect(readToTv({ t: 'clip', id: 'abcd1234', i: 0, n: 9999, d: '' })).toBeNull(); expect(readFromTv({ t: 'need', ids: ['abcd1234', 5, '<b>'] })).toEqual({ t: 'need', ids: ['abcd1234'] });
    expect(soundIds({ cues: { buzzer: 'aaaa1111' }, hype: { ...NO_HYPE, cheer: true }, clips: [{ id: 'bbbb2222', sec: 2, when: 'work' }] } as unknown as ShowOptions)).toEqual(['aaaa1111', 'bbbb2222']);
  });
  it('comes back from a backup', async () => {
    const wav = to64(toWav(new Float32Array(RATE))); await unpackClips([{ id: 'good1234', name: 'Go', use: 'coach', when: 'rest', wav }, { id: 'bad12345', name: 'x', wav: 'AAAA' }, null]); expect(allClips()).toHaveLength(1); expect(packClips()[0]).toMatchObject({ id: 'good1234', name: 'Go', use: 'coach', when: 'rest', sec: 1, wav });
  });
});
describe('coaching and motivation', () => {
  it('stays quiet when off, and clear of the start, the switch and the countdown', () => {
    for (let i = 0; i < 12; i++) for (const sec of [10, 20, 30, 45, 60, 90]) for (const kind of ['work', 'rest'] as const) for (const split of [false, true]) {
      expect(moments(seg(kind, sec, split), i, NO_HYPE, 3)).toEqual([]);
      for (const often of [1, 2, 3] as const) for (const h of [{ form: true, cheer: false }, { form: false, cheer: true }, { form: true, cheer: true }]) for (const count of [0, 3, 10]) { const l = moments(seg(kind, sec, split), i, { ...h, from: 'both', often } as Hype, count); for (const m of l) { expect(m.at).toBeGreaterThanOrEqual(5); expect(m.at).toBeLessThanOrEqual(sec - count - 5); if (split) expect(m.at < sec / 2 && m.at > sec / 2 - 5).toBe(false); expect(m.what === 'form' ? h.form && kind === 'work' : h.cheer).toBe(true); } }
    }
    const h: Hype = { form: true, cheer: true, from: 'both', often: 3 }; expect(moments(seg('work', 45), 2, h, 3).map((m) => m.what)).toEqual(['form', 'cheer']); for (let i = 0; i < 50; i++) expect(nth(i, 5)).toBeLessThan(5);
  });
});
