import { Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { makeBody } from '../src/coach/body.ts';
import { guardFor } from '../src/coach/guard.ts';
import { cycle, poseAt, Solved } from '../src/coach/pose.ts';
import { measure, Skin } from '../src/coach/touch.ts';
import { EXERCISES } from '../src/data/exercises.ts';
import { ABLE } from '../src/engine/able.ts';

// scripts/check-hands.ts measures the same on the real mesh. This is the quick version: the middle of each palm and forearm, against the measured shape.
const shapeOf = (sex: 'm' | 'f', preg: 0 | 3 = 0) => { const a = makeBody(sex, 1, { ...ABLE, preg }).geo.attributes, part = a.part.array; return measure(a.position.array as Float32Array, a.skinIndex.array, a.skinWeight.array, (i) => part[i] === 0); };
describe('hands stay outside the body', () => {
  for (const [name, shape] of [['man', shapeOf('m')], ['woman', shapeOf('f')], ['pregnant woman', shapeOf('f', 3)]] as const) it(`in every move, ${name}`, () => {
    const out = new Solved(), p = new Vector3(), q = new Vector3(), bad: string[] = [], jumpy: string[] = [];
    for (const e of EXERCISES) {
      const g = guardFor(e, shape, e.db || e.bb || e.rig ? 1 : 0.25), len = cycle(e.frames), was = [new Vector3(), new Vector3()]; let deep = 0;
      for (let i = 0; i < 12; i++) { poseAt(e.frames, (i / 12) * len, out, g); const skin = new Skin(shape, out); for (const S of ['L', 'R'] as const) { deep = Math.max(deep, skin.push(p.copy(out.pos[`hand${S}`]), 0, q)); for (const t of [0.4, 0.7]) deep = Math.max(deep, skin.push(p.copy(out.pos[`fore${S}`]).lerp(out.pos[`hand${S}`], t), 0, q)); } }
      if (deep > 0.025) bad.push(`${e.id} ${(deep * 100).toFixed(1)}`);
      const fix = (t: number) => g.at(t)?.map((f) => f.hand) ?? was; for (let t = 0; t < len; t += 0.1) { const a = fix(t), b = fix(t + 1 / 60); if (a.some((v, k) => v.distanceTo(b[k]) > 0.03)) { jumpy.push(e.id); break; } }
    }
    expect(bad).toEqual([]); expect(jumpy).toEqual([]);
  });
});
