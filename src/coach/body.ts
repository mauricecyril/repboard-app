// The coach's body: MakeHuman's base mesh fitted to our skeleton, in three builds for each sex. See scripts/build-figures.py.
import { BufferAttribute, BufferGeometry, Float32BufferAttribute, Uint16BufferAttribute } from 'three';
import { BODIES, SCALE, SHARED } from './body-data.ts';
import { BONES, LEG_DIR, REST, type Bone } from './skeleton.ts';
import type { Able } from '../engine/able.ts';
import type { Sex } from './figure.ts';
import type { Muscle } from '../data/exercises.ts';

const bytes = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const points = (s: string) => Float32Array.from(new Int16Array(bytes(s).buffer), (v) => v * SCALE);
const g = (v: number, c: number, w: number) => Math.exp(-(((v - c) / w) ** 2));
const S = Math.SQRT1_2;

/** How strongly a rest-pose point belongs to a muscle, 0 to 1. */
function belongs(m: Muscle, x: number, y: number, z: number, nx: number, nz: number, sex: Sex | 'classic'): number {
  const ax = Math.abs(x), out = x < 0 ? -nx : nx;
  // Arm coordinates: distance along the A-pose arm and offset from its axis.
  const along = (ax - 0.185) * S + (1.42 - y) * S, off = Math.abs((ax - 0.185) * S - (1.42 - y) * S);
  const arm = ax > 0.19 && off < 0.09 && y > 0.85 ? 1 : 0;
  const torso = ax < 0.2 && y > 0.95 && y < 1.5 && !(arm && along > 0.05) ? 1 : 0, leg = y < 0.95 && !arm ? 1 : 0;
  const f = Math.max(0, Math.min(1, nz * 1.6 + 0.2)), b = Math.max(0, Math.min(1, -nz * 1.6 + 0.2));
  switch (m) {
    case 'chest': return sex === 'classic' ? torso * f * g(y, 1.33, 0.075) * g(ax, 0.08, 0.085) * 1.2 : sex === 'f' ? torso * f * g(y, 1.372, 0.05) * g(ax, 0.075, 0.088) * 1.1 : torso * f * g(y, 1.345, 0.062) * g(ax, 0.085, 0.082) * 1.2;
    case 'abs': return torso * f * g(y, 1.12, 0.13) * g(ax, 0, 0.085) * 1.25;
    case 'obliques': return torso * g(y, 1.1, 0.1) * g(ax, 0.12, 0.045) * 1.2;
    case 'back': return torso * b * (g(y, 1.31, 0.12) * g(ax, 0.09, 0.09)) * 1.25;
    case 'lowerback': return torso * b * g(y, 1.08, 0.08) * g(ax, 0.04, 0.06) * 1.25;
    case 'shoulders': return g(ax, 0.215, 0.055) * g(y, 1.4, 0.065) * 1.2;
    case 'biceps': return arm * f * g(along, 0.17, 0.075) * 1.3;
    case 'triceps': return arm * b * g(along, 0.15, 0.09) * 1.3;
    case 'glutes': return b * g(y, 0.915, 0.075) * g(ax, 0.08, 0.075) * 1.3;
    case 'quads': return leg * f * g(y, 0.7, 0.15) * 1.25;
    case 'hamstrings': return leg * b * g(y, 0.68, 0.13) * 1.25;
    case 'calves': return leg * Math.max(b, 0.25 * Math.max(0, out)) * g(y, 0.36, 0.085) * 1.3;
  }
}


