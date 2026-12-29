// Sculpts the coach from smooth distance fields, meshes it (surface nets), and
// writes positions, normals and skin weights to src/coach/classic-data.ts.
import { writeFileSync } from 'node:fs';
import { BONES, REST, ARM_DIR, LEG_DIR, type V3 } from '../src/coach/skeleton.ts';

const CELL = 0.0135;
type Fn = (x: number, y: number, z: number) => number;
const len = Math.hypot;
const ell = (cx: number, cy: number, cz: number, rx: number, ry: number, rz: number): Fn => (x, y, z) => {
  const a = (x - cx) / rx, b = (y - cy) / ry, c = (z - cz) / rz;
  const k0 = len(a, b, c), k1 = len(a / rx, b / ry, c / rz);
  return k1 < 1e-9 ? -Math.min(rx, ry, rz) : (k0 * (k0 - 1)) / k1;
};
const cone = (a: V3, b: V3, r1: number, r2: number): Fn => {
  const d: V3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L2 = d[0] ** 2 + d[1] ** 2 + d[2] ** 2;
  return (x, y, z) => {
    const t = Math.max(0, Math.min(1, ((x - a[0]) * d[0] + (y - a[1]) * d[1] + (z - a[2]) * d[2]) / L2));
    return len(x - a[0] - d[0] * t, y - a[1] - d[1] * t, z - a[2] - d[2] * t) - (r1 + (r2 - r1) * t);
  };
};
/** Ellipsoid stretched along a limb: centre c, long axis d, thickness axis n. */
const limbEll = (c: V3, d: V3, n: V3, rl: number, rn: number, rs: number): Fn => {
  const s: V3 = [d[1] * n[2] - d[2] * n[1], d[2] * n[0] - d[0] * n[2], d[0] * n[1] - d[1] * n[0]];
  const e = ell(0, 0, 0, rl, rn, rs);
  return (x, y, z) => {
    const p = [x - c[0], y - c[1], z - c[2]];
    return e(p[0] * d[0] + p[1] * d[1] + p[2] * d[2], p[0] * n[0] + p[1] * n[1] + p[2] * n[2], p[0] * s[0] + p[1] * s[1] + p[2] * s[2]);
  };
};
const at = (p: V3, d: V3, l: number, dz = 0, dx = 0): V3 => [p[0] + d[0] * l + dx, p[1] + d[1] * l, p[2] + d[2] * l + dz];
const smin = (a: number, b: number, k: number) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };

