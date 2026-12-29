// Rest-pose skeleton for the coach. Metres, Y up, facing +Z, the coach's left is +X.
export type V3 = [number, number, number];

export const SEG = { upper: 0.29, fore: 0.26, hand: 0.09, thigh: 0.43, shin: 0.42 };
export const ANKLE_Y = 0.07;

const A = Math.SQRT1_2; // 45 degree A-pose arms
const L8 = (8 * Math.PI) / 180;
export const ARM_DIR: V3 = [A, -A, 0];
export const LEG_DIR: V3 = [Math.sin(L8), -Math.cos(L8), 0];

const along = (p: V3, d: V3, l: number): V3 => [p[0] + d[0] * l, p[1] + d[1] * l, p[2] + d[2] * l];

const shoulder: V3 = [0.185, 1.42, 0];
const elbow = along(shoulder, ARM_DIR, SEG.upper);
const wrist = along(elbow, ARM_DIR, SEG.fore);
const hip: V3 = [0.095, 0.92, 0];
const knee = along(hip, LEG_DIR, SEG.thigh);
const ankle = along(knee, LEG_DIR, SEG.shin);
const m = (v: V3): V3 => [-v[0], v[1], v[2]];

export const BONES = [
  'pelvis', 'spine', 'chest', 'head',
  'clavL', 'upperL', 'foreL', 'handL', 'thighL', 'shinL', 'footL',
  'clavR', 'upperR', 'foreR', 'handR', 'thighR', 'shinR', 'footR',
] as const;
export type Bone = (typeof BONES)[number];

export const REST: Record<Bone, V3> = {
  pelvis: [0, 0.92, 0], spine: [0, 1.03, 0], chest: [0, 1.19, 0], head: [0, 1.48, 0],
  clavL: [0.03, 1.42, 0], upperL: shoulder, foreL: elbow, handL: wrist,
  thighL: hip, shinL: knee, footL: ankle,
  clavR: [-0.03, 1.42, 0], upperR: m(shoulder), foreR: m(elbow), handR: m(wrist),
  thighR: m(hip), shinR: m(knee), footR: m(ankle),
};
