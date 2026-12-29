import { describe, expect, it } from 'vitest';
import { bodyCsv } from '../src/engine/export.ts';
import { mergeBody, readCsv, type Body } from '../src/engine/log.ts';
import { column, fromScale, lopsided, METRICS, metricFor, pathOhm, present, segments, value, whose } from '../src/engine/metrics.ts';
import { count } from '../src/tv/roku.ts';

const at = '2026-06-01T07:00:00.000Z', PLACE = ['trunk', 'left_arm', 'right_arm', 'left_leg', 'right_leg'], SHORT = ['trunk', 'la', 'ra', 'll', 'rl'];
const sample = (k: (typeof METRICS)[number], i: number) => (k.id === 'kg' ? 80 : k.id === 'ohm' ? 510 : k.u === '%' ? 10 + i / 2 : k.id === 'bone' ? 3.2 : k.u === 'kg' ? 60 + i / 4 : 20 + i);
const full = (): unknown[] => METRICS.map((k, i) => ({ identity: k.key, unit: k.u === 'ohm' ? 'Ohm' : k.u, value: sample(k, i) }));
describe('every measurement of the openScale fork', () => {
  it('has a unique name, column and storage key', () => { for (const f of ['id', 'key'] as const) expect(new Set(METRICS.map((k) => k[f])).size).toBe(METRICS.length); expect(new Set(METRICS.map(column)).size).toBe(METRICS.length); for (const k of METRICS) expect(metricFor(column(k))?.id).toBe(k.id); });
  it('comes in from the phone app, and back from an exported file', () => {
    const x = fromScale([...full(), { identity: 'user.grip', name: 'Grip, best', unit: 'kg', value: 45 }, { identity: 'user.bad', unit: '', value: null }], 80), own = Object.fromEntries(METRICS.flatMap((k, i) => (k.own ? [[k.own, sample(k, i)]] : []))), [b] = mergeBody([], [{ at, src: 'openscale', ...own, ...x } as Body]);
    expect(present([b])).toHaveLength(METRICS.length + 1); expect(b.odd).toEqual([{ id: 'user.grip', n: 'Grip, best', u: 'kg', v: 45 }]);
    const [c] = readCsv(bodyCsv([b]), 'lb'); for (const k of METRICS) expect(value(c, k.id), k.key).toBeCloseTo(value(b, k.id)!, 1); expect(c.odd).toEqual(b.odd);
  });
  it('comes in from an openScale CSV', () => {
    const [b] = readCsv(`DATE,TIME,${METRICS.map(column).join(',')},COMMENT,GRIP\n2026-06-01,07:00,${METRICS.map(sample).join(',')},"slept, badly",45\n`, 'kg'); METRICS.forEach((k, i) => expect(value(b, k.id), k.key).toBeCloseTo(sample(k, i), 1)); expect(b.odd).toEqual([{ id: 'user.grip', n: 'Grip', u: '', v: 45 }]);
  });
  it('works out the unit from the BMI', () => { const f = (kg: string) => readCsv(`DATE,TIME,WEIGHT,BMI\n2026-06-01,07:00,${kg},24.69\n`, 'lb')[0].kg; expect(f('80')).toBe(80); expect(f('176.4')).toBeCloseTo(80, 1); });
  it('keeps what another app does not know about the same weigh-in', () => { const [b] = mergeBody([{ at, kg: 80, src: 'openscale', x: { la20: 310 } }], [{ at, kg: 80, fat: 20, src: 'connect' }]); expect(b).toMatchObject({ fat: 20, src: 'openscale', x: { la20: 310 } }); expect(mergeBody([b], [{ at, kg: 80, fat: 20, src: 'connect' }])).toEqual([b]); });
  it('drops nonsense', () => { const [b] = mergeBody([], [{ at, kg: 80, src: 'x', x: { ecw: 400, icw: NaN, __proto__: 3, junk: 4 } as Record<string, number>, odd: [{ id: '<b>', n: 'x', u: '', v: 1 }] }]); expect(b.x).toBeUndefined(); expect(b.odd).toBeUndefined(); });
});
describe('arms, legs and trunk', () => {
  // Made-up person. The expected weights come from the reference numbers of the fork.
  const row = {kg: 58.7, h: 170, sex: 'm' as const, z: [19.2, 539.9, 649.2, 217.7, 268.3, 13.5, 445.8, 527.6, 179.7, 219], fat: [0.9379537248526011, 0.1490081042112067, 0.15821995745312423, 0.5459968935418128, 0.4804393935418127], muscle: [24.7794583652248, 2.8283840027993685, 2.6604585027993686, 9.21595980841875, 9.163051308418751], mp: [110.97333699919747, 101.59425297411526, 95.56244622124169, 118.30044810108402, 117.62128940372965], smi: 8.300000190734863}, b: Body = { at, kg: row.kg, src: 'x', x: Object.fromEntries(row.z.map((v, i) => [`${SHORT[i % 5]}${i < 5 ? 20 : 100}`, v])) };
  it('matches the reference', () => { const s = segments(b, { h: row.h, sex: row.sex })!; SHORT.forEach((p, i) => { expect(s.at[p as 'la'].fat, PLACE[i]).toBeCloseTo(row.fat[i], 4); expect(s.at[p as 'la'].muscle).toBeCloseTo(row.muscle[i], 4); expect(s.at[p as 'la'].mp).toBeCloseTo(row.mp[i], 3); }); expect(s.smi).toBeCloseTo(row.smi, 3); });
  it('needs all ten impedances and a height', () => { expect(segments(b, {})).toBeNull(); expect(segments({ ...b, x: { ...b.x, la20: 0 } }, { h: 180 })).toBeNull(); expect(segments(b, { h: row.h })!.adult).toBe(false); });
  it('finds height and sex in what openScale sends', () => { expect(whose({ at, src: 'x', kg: 80, x: { bmi: 24.69, std: 71.28 } })).toEqual({ h: 180, sex: 'm' }); expect(whose({ at, src: 'x', kg: 60, x: { bmi: 22.04, std: 57.2 } })).toEqual({ h: 165, sex: 'f' }); });
  it('names the stronger side', () => { expect(lopsided(3, 3.3)).toMatchObject({ side: 'right' }); expect(lopsided(3, 3.3)!.by).toBeCloseTo(10); });
  it('never mixes two kinds of impedance', () => { const l = pathOhm([{ ...b, at: '2026-06-02T07:00:00.000Z' }, { at, kg: 80, ohm: 500, src: 'x' }]); expect(l[0].ohm).toBeCloseTo(row.z[0] + row.z[2] + row.z[4], 1); expect(l[1].ohm).toBeUndefined(); });
});
describe('pictures for a Roku', () => { it('sends fewer to a small one', () => { expect(count({ n: 16 })).toBe(16); expect(count({ n: 16 }, true)).toBe(10); expect(count({ n: 6 }, true)).toBe(6); }); });
