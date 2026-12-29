// Reports targets that are out of reach and joints that sink below the floor.
import { EXERCISES } from '../src/data/exercises.ts';
import { cycle, poseAt } from '../src/coach/pose.ts';
let bad = 0;
for (const e of EXERCISES) {
  let miss = 0, low = 9, at = 0; const c = cycle(e.frames);
  for (let i = 0; i < 40; i++) { const s = poseAt(e.frames, (i / 40) * c).solved; if (s.miss > miss) { miss = s.miss; at = i / 40; } low = Math.min(low, s.low); }
  if (miss > 0.035 || low < 0.03) { bad++; console.log(e.id.padEnd(20), 'miss', miss.toFixed(3), 'at', at.toFixed(2), 'low', low.toFixed(3)); }
}
console.log(EXERCISES.length, 'exercises,', bad, 'to look at');
