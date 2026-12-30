// Lists moves where keeping the hands out of the body makes a hand or an elbow jump: the largest step in 1/60 of a second, with and without it. npx vite-node scripts/check-smooth.ts
import { makeBody } from '../src/coach/body.ts';
import { guardFor } from '../src/coach/guard.ts';
import { cycle, poseAt } from '../src/coach/pose.ts';
import { measure } from '../src/coach/touch.ts';
import { EXERCISES } from '../src/data/exercises.ts';
const g = makeBody('m', 1).geo.attributes, shape = measure(g.position.array, g.skinIndex.array, g.skinWeight.array, (i) => g.part.array[i] === 0), J = ['handL', 'handR', 'foreL', 'foreR'] as const; let bad = 0, ms = 0, n = 0;
for (const e of EXERCISES) {
  const grip = e.db ? (e.db === 'goblet' ? 0.55 : 1) : e.bb || e.rig ? 1 : 0.25, guard = guardFor(e, shape, grip), c = cycle(e.frames), F = Math.max(12, Math.round(c * 60)); let worst = 0, what = '', at = 0, prev: number[][] | null = null, raw: number[][] | null = null, moved = 0;
  for (let i = 0; i <= F; i++) { const t0 = performance.now(), a = poseAt(e.frames, (i / F) * c, undefined, guard).solved; ms += performance.now() - t0; n++; const b = poseAt(e.frames, (i / F) * c).solved, P = J.map((j) => a.pos[j].toArray()), Q = J.map((j) => b.pos[j].toArray()), d = (x: number[], y: number[]) => Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]);
    P.forEach((x, k) => { moved = Math.max(moved, d(x, Q[k])); if (prev && raw) { const j = d(x, prev[k]) - d(Q[k], raw[k]); if (j > worst) { worst = j; what = J[k]; at = i / F; } } }); prev = P; raw = Q; }
  if (worst > 0.018) { bad++; console.log(e.id.padEnd(24), `${(worst * 100).toFixed(1)}cm`.padStart(7), what, '@', at.toFixed(2), 'moved up to', (moved * 100).toFixed(0), 'cm'); }
}
console.log(EXERCISES.length, 'moves,', bad, 'to look at,', (ms / n).toFixed(2), 'ms for each pose');
