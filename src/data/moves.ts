// Pose shorthand used to author the exercise library.
import { mirrorFoot, mirrorFrame, mirrorHand, type Foot, type Frame, type Hand } from '../coach/pose.ts';
import type { V3 } from '../coach/skeleton.ts';

/** Symmetric fields (h, f, e, a, k) set both sides from the coach's left. */
export interface Spec extends Partial<Omit<Frame, 'd'>> { h?: Hand; f?: Foot; e?: V3; a?: V3; k?: V3 }
const mx = (v: V3): V3 => [-v[0], v[1], v[2]];

export function pose(base: Frame | null, d: number, o: Spec = {}, label?: string): Frame {
  const b: Frame = base ?? {
    d, p: [0, 0.915, 0], r: [0, 0, 0], s: [0, 0, 0], n: [0, 0, 0],
    hl: ['s', 0.07, -0.53, 0.05], hr: ['s', -0.07, -0.53, 0.05], fl: [0.1, 0.07, 0, 0, 8], fr: [-0.1, 0.07, 0, 0, -8],
    el: [0.35, -0.3, -0.9], er: [-0.35, -0.3, -0.9], al: [0, 0, 1], ar: [0, 0, 1],
  };
  const { h, f, e, a, k, ...rest } = o;
  const out: Frame = { ...b, ease: undefined, arc: undefined, lift: undefined, ...rest, d, label };
  if (h) { if (!o.hl) out.hl = h; if (!o.hr) out.hr = mirrorHand(h); }
  if (f) { if (!o.fl) out.fl = f; if (!o.fr) out.fr = mirrorFoot(f); }
  if (e) { if (!o.el) out.el = e; if (!o.er) out.er = mx(e); }
  if (a) { if (!o.al) out.al = a; if (!o.ar) out.ar = mx(a); }
  if (k) { if (!o.kl) out.kl = k; if (!o.kr) out.kr = mx(k); }
  return out;
}
/** Repeat the same frames on the other side. */
export const alt = (...fr: Frame[]) => [...fr, ...fr.map(mirrorFrame)];

export const STAND = pose(null, 1);
export const ATH = pose(STAND, 1, { p: [0, 0.84, -0.04], r: [14, 0, 0], f: [0.16, 0.07, 0, 0, 12], h: ['c', 0.02, -0.2, 0.2], e: [0.4, -1, -0.2] });
export const SQUAT = pose(STAND, 1, { p: [0, 0.46, -0.25], r: [40, 0, 0], n: [-22, 0, 0], f: [0.17, 0.07, 0, 0, 20] });
export const SQTOP = pose(STAND, 1, { f: [0.17, 0.07, 0, 0, 20] });
export const HINGE = pose(STAND, 1, { p: [0, 0.86, -0.2], r: [76, 0, 0], n: [-12, 0, 0] });
export const BENT = pose(STAND, 1, { p: [0, 0.82, -0.2], r: [58, 0, 0], n: [-10, 0, 0], f: [0.12, 0.07, 0, 0, 6] });
export const SPLIT = pose(STAND, 1, { p: [0, 0.8, -0.08], fl: [0.1, 0.07, 0.3, 0, 4], fr: [-0.1, 0.13, -0.42, 45, -4] });
export const LUNGE = pose(SPLIT, 1, { p: [0, 0.47, -0.08], r: [6, 0, 0], fr: [-0.1, 0.16, -0.48, 62, -4] });
export const PLANK = pose(null, 1, { p: [0, 0.44, 0.03], r: [70, 0, 0], n: [-8, 0, 0], h: ['w', 0.2, 0.045, 0.52], e: [0.5, -0.8, -0.4], f: [0.09, 0.13, -0.76, 62, 0], flat: 1 });
export const PUSHLOW = pose(PLANK, 1, { p: [0, 0.21, 0.05], r: [86, 0, 0], e: [0.8, -0.6, -0.5] });
export const FPLANK = pose(PLANK, 1, { p: [0, 0.29, 0.03], r: [81, 0, 0], h: ['w', 0.13, 0.045, 0.75], e: [0.1, 0, 1], f: [0.09, 0.13, -0.79, 62, 0] });
export const SUP = pose(null, 1, { p: [0, 0.11, 0], r: [-90, 0, 0], h: ['w', 0.3, 0.05, -0.02], e: [0.8, 0, -0.4], a: [1, 0, 0], f: [0.12, 0.07, 0.42, 0, 4] });
export const SUPL = pose(SUP, 1, { f: [0.06, 0.09, 0.84, -80, 0], k: [0, 0.8, -0.3] });
export const QUAD = pose(null, 1, { p: [0, 0.47, -0.2], r: [75, 0, 0], n: [-6, 0, 0], h: ['w', 0.19, 0.045, 0.31], e: [0.5, -0.8, -0.4], f: [0.11, 0.06, -0.62, 165, 0], k: [0, -1, 0.4], flat: 1 });
export const KNEEL = pose(null, 1, { p: [0, 0.47, 0], f: [0.12, 0.06, -0.42, 165, 0], k: [0, -0.7, 1] });
export const SIT = pose(null, 1, { p: [0, 0.11, -0.1], r: [-28, 0, 0], s: [14, 0, 0], f: [0.09, 0.07, 0.48, 0, 0], h: ['c', -0.12, -0.24, 0.3], e: [0.5, -0.8, 0] });
export const BENCHSUP = pose(null, 1, { p: [0, 0.54, 0], r: [-90, 0, 0], f: [0.24, 0.07, 0.32, 0, 12], h: ['c', 0.02, -0.04, 0.53], e: [0.7, -0.5, -0.5], a: [-1, 0, 0] });
export const RACK: Spec = { h: ['c', 0.03, 0.03, 0.14], e: [0.25, -1, 0.35], a: [0, 0.2, -1] };
export const GOBLET: Spec = { h: ['c', -0.14, -0.14, 0.2], e: [0.35, -1, 0.1], a: [-0.3, 1, 0] };
export const HANG: Spec = { h: ['s', 0.09, -0.53, 0.02], a: [0, 0, 1] };