const b64 = (a: ArrayBufferView) => Buffer.from(a.buffer, a.byteOffset, a.byteLength).toString('base64');
/** `F` sculpts the female figure. Both share one skeleton, so every pose works for either. */
function sculpt(F: boolean) {
const parts: { bone: string; f: Fn; k: number }[] = [];
const add = (bone: string, f: Fn, k = 0.04) => parts.push({ bone, f, k });
const both = (f: Fn): Fn => (x, y, z) => f(Math.abs(x), y, z);

add('pelvis', ell(0, 0.965, 0, F ? 0.156 : 0.152, 0.115, F ? 0.096 : 0.1), 0.05);
add('pelvis', both(F ? ell(0.074, 0.915, -0.055, 0.086, 0.092, 0.08) : ell(0.072, 0.915, -0.052, 0.082, 0.09, 0.078)), 0.04);
add('spine', F ? ell(0, 1.11, 0.002, 0.102, 0.17, 0.074) : ell(0, 1.1, 0.002, 0.126, 0.17, 0.084), 0.05);
add('chest', F ? ell(0, 1.275, -0.004, 0.128, 0.175, 0.088) : ell(0, 1.265, -0.002, 0.15, 0.19, 0.103), 0.05);
add('chest', both(F ? ell(0.092, 1.29, -0.02, 0.05, 0.11, 0.056) : ell(0.115, 1.27, -0.022, 0.056, 0.13, 0.066)), 0.05);
add('chest', both(F ? ell(0.066, 1.298, 0.066, 0.064, 0.062, 0.054) : ell(0.072, 1.33, 0.062, 0.085, 0.062, 0.044)), 0.03);
add('chest', both(cone([0, 1.47, -0.02], [0.14, 1.425, -0.018], F ? 0.043 : 0.055, F ? 0.043 : 0.052)), 0.05);
add('head', cone([0, 1.42, -0.012], [0, 1.57, 0.004], F ? 0.045 : 0.056, F ? 0.041 : 0.05), 0.04);
add('head', F ? ell(0, 1.672, 0.006, 0.073, 0.1, 0.09) : ell(0, 1.672, 0.008, 0.075, 0.103, 0.093), 0.03);
add('head', F ? ell(0, 1.617, 0.042, 0.042, 0.048, 0.046) : ell(0, 1.615, 0.042, 0.05, 0.052, 0.052), 0.035);
add('head', both(ell(F ? 0.073 : 0.076, 1.655, 0, 0.01, 0.025, 0.017)), 0.01);
if (F) add('head', ell(0, 1.768, -0.072, 0.04, 0.037, 0.04), 0.012);

const sh = REST.upperL, el = REST.foreL, wr = REST.handL, hp = REST.thighL, kn = REST.shinL, an = REST.footL;
const N: V3 = [0, 0, 1], PALM: V3 = [-Math.SQRT1_2, -Math.SQRT1_2, 0];
const T = (f: Fn, bone: string, k = 0.03) => add(bone, f, k);
T(F ? ell(sh[0] + 0.004, sh[1] - 0.006, 0, 0.05, 0.054, 0.051) : ell(sh[0] + 0.012, sh[1] - 0.005, 0, 0.062, 0.066, 0.064), 'upperL', 0.04);
T(cone(at(sh, ARM_DIR, 0.03), el, F ? 0.04 : 0.05, F ? 0.031 : 0.037), 'upperL');
T(limbEll(at(sh, ARM_DIR, 0.17, 0.016), ARM_DIR, N, 0.095, F ? 0.031 : 0.04, F ? 0.031 : 0.038), 'upperL');
T(limbEll(at(sh, ARM_DIR, 0.15, -0.02), ARM_DIR, N, 0.105, F ? 0.031 : 0.038, F ? 0.034 : 0.041), 'upperL');
T(cone(el, wr, F ? 0.032 : 0.038, F ? 0.022 : 0.026), 'foreL');
T(limbEll(at(el, ARM_DIR, 0.075), ARM_DIR, N, 0.095, F ? 0.036 : 0.045, F ? 0.034 : 0.041), 'foreL');
T(limbEll(at(wr, ARM_DIR, 0.055), ARM_DIR, PALM, 0.057, F ? 0.021 : 0.024, F ? 0.035 : 0.041), 'handL', 0.02);
T(limbEll(at(wr, ARM_DIR, 0.115), ARM_DIR, PALM, 0.046, F ? 0.016 : 0.018, F ? 0.031 : 0.036), 'handL', 0.02);
T(cone(at(wr, ARM_DIR, 0.03, 0.028), at(wr, ARM_DIR, 0.085, 0.055), 0.016, 0.011), 'handL', 0.015);

T(cone(at(hp, LEG_DIR, 0.02), kn, F ? 0.086 : 0.083, F ? 0.046 : 0.05), 'thighL', 0.045);
T(limbEll(at(hp, LEG_DIR, 0.2, 0.026), LEG_DIR, N, 0.19, F ? 0.055 : 0.058, F ? 0.068 : 0.07), 'thighL', 0.035);
T(limbEll(at(hp, LEG_DIR, 0.22, -0.026), LEG_DIR, N, 0.17, 0.052, 0.062), 'thighL', 0.035);
T(ell(kn[0], kn[1], 0.012, F ? 0.041 : 0.045, 0.05, F ? 0.043 : 0.046), 'shinL');
T(cone(kn, an, F ? 0.04 : 0.044, F ? 0.027 : 0.031), 'shinL');
T(limbEll(at(kn, LEG_DIR, 0.13, -0.022), LEG_DIR, N, 0.13, F ? 0.038 : 0.043, F ? 0.046 : 0.052), 'shinL', 0.035);
T(ell(an[0], 0.046, -0.028, 0.038, 0.044, 0.046), 'footL', 0.03);
T(ell(an[0], 0.038, 0.06, 0.043, 0.034, 0.115), 'footL', 0.035);
T(ell(an[0], 0.03, 0.12, 0.044, 0.026, 0.058), 'footL', 0.03);

// Only x >= 0 limbs are authored, evaluate at |x|. The sole is cut flat.
const parts2 = parts.map((p) => ({ ...p, b: BONES.indexOf(p.bone as never) }));
const field: Fn = (x, y, z) => {
  const ax = Math.abs(x);
  let d = 1;
  for (const p of parts2) d = smin(d, p.f(ax, y, z), p.k);
  return Math.max(d, 0.004 - y);
};

const min = [-0.85, -0.01, -0.2], n = [Math.ceil(1.7 / CELL), Math.ceil(1.82 / CELL), Math.ceil(0.44 / CELL)].map((v) => v + 1);
const g = new Float32Array(n[0] * n[1] * n[2]);
const id = (i: number, j: number, k: number) => i + n[0] * (j + n[1] * k);
for (let k = 0; k < n[2]; k++) for (let j = 0; j < n[1]; j++) for (let i = 0; i < n[0]; i++)
  g[id(i, j, k)] = field(min[0] + i * CELL, min[1] + j * CELL, min[2] + k * CELL);

const pos: number[] = [], tri: number[] = [], vert = new Int32Array(g.length).fill(-1);
const grad = (p: number[]) => {
  const e = 0.002, f = field;
  const v = [f(p[0] + e, p[1], p[2]) - f(p[0] - e, p[1], p[2]), f(p[0], p[1] + e, p[2]) - f(p[0], p[1] - e, p[2]), f(p[0], p[1], p[2] + e) - f(p[0], p[1], p[2] - e)];
  const l = len(v[0], v[1], v[2]) || 1;
  return v.map((q) => q / l);
};
for (let k = 0; k < n[2] - 1; k++) for (let j = 0; j < n[1] - 1; j++) for (let i = 0; i < n[0] - 1; i++) {
  let c = 0; const s = [0, 0, 0];
  const corner = (a: number, b: number, d: number) => g[id(i + a, j + b, k + d)];
  for (const [a, b] of [[0, 0], [0, 1], [1, 0], [1, 1]]) for (let ax = 0; ax < 3; ax++) {
    const p0 = [0, 0, 0], u = (ax + 1) % 3, v = (ax + 2) % 3; p0[u] = a; p0[v] = b;
    const p1 = [...p0]; p1[ax] = 1;
    const f0 = corner(p0[0], p0[1], p0[2]), f1 = corner(p1[0], p1[1], p1[2]);
    if (f0 < 0 !== f1 < 0) { const t = f0 / (f0 - f1); c++; for (let q = 0; q < 3; q++) s[q] += p0[q] + (p1[q] - p0[q]) * t; }
  }
  if (!c) continue;
  const p = [0, 1, 2].map((q) => min[q] + ([i, j, k][q] + s[q] / c) * CELL);
  for (let it = 0; it < 3; it++) { const d = field(p[0], p[1], p[2]); if (Math.abs(d) > CELL) break; const gr = grad(p); for (let q = 0; q < 3; q++) p[q] -= gr[q] * d * 0.8; }
  vert[id(i, j, k)] = pos.length / 3; pos.push(...p);
}
for (let k = 1; k < n[2] - 1; k++) for (let j = 1; j < n[1] - 1; j++) for (let i = 1; i < n[0] - 1; i++) {
  const f0 = g[id(i, j, k)] < 0;
  for (let ax = 0; ax < 3; ax++) {
    const o = [i, j, k]; o[ax]++;
    if (f0 === g[id(o[0], o[1], o[2])] < 0) continue;
    const u = (ax + 1) % 3, v = (ax + 2) % 3;
    const q = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([a, b]) => { const c = [i, j, k]; c[u] -= a; c[v] -= b; return vert[id(c[0], c[1], c[2])]; });
    if (!f0) tri.push(q[0], q[2], q[1], q[0], q[3], q[2]); else tri.push(q[0], q[1], q[2], q[0], q[2], q[3]);
  }
}
const nv = pos.length / 3;

