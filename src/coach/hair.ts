// Hair as solid shapes: a cap grown out of the scalp, plus a bun, a tail, a braid or a bob.
import { BufferAttribute, BufferGeometry, CatmullRomCurve3, SphereGeometry, TubeGeometry, Vector3 } from 'three';
import { onHead } from './body.ts';
import { BONES } from './skeleton.ts';
import type { Hair } from './figure.ts';

const clamp = (v: number) => Math.max(0, Math.min(1, v)), ease = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
/** Height above the hairline: over the forehead, above the ears and down to the nape. */
const above = (y: number, z: number, x: number, fem: boolean) => y - (z > 0.02 ? 1.702 + ((fem ? 0.026 : 0.035) - 11 * Math.max(0, Math.abs(x) - 0.02) ** 2) * ease(0.02, 0.05, z) - (fem ? 0.03 * ease(0.058, 0.072, Math.abs(x)) * (1 - ease(0.045, 0.07, z)) : 0) : z > -0.02 ? 1.702 : Math.max(1.585, 1.702 + (z + 0.02) * 2.7));
const noise = (x: number, y: number, z: number) => (Math.sin(x * 210 + Math.sin(y * 170) * 1.3) + Math.sin(y * 190 + Math.sin(z * 230) * 1.4) + Math.sin(z * 205 + Math.sin(x * 160) * 1.2)) / 3;
const THICK: Record<Hair, (x: number, y: number, z: number, d: number) => number> = {
  bald: () => 0, buzz: (_x, _y, _z, d) => 0.0035 * ease(0, 0.02, d),
  short: (x, y, z, d) => ease(0, 0.022, d) * (0.006 + 0.022 * ease(1.7, 1.765, y) + 0.008 * ease(0.03, 0.1, z)) + 0.0012 * Math.sin(x * 260 + z * 90) * ease(0.01, 0.04, d),
  curls: (x, y, z, d) => ease(0, 0.025, d) * (0.022 + 0.016 * ease(1.68, 1.76, y)) + ease(0, 0.02, d) * 0.009 * noise(x, y, z),
  knot: (_x, _y, _z, d) => 0.0075 * ease(0, 0.025, d), bun: (_x, _y, _z, d) => 0.0085 * ease(0, 0.025, d), tail: (_x, _y, _z, d) => 0.0095 * ease(0, 0.025, d), braid: (_x, _y, _z, d) => 0.009 * ease(0, 0.025, d),
  long: (_x, y, _z, d) => ease(0, 0.024, d) * (0.011 + 0.006 * ease(1.72, 1.77, y)), waves: (_x, y, _z, d) => ease(0, 0.024, d) * (0.013 + 0.01 * ease(1.72, 1.77, y)),
  ringlets: (x, y, z, d) => ease(0, 0.025, d) * (0.018 + 0.012 * ease(1.7, 1.77, y)) + ease(0, 0.02, d) * 0.007 * noise(x, y, z),
  afro: (_x, _y, _z, d) => 0.02 * ease(0, 0.025, d),
  curlybob: (x, y, z, d) => ease(0, 0.025, d) * (0.02 + 0.012 * ease(1.7, 1.77, y)) + ease(0, 0.02, d) * 0.007 * noise(x, y, z),
  curlytail: (x, y, z, d) => 0.0095 * ease(0, 0.025, d) + 0.0015 * noise(x, y, z) * ease(0, 0.02, d),
  bob: (_x, y, _z, d) => ease(0, 0.02, d) * (0.016 + 0.006 * ease(1.72, 1.77, y)),
};
function ball(x: number, y: number, z: number, rx: number, ry: number, rz: number, wave = 0) {
  const g = new SphereGeometry(1, 22, 16), p = g.getAttribute('position'); for (let i = 0; i < p.count; i++) { const a = p.getX(i), b = p.getY(i), c = p.getZ(i), k = 1 + wave * Math.sin(Math.atan2(b, a) * 5 + c * 6); p.setXYZ(i, x + a * rx * k, y + b * ry * k, z + c * rz * k); } return g;
}
function rope(at: [number, number, number][], r: (t: number) => number, wave = 0, n = 40) {
  const c = new CatmullRomCurve3(at.map((p) => new Vector3(...p))), m = n > 40 ? 8 : 14, g = new TubeGeometry(c, n, 1, m), p = g.getAttribute('position'), q = new Vector3();
  for (let i = 0; i <= n; i++) { const o = c.getPointAt(i / n), k = r(i / n); for (let j = 0; j <= m; j++) { const v = i * (m + 1) + j; q.fromBufferAttribute(p, v).sub(o).multiplyScalar(k * (1 + wave * Math.sin((j / m) * Math.PI * 10))); q.x *= 1.15; p.setXYZ(v, o.x + q.x, o.y + q.y, o.z + q.z); } } return g;
}
/** Turns a path into a coil around itself: gently for waves, tightly for curls. */
function coil(at: [number, number, number][], turns: number, wide: number, phase: number): [number, number, number][] {
  if (!wide) return at; const c = new CatmullRomCurve3(at.map((p) => new Vector3(...p))), n = Math.ceil(turns * 7), out: [number, number, number][] = [];
  for (let i = 0; i <= n; i++) { const t = i / n, p = c.getPointAt(t), a = phase + t * turns * Math.PI * 2, k = wide * ease(0.08, 0.35, t); out.push([p.x + Math.cos(a) * k, p.y, p.z + Math.sin(a) * k * 0.8]); } return out;
}
const LONG: Partial<Record<Hair, { wave: number; turns: number; fat: number; end: number; n: number }>> = {
  long: { wave: 0, turns: 0, fat: 0.022, end: 1.355, n: 15 }, waves: { wave: 0.009, turns: 2.6, fat: 0.021, end: 1.375, n: 15 }, ringlets: { wave: 0.0105, turns: 9, fat: 0.0135, end: 1.41, n: 23 }, curlybob: { wave: 0.01, turns: 5, fat: 0.0135, end: 1.575, n: 21 },
};
/** A curtain from the crown to the jaw, open at the face. */
function curtain() {
  const U = 36, V = 14, pos: number[] = [], idx: number[] = []; for (const inner of [0, 1]) for (let i = 0; i <= U; i++) for (let j = 0; j <= V; j++) { const a = (i / U - 0.5) * 2 * 2.05 + Math.PI, t = j / V, y = 1.725 - t * 0.155, r = (inner ? 0.9 : 1) * (0.093 + 0.014 * Math.sin(t * 2.6) - 0.006 * t * t); pos.push(Math.sin(a) * r * 0.98, y + 0.004 * Math.sin(i * 1.9), 0.012 + Math.cos(a) * r * 1.16); }
  const w = V + 1, s = (U + 1) * w; for (let i = 0; i < U; i++) for (let j = 0; j < V; j++) { const a = i * w + j; idx.push(a, a + w, a + 1, a + 1, a + w, a + w + 1, s + a, s + a + 1, s + a + w, s + a + 1, s + a + w + 1, s + a + w); }
  for (let i = 0; i < U; i++) { const a = i * w + V; idx.push(a, a + w, s + a, s + a, a + w, s + a + w); } for (const i of [0, U]) for (let j = 0; j < V; j++) { const a = i * w + j; idx.push(a, a + 1, s + a, s + a, a + 1, s + a + 1); }
  const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
export function makeHair(kind: Hair, body: BufferGeometry, fem = false): BufferGeometry | null {
  if (kind === 'bald') return null;
  const P = body.getAttribute('position'), N = body.getAttribute('normal'), I = body.index!, pos: number[] = [], idx: number[] = [], to = new Map<number, number>(), f = THICK[kind];
  const grow = (v: number) => { const x = P.getX(v), y = P.getY(v), z = P.getZ(v), d = above(y, z, x, fem); return y < 1.56 || (Math.abs(x) > 0.079 && y < 1.71 && z > -0.03 && z < 0.045) ? 0 : d <= 0 ? 0 : f(x, y, z, d); };
  // A strip just under the hairline, which the paint then cuts off cleanly.
  const edge = (v: number) => { const x = P.getX(v), y = P.getY(v), z = P.getZ(v); return above(y, z, x, fem) > -0.02 && !(Math.abs(x) > 0.079 && y < 1.71 && z > -0.03 && z < 0.045); };
  const put = (v: number) => { let i = to.get(v); if (i === undefined) { const h = grow(v), k = h > 0 ? h : edge(v) ? 0.0015 : -0.004; i = pos.length / 3; to.set(v, i); pos.push(P.getX(v) + N.getX(v) * k, P.getY(v) + N.getY(v) * k, P.getZ(v) + N.getZ(v) * k); } return i; };
  for (let i = 0; i < I.count; i += 3) { const a = I.getX(i), b = I.getX(i + 1), c = I.getX(i + 2); if (P.getY(a) > 1.56 && P.getY(b) > 1.56 && P.getY(c) > 1.56 && (edge(a) || edge(b) || edge(c))) idx.push(put(a), put(b), put(c)); }
  const caps = pos.length / 3, more: BufferGeometry[] = [];
  if (kind === 'bun') more.push(ball(0, 1.752, -0.098, 0.044, 0.04, 0.036, 0.05));
  if (kind === 'afro') { const g = new SphereGeometry(1, 72, 54), p = g.getAttribute('position'); for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + 0.035 * noise(x * 0.16, y * 0.16, z * 0.16) + 0.02 * noise(z * 0.33, x * 0.33, y * 0.33); p.setXYZ(i, x * 0.142 * k, 1.735 + y * 0.128 * k, -0.034 + z * 0.128 * k); } more.push(g); }
  if (kind === 'knot') more.push(ball(0, 1.806, -0.03, 0.034, 0.03, 0.034, 0.06));
  // Long hair falls behind the shoulders in locks: straight, in waves or in coils.
  if (LONG[kind]) { const { wave, turns, fat, end, n } = LONG[kind]!; for (let i = 0; i < n; i++) {
    const k = (2 * i) / (n - 1) - 1, a = k * 1.95, x = Math.sin(a), z = -Math.cos(a), tip = end + 0.03 * Math.abs(k) + (i % 3) * 0.009, at: [number, number, number][] = [[0.062, 1.752, 0.01 + z * 0.075], [0.092, 1.7, 0.008 + z * 0.1], [0.094, 1.63, z * 0.095], ...(kind === 'curlybob' ? [] : [[0.09, 1.55, -0.05 + z * 0.058], [0.1, 1.47, -0.09 + z * 0.035]] as [number, number, number][]), [kind === 'curlybob' ? 0.1 : 0.088, tip, kind === 'curlybob' ? z * 0.09 : -0.112 + z * 0.02]];
    more.push(rope(coil(at.map(([w, y, q]) => [x * w, y, q]), turns, wave, i * 2.1), (t) => fat * (0.55 + 0.45 * ease(0, 0.25, t)) * (1 - (turns > 6 ? 0.45 : 0.8) * ease(0.62, 1, t)), 0.05, turns > 3 ? 90 : 48));
  } }
  if (kind === 'curlytail') for (let i = 0; i < 9; i++) { const a = i * 2.4, w = i ? 0.03 : 0; more.push(rope(coil([[0, 1.758, -0.08], [Math.cos(a) * w, 1.79 + Math.sin(a) * w * 0.4, -0.125 + Math.sin(a) * w * 0.4], [Math.cos(a) * w * 1.5, 1.72, -0.158 + Math.sin(a) * w], [Math.cos(a) * w * 1.6, 1.6, -0.155 + Math.sin(a) * w], [Math.cos(a) * w * 1.1, 1.49 + (i % 3) * 0.02, -0.15 + Math.sin(a) * w * 0.7]], 9, 0.0095, a), (t) => 0.0125 * (0.4 + 0.6 * ease(0, 0.2, t)) * (1 - 0.5 * ease(0.7, 1, t)), 0.05, 90)); }
  // Strands that frame the face.
  if (fem && (kind === 'tail' || kind === 'bun' || kind === 'braid' || kind === 'curlytail')) for (const s of [-1, 1]) more.push(rope([[s * 0.058, 1.728, 0.066], [s * 0.078, 1.705, 0.058], [s * 0.086, 1.665, 0.05], [s * 0.079, 1.622, 0.052], [s * 0.074, 1.592, 0.06]], (t) => 0.0062 * Math.sin(Math.min(1, 0.25 + t * 1.6) * Math.PI / 2) * (1 - 0.85 * ease(0.5, 1, t)), 0.08));
  if (kind === 'tail' && fem) more.push(rope([[0, 1.758, -0.07], [0, 1.79, -0.118], [0, 1.735, -0.168], [0.008, 1.63, -0.168], [-0.006, 1.52, -0.15], [0.004, 1.41, -0.158]], (t) => 0.004 + 0.034 * Math.sin(Math.min(1, t * 1.9 + 0.3) * Math.PI * 0.5) * (1 - ease(0.5, 1, t) * 0.93), 0.07), ball(0, 1.767, -0.088, 0.017, 0.017, 0.012));
  else if (kind === 'tail') more.push(rope([[0, 1.752, -0.075], [0, 1.765, -0.115], [0, 1.7, -0.152], [0, 1.6, -0.15], [0, 1.49, -0.128]], (t) => 0.004 + 0.03 * Math.sin(Math.min(1, t * 1.9 + 0.32) * Math.PI * 0.5) * (1 - ease(0.55, 1, t) * 0.93), 0.05));
  if (kind === 'braid') { more.push(rope([[0, 1.62, -0.085], [0, 1.57, -0.115], [0, 1.5, -0.128], [0, 1.41, -0.134]], (t) => 0.013 * (1 - 0.35 * t))); for (let i = 0; i < 9; i++) { const t = i / 8, y = 1.625 - t * 0.2, z = -0.093 - 0.045 * Math.min(1, t * 2.2), k = 1 - 0.4 * t; more.push(ball((i % 2 ? 1 : -1) * 0.008 * k, y, z, 0.0185 * k, 0.0175 * k, 0.0165 * k)); } more.push(ball(0, 1.4, -0.136, 0.009, 0.024, 0.009)); }
  if (kind === 'bob') more.push(curtain());
  for (const g of more) { const b = pos.length / 3, p = g.getAttribute('position'), q = g.index!; for (let i = 0; i < p.count; i++) pos.push(p.getX(i), p.getY(i), p.getZ(i)); for (let i = 0; i < q.count; i++) idx.push(b + q.getX(i)); g.dispose(); }
  const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3)); g.setIndex(idx); g.setAttribute('cap', new BufferAttribute(Float32Array.from({ length: pos.length / 3 }, (_, i) => (i < caps ? 1 : 0)), 1)); g.computeVertexNormals(); onHead(g);
  // Long hair rests on the back, so its lower part follows the chest.
  if (LONG[kind] && kind !== 'curlybob') { const si = g.getAttribute('skinIndex'), sw = g.getAttribute('skinWeight'); for (let i = caps; i < pos.length / 3; i++) { const k = 1 - ease(1.43, 1.6, pos[i * 3 + 1]); si.setY(i, BONES.indexOf('chest')); sw.setX(i, 1 - k); sw.setY(i, k); } }
  return g;
}