/** Heat for each point, from one strength per muscle, 0 to 1. */
export function warm(geo: BufferGeometry, levels: [Muscle, number][], sex: Sex | 'classic') {
  const h = geo.getAttribute('heat') as BufferAttribute, p = geo.getAttribute('position').array, n = geo.getAttribute('normal').array;
  for (let i = 0; i < h.count; i++) { let v = 0; const j = i * 3; for (const [m, k] of levels) v = Math.max(v, k * belongs(m, p[j], p[j + 1], p[j + 2], n[j], n[j + 2], sex)); (h.array as Float32Array)[i] = Math.min(1, v); }
  h.needsUpdate = true;
}
function skinned(P: Float32Array, si: Uint8Array, sw: Uint8Array) {
  const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(P, 3)); g.setAttribute('skinIndex', new Uint16BufferAttribute(Array.from(si), 4)); g.setAttribute('skinWeight', new BufferAttribute(sw, 4, true)); g.setAttribute('heat', new Float32BufferAttribute(new Float32Array(P.length / 3), 1)); return g;
}
/** Shapes a rest-pose body to the user's own: a bump, or a limb that ends early in a rounded tip. Returns the points that were moved to a tip. */
export function shape(P: Float32Array, si: ArrayLike<number>, sw: ArrayLike<number>, a?: Able): Set<number> {
  const cut = new Set<number>(), n = P.length / 3; if (!a) return cut;
  /** The arm or leg a point belongs to, by its strongest bone. */
  const mine = (i: number) => { let b = 0; for (let q = 1; q < 4; q++) if (sw[i * 4 + q] > sw[i * 4 + b]) b = q; return BONES[si[i * 4 + b]]; };
  const bump = [0, 0.05, 0.092, 0.135, 0.035][a.preg];
  if (bump) for (let i = 0; i < n; i++) { const j = i * 3, x = P[j], y = P[j + 1], z = P[j + 2], b = mine(i); if (z < 0 || /^(upper|fore|hand|clav)/.test(b)) continue; const up = (y - 1.075) / (y > 1.075 ? 0.15 : 0.13), w = Math.max(0, 1 - (x / 0.155) ** 2 - up * up) ** 0.85 * Math.min(1, z / 0.04); P[j + 2] = z + bump * w; P[j] = x * (1 + bump * 0.7 * w); }
  const ends: [number, string, 'L' | 'R'][] = [[a.al, 'arm', 'L'], [a.ar, 'arm', 'R'], [a.ll, 'leg', 'L'], [a.lr, 'leg', 'R']];
  for (const [s, what, S] of ends) {
    const sg = S === 'L' ? 1 : -1; // A shoe would show through the boot, so it shrinks inside it.
    if (s === 3 && what === 'leg') { const f = REST[`foot${S}` as Bone]; for (let i = 0; i < n; i++) { const j = i * 3; if (P[j] * sg > 0 && P[j + 1] < 0.1) { P[j] = f[0] + (P[j] - f[0]) * 0.55; P[j + 1] = 0.05 + (P[j + 1] - 0.05) * 0.5; P[j + 2] *= 0.75; } } }
    if (s < 4) continue; const leg = what === 'leg', o = REST[`${leg ? 'thigh' : 'upper'}${S}` as Bone], d = leg ? [LEG_DIR[0] * sg, LEG_DIR[1]] : [Math.SQRT1_2 * sg, -Math.SQRT1_2], at = leg ? (s === 4 ? 0.57 : 0.25) : s === 4 ? 0.395 : 0.175, cap = leg ? 0.055 : 0.038, parts = leg ? ['thigh', 'shin', 'foot'] : ['upper', 'fore', 'hand'], bone = BONES.indexOf(`${parts[s === 4 ? 1 : 0]}${S}` as Bone), pick: [number, number][] = []; let ring = 0, m = 0;
    for (let i = 0; i < n; i++) { const b = mine(i); if (!parts.some((p) => b === `${p}${S}`) && !(leg && b === 'pelvis' && P[i * 3] * sg > 0)) continue; const j = i * 3, t = (P[j] - o[0]) * d[0] + (P[j + 1] - o[1]) * d[1]; if (t > at) pick.push([i, t]); else if (t > at - 0.03) { ring += Math.hypot(P[j] - o[0] - d[0] * t, P[j + 1] - o[1] - d[1] * t, P[j + 2]); m++; } }
    const R = m ? ring / m : 0.045, far = Math.max(...pick.map((p) => p[1])) - at;
    for (const [i, t] of pick) {
      const j = i * 3, q = Math.min(1, ((t - at) / far) ** 0.6) * (Math.PI / 2), rx = P[j] - o[0] - d[0] * t, ry = P[j + 1] - o[1] - d[1] * t, rz = P[j + 2], l = Math.hypot(rx, ry, rz) || 1, near = t - at < 0.02 ? l : R, k = (near * Math.cos(q)) / l, x = at + cap * Math.sin(q);
      P[j] = o[0] + d[0] * x + rx * k; P[j + 1] = o[1] + d[1] * x + ry * k; P[j + 2] = rz * k; cut.add(i);
      for (let w = 0; w < 4; w++) { (si as number[])[i * 4 + w] = w ? 0 : bone; (sw as number[])[i * 4 + w] = w ? 0 : 255; }
    }
  }
  return cut;
}
const tris = (q: Uint16Array) => { const t: number[] = []; for (let i = 0; i < q.length; i += 4) { t.push(q[i], q[i + 1], q[i + 2]); if (q[i + 3] !== q[i + 2]) t.push(q[i], q[i + 2], q[i + 3]); } return t; };
export interface Body { geo: BufferGeometry; /** The triangles that clothes can cover. */ cloth: BufferGeometry; eye: number[]; setLevels(l: Partial<Record<Muscle, number>>): void; dispose(): void }
export function makeBody(sex: Sex, build: number, able?: Able): Body {
  const D = BODIES[sex], P = points(D.P[build]), n = P.length / 3, SI = bytes(SHARED.SI), SW = bytes(SHARED.SW), cut = shape(P, SI, SW, able), geo = skinned(P, SI, SW), index = tris(new Uint16Array(bytes(SHARED.Q).buffer));
  geo.setIndex(index);
  // The closed hand: how far each point moves, and which way it then faces.
  const fist = new Float32Array(P.length), gi = new Uint16Array(bytes(D.gi).buffer), gd = points(D.gd); gi.forEach((v, i) => { if (cut.has(v)) return; for (let q = 0; q < 3; q++) fist[v * 3 + q] = gd[i * 3 + q]; });
  const shut = new BufferGeometry(); shut.setAttribute('position', new BufferAttribute(P.map((v, i) => v + fist[i]), 3)); shut.setIndex(index); shut.computeVertexNormals(); geo.computeVertexNormals();
  geo.setAttribute('fist', new BufferAttribute(fist, 3)); geo.setAttribute('fistN', shut.getAttribute('normal')); geo.setAttribute('tint', pad(bytes(D.tint), n));
  const part = new Float32Array(n); for (let i = SHARED.eyes; i < n; i++) part[i] = cut.has(i) ? 0 : i < SHARED.shoes ? 1 : 2; geo.setAttribute('part', new BufferAttribute(part, 1));
  const cloth = new BufferGeometry(); for (const k of Object.keys(geo.attributes)) cloth.setAttribute(k, geo.attributes[k]);
  const wear: number[] = []; for (let i = 0; i < index.length; i += 3) { const v = index[i], y = P[v * 3 + 1]; if ((v < SHARED.eyes || cut.has(v)) && y > 0.08 && y < 1.54) wear.push(index[i], index[i + 1], index[i + 2]); } cloth.setIndex(wear);
  shut.dispose();
  return { geo, cloth, eye: D.eye[build], setLevels(l) { const on = Object.entries(l) as [Muscle, number][]; warm(geo, on, sex); }, dispose() { geo.dispose(); cloth.dispose(); } };
}
/** Eyes and shoes have no skin shades. */
function pad(t: Uint8Array, n: number) { const a = new Uint8Array(n * 4).fill(128); for (let i = 3; i < a.length; i += 4) a[i] = 0; a.set(t); return new BufferAttribute(a, 4, true); }
/** Every point of a head-only mesh follows the head. */
export function onHead(g: BufferGeometry) { const n = g.getAttribute('position').count, si = new Uint16Array(n * 4), sw = new Float32Array(n * 4); for (let i = 0; i < n; i++) { si[i * 4] = BONES.indexOf('head'); sw[i * 4] = 1; } g.setAttribute('skinIndex', new BufferAttribute(si, 4)); g.setAttribute('skinWeight', new BufferAttribute(sw, 4)); return g; }