// Skin weights: softmax over distance to each bone's parts, then a few smoothing passes.
const nb = BONES.length;
let W = new Float32Array(nv * nb);
const neighbours: Record<string, string[]> = {
  pelvis: ['spine', 'thighL'], spine: ['pelvis', 'chest'], chest: ['spine', 'head', 'upperL', 'clavL'], head: ['chest'],
  upperL: ['chest', 'clavL', 'foreL'], foreL: ['upperL', 'handL'], handL: ['foreL'],
  thighL: ['pelvis', 'shinL'], shinL: ['thighL', 'footL'], footL: ['shinL'],
};
for (let v = 0; v < nv; v++) {
  const x = Math.abs(pos[v * 3]), y = pos[v * 3 + 1], z = pos[v * 3 + 2], right = pos[v * 3] < 0;
  const best: Record<string, number> = {};
  for (const p of parts2) best[p.bone] = Math.min(best[p.bone] ?? 9, p.f(x, y, z));
  // The shoulder girdle follows the clavicle.
  if (y > 1.33) best.clavL = Math.max(0, 0.13 - x) * 0.6 + Math.max(0, 1.4 - y) * 0.4 + 0.004;
  const main = Object.keys(best).reduce((a, b) => (best[a] < best[b] ? a : b));
  let sum = 0; const w: [number, number][] = [];
  for (const b of [main, ...(neighbours[main] ?? ['chest', 'upperL'])]) {
    if (best[b] === undefined) continue;
    const q = Math.exp(-(best[b] - best[main]) / 0.012);
    const name = right && b.endsWith('L') ? b.slice(0, -1) + 'R' : b;
    w.push([BONES.indexOf(name as never), q]); sum += q;
  }
  for (const [b, q] of w) W[v * nb + b] = q / sum;
}
const adj: Set<number>[] = Array.from({ length: nv }, () => new Set());
for (let t = 0; t < tri.length; t += 3) for (let a = 0; a < 3; a++) { adj[tri[t + a]].add(tri[t + ((a + 1) % 3)]); adj[tri[t + a]].add(tri[t + ((a + 2) % 3)]); }
for (let it = 0; it < 5; it++) {
  const N2 = new Float32Array(W.length);
  for (let v = 0; v < nv; v++) for (let b = 0; b < nb; b++) { let s = 0; for (const a of adj[v]) s += W[a * nb + b]; N2[v * nb + b] = W[v * nb + b] * 0.4 + (s / adj[v].size) * 0.6; }
  W = N2;
}
const P = new Int16Array(nv * 3), Nn = new Int8Array(nv * 3), SI = new Uint8Array(nv * 4), SW = new Uint8Array(nv * 4);
for (let v = 0; v < nv; v++) {
  const p = [pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2]], gr = grad(p);
  for (let q = 0; q < 3; q++) { P[v * 3 + q] = Math.round(p[q] * 16000); Nn[v * 3 + q] = Math.round(gr[q] * 127); }
  const top = [...W.subarray(v * nb, v * nb + nb)].map((w, b) => [w, b]).sort((a, b) => b[0] - a[0]).slice(0, 4);
  const s = top.reduce((a, t) => a + t[0], 0); let left = 255;
  top.forEach((t, q) => { const w = q === 3 ? left : Math.min(left, Math.round((t[0] / s) * 255)); SI[v * 4 + q] = t[1]; SW[v * 4 + q] = w; left -= w; });
  }
const I = new Uint16Array(tri);
if (nv > 65535) throw new Error('too many vertices');
console.log(F ? 'female' : 'male', 'vertices', nv, 'triangles', tri.length / 3);
return `{ P: '${b64(P)}', N: '${b64(Nn)}', SI: '${b64(SI)}', SW: '${b64(SW)}', I: '${b64(I)}' }`;
}
writeFileSync(new URL('../src/coach/classic-data.ts', import.meta.url),
  `// Generated by scripts/build-body.ts. Do not edit.\nexport const SCALE = 1 / 16000;\nexport const CLASSIC = {\n  m: ${sculpt(false)},\n  f: ${sculpt(true)},\n};\n`);
