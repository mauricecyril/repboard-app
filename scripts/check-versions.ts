// Finds versions whose hands or feet cannot reach, or whose joints sink into the floor, worse than the move they come from, and leaves them out.
import { writeFileSync } from 'node:fs';
import { EXERCISES, VERSIONS } from '../src/data/exercises.ts';
import { cycle, poseAt } from '../src/coach/pose.ts';
import { SKIP } from '../src/data/versions-skip.ts';
import type { Exercise } from '../src/data/exercises.ts';
const look = (e: Exercise) => { let miss = 0, low = 9; const c = cycle(e.frames), n = Math.max(16, e.frames.length * 5); for (let i = 0; i < n; i++) { const s = poseAt(e.frames, (i / n) * c).solved; miss = Math.max(miss, s.miss); low = Math.min(low, s.low); } return { miss, low }; };
const base = new Map(EXERCISES.map((e) => [e.id, look(e)])), bad = new Set(process.argv.includes('--fresh') ? [] : SKIP.split(' ').filter(Boolean)), by: Record<string, number> = {};
for (const v of VERSIONS) { const a = look(v), b = base.get(v.of!)!; if (a.miss > Math.max(0.04, b.miss + 0.02) || a.low < Math.min(0.03, b.low - 0.015)) { bad.add(v.id); const k = v.id.split('~')[1]; by[k] = (by[k] ?? 0) + 1; if (process.argv.includes('-v')) console.log(v.id, a.miss.toFixed(3), a.low.toFixed(3)); } }
writeFileSync(new URL('../src/data/versions-skip.ts', import.meta.url), `// Written by scripts/check-versions.ts.\nexport const SKIP = '${[...bad].sort().join(' ')}';\n`);
const left = VERSIONS.filter((v) => !bad.has(v.id)), n = new Map<string, number>(); for (const v of left) n.set(v.of!, (n.get(v.of!) ?? 0) + 1);
const kinds: Record<string, number> = {}; for (const v of left) { const k = v.id.split('~')[1]; kinds[k] = (kinds[k] ?? 0) + 1; }
console.log(left.length, 'versions of', EXERCISES.length, 'moves.', bad.size, 'left out', JSON.stringify(by)); console.log(JSON.stringify(kinds)); console.log('few:', EXERCISES.filter((e) => (n.get(e.id) ?? 0) < 2).map((e) => `${e.id}:${n.get(e.id) ?? 0}`).join(' '));
