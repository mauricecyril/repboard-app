// Finds hands and forearms that go into the body. For each move it skins the real body mesh, then measures how deep hand and forearm points sit inside the torso, head and legs.
// npx vite-node scripts/check-hands.ts -- [m|f] [build 0-2] [part] [of] [ids]   Prints moves deeper than 1.5 cm.
// RAW=1 leaves the guard out. PREG=3 measures the late pregnancy shape. Four parts at once take about a minute.
import { makeBody } from '../src/coach/body.ts';
import { cycle, poseAt, Solved } from '../src/coach/pose.ts';
import { BONES, REST, type Bone } from '../src/coach/skeleton.ts';
import { measure } from '../src/coach/touch.ts';
import { guardFor } from '../src/coach/guard.ts';
import { ABLE } from '../src/engine/able.ts';
import { EXERCISES, type Exercise } from '../src/data/exercises.ts';

const [sex = 'm', build = '1', part = '0', of = '1', ids = ''] = process.argv.slice(2).filter((x) => x !== '--' && !x.endsWith('.ts'));
const body = makeBody(sex as 'm' | 'f', +build, process.env.PREG ? { ...ABLE, preg: +process.env.PREG as 3 } : undefined), A = body.geo.attributes, P = A.position.array as Float32Array, F = A.fist.array as Float32Array, SI = A.skinIndex.array, SW = A.skinWeight.array, kind = A.part.array, N = P.length / 3, I = body.geo.index!.array;
const main = Array.from({ length: N }, (_, i) => { let b = 0; for (let q = 1; q < 4; q++) if (SW[i * 4 + q] > SW[i * 4 + b]) b = q; return BONES[SI[i * 4 + b]]; });
const solid = (b: Bone) => /^(pelvis|spine|chest|head|thigh|shin|foot|clav)/.test(b);
const tri: number[] = []; for (let i = 0; i < I.length; i += 3) if (kind[I[i]] === 0 && [0, 1, 2].every((k) => solid(main[I[i + k]]))) tri.push(I[i], I[i + 1], I[i + 2]);
const pick = (re: RegExp, step: number) => main.flatMap((b, i) => (re.test(b) && kind[i] === 0 ? [i] : [])).filter((_, k) => k % step === 0);
/** The tip of the thumb hangs towards the palm in the mesh itself, so it always sinks a little into whatever the hand rests on. It is counted apart. */
const thumb = (i: number) => { const x = Math.abs(P[i * 3]) - REST.handL[0], y = P[i * 3 + 1] - REST.handL[1]; return P[i * 3 + 2] + F[i * 3 + 2] * 0.25 > 0.02 && (x + y + F[i * 3 + 1] * 0.5) * Math.SQRT1_2 < -0.025; };
const probe = { hand: pick(/^hand/, 9).filter((i) => !thumb(i)), thumb: pick(/^hand/, 9).filter(thumb), fore: pick(/^fore/, 12) }, X = new Float32Array(N * 3);
const need = new Set<number>([...tri, ...probe.hand, ...probe.thumb, ...probe.fore]);
function skin(s: Solved, grip: number) {
  const M = BONES.map((b) => { const q = s.quat[b], p = s.pos[b], r = REST[b], { x, y, z, w } = q; const m = [1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w), 2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w), 2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]; return [...m, p.x - m[0] * r[0] - m[1] * r[1] - m[2] * r[2], p.y - m[3] * r[0] - m[4] * r[1] - m[5] * r[2], p.z - m[6] * r[0] - m[7] * r[1] - m[8] * r[2]]; });
  for (const i of need) { const j = i * 3, x = P[j] + F[j] * grip, y = P[j + 1] + F[j + 1] * grip, z = P[j + 2] + F[j + 2] * grip; let a = 0, b = 0, c = 0, t = 0; for (let q = 0; q < 4; q++) { const w = SW[i * 4 + q]; if (!w) continue; const m = M[SI[i * 4 + q]]; a += w * (m[0] * x + m[1] * y + m[2] * z + m[9]); b += w * (m[3] * x + m[4] * y + m[5] * z + m[10]); c += w * (m[6] * x + m[7] * y + m[8] * z + m[11]); t += w; } X[j] = a / t; X[j + 1] = b / t; X[j + 2] = c / t; }
}
const boxes = [...new Set(tri.map((v) => main[v]))].map((b) => ({ l: [...new Set(tri)].filter((v) => main[v] === b), lo: [0, 0, 0], hi: [0, 0, 0] }));
/** Boxes around the parts of the body, so points well outside need no closer look. */
function box() { for (const b of boxes) { b.lo = [9, 9, 9]; b.hi = [-9, -9, -9]; for (const v of b.l) for (let q = 0; q < 3; q++) { const x = X[v * 3 + q]; if (x < b.lo[q]) b.lo[q] = x; if (x > b.hi[q]) b.hi[q] = x; } } }
/** How deep a point is inside, or 0. Solid angles say whether it is inside, even where the arms are cut away. */
function depth(i: number, lim: number) {
  const x = X[i * 3], y = X[i * 3 + 1], z = X[i * 3 + 2]; let w = 0, near = 9, at = 0; if (!boxes.some((b) => x > b.lo[0] && x < b.hi[0] && y > b.lo[1] && y < b.hi[1] && z > b.lo[2] && z < b.hi[2])) return null;
  for (let k = 0; k < tri.length; k += 3) {
    const a = tri[k] * 3, b = tri[k + 1] * 3, c = tri[k + 2] * 3, ax = X[a] - x, ay = X[a + 1] - y, az = X[a + 2] - z, bx = X[b] - x, by = X[b + 1] - y, bz = X[b + 2] - z, cx = X[c] - x, cy = X[c + 1] - y, cz = X[c + 2] - z;
    const la = Math.sqrt(ax * ax + ay * ay + az * az), lb = Math.sqrt(bx * bx + by * by + bz * bz), lc = Math.sqrt(cx * cx + cy * cy + cz * cz), det = ax * (by * cz - bz * cy) + ay * (bz * cx - bx * cz) + az * (bx * cy - by * cx);
    w += Math.atan2(det, la * lb * lc + (ax * bx + ay * by + az * bz) * lc + (bx * cx + by * cy + bz * cz) * la + (cx * ax + cy * ay + cz * az) * lb);
    const mx = (ax + bx + cx) / 3, my = (ay + by + cy) / 3, mz = (az + bz + cz) / 3, d = Math.min(la, lb, lc, Math.sqrt(mx * mx + my * my + mz * mz)); if (d < near) { near = d; at = tri[k]; }
  }
  return Math.abs(w / (2 * Math.PI)) > 0.5 && near > lim ? { d: near, on: main[at] } : null;
}
const holds = (e: Exercise) => (e.db ? (e.db === 'goblet' ? 0.55 : 1) : e.bb || e.rig ? 1 : 0.25);
const shape = measure(P, SI, SW, (i) => kind[i] === 0), raw = process.env.RAW === '1'; let n = 0, bad = 0;
EXERCISES.forEach((e, k) => {
  if (ids ? !ids.split(',').includes(e.id) : k % +of !== +part) return; n++; const guard = raw ? undefined : guardFor(e, shape, holds(e)), c = cycle(e.frames), worst: Record<string, { d: number; on: string; t: number; hurt: number }> = {};
  for (let i = 0; i < 10; i++) {
    const { solved: s, to } = poseAt(e.frames, (i / 10) * c, undefined, guard); skin(s, holds(e) * (1 - (e.frames[to].flat ?? 0))); box();
    for (const [what, l] of Object.entries(probe)) { let hurt = 0; for (const v of l) { const side = main[v].slice(-1), h = depth(v, 0.012); if (!h || (what === 'fore' && /^clav/.test(h.on))) continue; hurt++; const key = what + side; if (!worst[key] || h.d > worst[key].d) worst[key] = { d: h.d, on: h.on, t: i / 10, hurt: 0 }; } for (const S of ['L', 'R']) if (worst[what + S]?.t === i / 10) worst[what + S].hurt = hurt / l.length; }
  }
  const w = Object.entries(worst).filter(([p, x]) => x.d > (p.startsWith('thumb') ? 0.03 : 0.015)); if (w.length) { bad++; console.log(e.id.padEnd(24), Math.max(...w.map(([, x]) => x.d * 100)).toFixed(1).padStart(5), w.map(([p, x]) => `${p}>${x.on} ${(x.d * 100).toFixed(1)}cm @${x.t} ${Math.round(x.hurt * 100)}%`).join('  '), `[${e.frames[0].hl[0]}${e.rig ?? ''}${e.db ?? ''}]`); }
});
console.error(n, 'moves,', bad, 'to look at', tri.length / 3, 'triangles', probe.hand.length + probe.thumb.length + probe.fore.length, 'points');
