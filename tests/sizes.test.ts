import { describe, expect, it } from 'vitest';
import { fromCm, ownSpot, putSizes, readLen, readSizes, toCm, tracks } from '../src/engine/sizes.ts';
import { sizesCsv } from '../src/engine/export.ts';

describe('body measurements', () => {
  it('reads typed lengths, fractions too, and gives the same number back', () => {
    expect([readLen('15.5'), readLen('15,5'), readLen('15 1/2'), readLen('3/4')]).toEqual([15.5, 15.5, 15.5, 0.75]);
    expect([readLen('a'), readLen('1/0'), readLen('')].every(Number.isNaN)).toBe(true);
    for (let i = 40; i < 480; i++) expect(fromCm(toCm(i / 8, 'in'), 'in')).toBeCloseTo(i / 8, 1);
  });
  it('keeps one record a day and drops what makes no sense', () => {
    let l = putSizes([], '2026-12-01', { waist: 84, neck: 38 }); l = putSizes(l, '2026-12-29', { waist: 82.5, 'o:Above the knee': 40 }); l = putSizes(l, '2026-12-29', { biL: 36 });
    expect(l.map((x) => x.d)).toEqual(['2026-12-29', '2026-12-01']); expect(Object.keys(l[0].c)).toHaveLength(3);
    expect(putSizes(l, '2026-12-01', { waist: undefined, neck: undefined })).toHaveLength(1);
    expect(readSizes([{ d: '2026-12-01', c: { waist: 9999, bogus: 40, hips: '90' } }, null, { d: 'x', c: { waist: 80 } }])).toEqual([]); expect(readSizes('no')).toEqual([]);
  });
  it('shows openScale values beside typed ones, and typed ones win', () => {
    const t = tracks(putSizes([], '2026-12-29', { waist: 82 }), [{ at: '2026-12-29T12:00:00', kg: 80, x: { waist: 85, biceps: 35 }, src: 'openscale' }, { at: '2026-12-01T12:00:00', kg: 80, x: { waist: 86 }, src: 'openscale' }]);
    expect(t.map((x) => x.name)).toEqual(['Waist', 'Biceps']); expect(t[0].pts.map((p) => p.v)).toEqual([86, 82]);
  });
  it('knows its own names and exports them', () => { expect(ownSpot(' waist ')).toBe('waist'); expect(ownSpot('Above  the knee')).toBe('o:Above the knee'); expect(ownSpot('  ')).toBe(''); expect(sizesCsv([{ d: '2026-12-29', c: { waist: 82.55 } }])).toContain('2026-12-29,Waist,82.55,32.5'); });
});
