// Cardio machines. Each move is one turn of the pedals, one stroke or two steps, played on a loop.
import type { Foot, Frame, Hand } from '../coach/pose.ts';
import type { V3 } from '../coach/skeleton.ts';
import { pose } from './moves.ts';
import type { Add } from './exercises.ts';

const TAU = Math.PI * 2, mod = (t: number) => ((t % 1) + 1) % 1, mir = (f: Foot): Foot => [-f[0], f[1], f[2], f[3], -(f[4] ?? 0)];
const loop = (n: number, turn: number, f: (t: number) => Partial<Frame> & { h?: Hand; e?: V3; a?: V3; k?: V3 }, label: string) => Array.from({ length: n }, (_, i) => pose(null, turn / n, { ...f(i / n), ease: 'lin' }, label));
/** Height of the treadmill deck. */
export const DECK = 0.15;

export function cardio(x: Add) {
  /* ---------- Rowing machine ---------- */
  const ROW = { rig: 'rower' as const, cam: 74 }, PALM: V3 = [-1, 0, 0], FOOT: Foot = [0.1, 0.3, 0.6, -42, 4];
  const CATCH = pose(null, 1, { p: [0, 0.44, 0.2], r: [24, 0, 0], s: [8, 0, 0], n: [-16, 0, 0], f: FOOT, k: [0.1, 1, 0.2], h: ['s', -0.05, -0.16, 0.49], a: PALM }), LEGS = pose(CATCH, 1, { p: [0, 0.44, -0.16], r: [14, 0, 0], s: [4, 0, 0], h: ['s', -0.05, -0.2, 0.48] }), END = pose(LEGS, 1, { p: [0, 0.44, -0.19], r: [-18, 0, 0], s: [0, 0, 0], n: [2, 0, 0], h: ['c', -0.05, -0.27, 0.17], e: [0.3, -0.4, -1] });
  const stroke = (d: number, k = 1) => [pose(CATCH, d * 0.3 * k, {}, 'Slide in'), pose(LEGS, d * 0.22, { ease: 'out' }, 'Push'), pose(END, d * 0.18, { ease: 'out' }, 'Pull'), pose(LEGS, d * 0.3 * k, { r: [8, 0, 0] }, 'Arms away')];
  x('row-easy', 'Easy row', 'cardio', 'back quads', 'hamstrings biceps', 'cardio warm', ROW, stroke(3), 'Push with your legs first, then lean back', 'Pull the handle to your lower ribs', 'Let your arms go before you bend your knees');
  x('row-steady', 'Steady row', 'cardio', 'back quads', 'glutes hamstrings biceps', 'cardio', ROW, stroke(2.5), 'Aim for 22 to 26 strokes a minute', 'Most of the work comes from your legs', 'Slide forward slower than you push back');
  x('row-power', 'Power strokes', 'cardio', 'quads back', 'glutes hamstrings', 'cardio hiit', { ...ROW, lv: 2 }, stroke(2.4, 1.2), 'Drive hard, then take your time coming back', 'Keep your back long as you push', 'Few strokes, each one strong');
  x('row-sprint', 'Row sprint', 'cardio', 'quads back', 'hamstrings shoulders', 'cardio hiit pow', { ...ROW, lv: 2 }, stroke(1.75), 'Raise the pace to 30 strokes or more', 'Stay long, do not shorten the slide', 'Snap your hands away at the finish');
  x('row-legs', 'Legs-only row', 'cardio', 'quads glutes', 'back', 'cardio warm', ROW, [pose(CATCH, 1.1, {}, 'Slide in'), pose(LEGS, 0.8, { r: [16, 0, 0], ease: 'out' }, 'Push')], 'Keep your arms straight the whole time', 'Push with your legs only', 'Hold the same forward lean');
  x('row-arms', 'Arms-only row', 'cardio', 'back biceps', 'shoulders', 'cardio warm', ROW, [pose(LEGS, 0.9, {}, 'Reach'), pose(END, 0.7, { r: [-14, 0, 0], ease: 'out' }, 'Pull')], 'Legs stay straight', 'Swing back from your hips, then pull', 'Keep your shoulders low');

  /* ---------- Treadmill ---------- */
  interface Gait { turn: number; stride: number; lift: number; duty: number; lean?: number; slope?: number; bend?: number; bounce?: number; arms?: number; elbow?: number; back?: boolean; high?: number }
  /** One foot at `t` of its cycle: on the belt, then swinging through. */
  const step = (t: number, g: Gait): Foot => {
    const on = t < g.duty, u = on ? t / g.duty : (t - g.duty) / (1 - g.duty), z = on ? g.stride * (0.9 - 1.8 * u) : g.stride * (-0.9 + 1.8 * (0.5 - 0.5 * Math.cos(Math.PI * u))), up = on ? Math.max(0, u - 0.75) * 0.24 : g.lift * Math.sin(Math.PI * Math.min(1, u * 0.92 + 0.08)) + 0.06 * (1 - u);
    return [0.085, 0.07 + DECK + up + z * (g.slope ?? 0), z, on ? -8 * Math.max(0, 1 - u * 5) + 34 * Math.max(0, (u - 0.7) / 0.3) : 34 + (g.lift > 0.15 ? 26 : 6) * Math.sin(Math.PI * u) - 42 * u, 3];
  };
  const gait = (g: Gait, label: string) => loop(12, g.turn, (q) => {
    const t = g.back ? 1 - q : q, l = mod(t), r = mod(t + 0.5), sw = Math.cos(l * TAU), A = g.arms ?? 0.2, b = g.elbow ?? -0.42, bob = -Math.abs(Math.cos(l * TAU)) * (g.bounce ?? 0.02);
    return { p: [0, 0.905 + DECK - (g.bend ?? 0.015) + bob, 0], r: [g.lean ?? 3, sw * 4, 0], s: [0, -sw * 8, 0], n: [-(g.lean ?? 3) * 0.5, sw * 3, 0], fl: step(l, g), fr: mir(step(r, g)), k: [0, 0.3, 1], hl: ['c', 0.03, b + Math.abs(sw) * 0.04 + (b > -0.35 ? Math.max(0, -sw) * 0.12 : 0), 0.08 - sw * A], hr: ['c', -0.03, b + Math.abs(sw) * 0.04 + (b > -0.35 ? Math.max(0, sw) * 0.12 : 0), 0.08 + sw * A], e: [0.2, -0.5, -1], a: [0, 1, 0.5] };
  }, label);
  const TREAD = { rig: 'tread' as const, rpc: 2, cam: 66 }, flat = { ...TREAD, at: [0, 0, 1] as V3 }, hill = { ...TREAD, at: [0, 0.14, 1] as V3 };
  x('tread-walk', 'Treadmill walk', 'cardio', 'quads glutes', 'calves hamstrings', 'cardio warm', flat, gait({ turn: 1.15, stride: 0.27, lift: 0.07, duty: 0.6 }, 'Walk'), 'Stand tall and look ahead', 'Let your arms swing', 'Clip the safety key to your shirt');
  x('tread-brisk', 'Brisk walk', 'cardio', 'quads glutes', 'calves hamstrings', 'cardio warm', flat, gait({ turn: 0.98, stride: 0.32, lift: 0.08, duty: 0.58, lean: 5, elbow: -0.3, arms: 0.22 }, 'Walk'), 'Walk as if you are late', 'Bend your elbows and swing them', 'Do not hold the rails');
  x('tread-hill', 'Incline walk', 'cardio', 'glutes hamstrings', 'calves quads', 'cardio', hill, gait({ turn: 1.1, stride: 0.28, lift: 0.09, duty: 0.6, lean: 10, slope: 0.14, bend: 0.03, elbow: -0.3 }, 'Climb'), 'Raise the incline to 8 percent or more', 'Lean from your ankles, not your waist', 'Slow down before you reach for the rails');
  x('tread-jog', 'Treadmill jog', 'cardio', 'quads calves', 'glutes hamstrings', 'cardio', { ...flat, im: 1 }, gait({ turn: 0.76, stride: 0.27, lift: 0.18, duty: 0.42, lean: 6, elbow: -0.22, bend: 0.04, bounce: 0.03 }, 'Jog'), 'Land softly under your hips', 'Quick, short steps', 'A pace you could hold for ten minutes');
  x('tread-run', 'Treadmill run', 'cardio', 'quads hamstrings', 'calves glutes', 'cardio hiit', { ...flat, im: 1, lv: 2 }, gait({ turn: 0.68, stride: 0.33, lift: 0.27, duty: 0.36, lean: 8, elbow: -0.2, arms: 0.26, bend: 0.05, bounce: 0.03 }, 'Run'), 'Run tall with relaxed shoulders', 'Elbows drive back', 'Stay in the middle of the belt');
  x('tread-sprint', 'Treadmill sprint', 'cardio', 'hamstrings quads', 'glutes calves', 'cardio hiit pow', { ...flat, im: 1, lv: 3 }, gait({ turn: 0.56, stride: 0.37, lift: 0.36, duty: 0.32, lean: 11, elbow: -0.18, arms: 0.3, bend: 0.06, bounce: 0.03 }, 'Sprint'), 'Build up speed over the first few seconds', 'Drive your knees and elbows', 'Slow the belt before you stop');
  x('tread-back', 'Backward walk', 'cardio', 'quads calves', 'glutes', 'cardio warm', { ...flat, back: 1, lv: 2 }, gait({ turn: 1.3, stride: 0.2, lift: 0.08, duty: 0.6, bend: 0.05, back: true }, 'Step back'), 'Start very slowly, one hand near the rail', 'Reach back with your toes', 'Keep your knees soft');

  /* ---------- Elliptical ---------- */
  const glide = (turn: number, o: { lean?: number; back?: boolean; low?: number; rest?: boolean } = {}) => loop(8, turn, (q) => {
    const a = (o.back ? -q : q) * TAU, foot = (t: number): Foot => [0.11, 0.36 + 0.085 * Math.sin(t), 0.02 + 0.2 * Math.cos(t), 10 - 12 * Math.sin(t), 2], c = Math.cos(a);
    return { p: [0, 1.13 - (o.low ?? 0), -0.04], r: [o.lean ?? 5, c * 5, 0], s: [0, -c * 9, 0], n: [-2, 0, 0], fl: foot(a), fr: mir(foot(a + Math.PI)), k: [0, 0.3, 1], hl: ['w', o.rest ? 0.12 : 0.25, o.rest ? 1.28 : 1.42, o.rest ? 0.42 : 0.34 - 0.15 * c], hr: ['w', o.rest ? -0.12 : -0.25, o.rest ? 1.28 : 1.42, o.rest ? 0.42 : 0.34 + 0.15 * c], e: [0.6, -1, -0.4], a: [0, 1, 0.1] };
  }, 'Glide'), ELL = { rig: 'ellip' as const, rpc: 2, cam: 62 };
  x('ellip-easy', 'Easy glide', 'cardio', 'quads glutes', 'calves back', 'cardio warm', ELL, glide(1.25), 'Stand tall with your weight in your heels', 'Push and pull the handles', 'Keep the pace easy enough to chat');
  x('ellip-steady', 'Steady glide', 'cardio', 'quads glutes', 'hamstrings back', 'cardio', ELL, glide(1.02), 'Add resistance until talking takes effort', 'Press through your whole foot', 'Do not bounce');
  x('ellip-sprint', 'Elliptical sprint', 'cardio', 'quads glutes', 'hamstrings shoulders', 'cardio hiit', { ...ELL, lv: 2 }, glide(0.72, { lean: 10, low: 0.02 }), 'Go as fast as you can stay smooth', 'Drive the handles hard', 'Keep your heels down');
  x('ellip-back', 'Backward glide', 'cardio', 'hamstrings glutes', 'quads calves', 'cardio', ELL, glide(1.15, { back: true, lean: 2, low: 0.03 }), 'Pedal backward with bent knees', 'Sit back a little', 'Keep your chest up');
  x('ellip-hands-free', 'Legs-only glide', 'cardio', 'quads glutes', 'abs calves', 'cardio', ELL, glide(1.08, { rest: true }), 'Rest your hands on the middle grips', 'Let your legs do all the work', 'Brace your stomach');

  /* ---------- Stair climber ---------- */
  // The stairs roll down 40 cm in one cycle, so each foot rides one step down while the other reaches up.
  const climb = (turn: number, o: { lean?: number; two?: boolean; kick?: boolean } = {}) => loop(12, turn, (q) => {
    const foot = (t: number): Foot => { const d = 0.58, run = o.two ? 0.55 : 0.4; if (t < d) return [0.1, 0.5 - run * t, 0.16 - run * t, t > 0.45 ? 14 : 0, 3]; const u = (t - d) / (1 - d), e = 0.5 - 0.5 * Math.cos(Math.PI * u), y0 = 0.5 - run * d, z0 = 0.16 - run * d, k = o.kick ? Math.sin(Math.PI * Math.min(1, u * 1.6)) : 0; return [0.1, y0 + (0.5 - y0) * e + 0.09 * Math.sin(Math.PI * u) + k * 0.06, z0 + (0.16 - z0) * e - 0.06 * Math.sin(Math.PI * u) - k * 0.2, 14 * (1 - u) + 20 * Math.sin(Math.PI * u) + k * 30, 3]; }, l = mod(q), sw = Math.cos(l * TAU);
    return { p: [0, 1.12 + 0.012 * Math.cos(l * TAU * 2), -0.05], r: [o.lean ?? 9, sw * 4, 0], n: [-4, 0, 0], fl: foot(l), fr: mir(foot(mod(l + 0.5))), k: [0, 0.4, 1], h: ['w', 0.29, 1.3, 0.34], e: [0.5, -1, -0.5], a: [0, 0.2, 1] };
  }, 'Climb'), ST = { rig: 'stairs' as const, rpc: 2, cam: 74 };
  x('stairs-easy', 'Easy climb', 'cardio', 'quads glutes', 'calves', 'cardio warm', ST, climb(1.7), 'Put your whole foot on each step', 'Touch the rails lightly, do not lean on them', 'Stand tall');
  x('stairs-steady', 'Steady climb', 'cardio', 'quads glutes', 'calves hamstrings', 'cardio', ST, climb(1.35), 'Find a pace you can hold', 'Push through your heels', 'Keep your hips level');
  x('stairs-sprint', 'Stair sprint', 'cardio', 'quads glutes', 'calves hamstrings', 'cardio hiit', { ...ST, lv: 2 }, climb(1, { lean: 13 }), 'Quick feet, light hands', 'Keep every step complete', 'Ease off before you stop');
  x('stairs-kick', 'Climb with kickback', 'cardio', 'glutes', 'quads hamstrings', 'cardio hiit', { ...ST, lv: 2 }, climb(1.9, { kick: true }), 'Press one leg back before each step', 'Squeeze at the top', 'Go slowly and hold the rails lightly');

  /* ---------- Air bike ---------- */
  const spin = (turn: number, o: { lean?: number; legs?: boolean; arms?: boolean } = {}) => loop(8, turn, (q) => {
    const a = q * TAU, foot = (t: number): Foot => { const s = Math.sin(t), c = Math.cos(t); return [0.115, 0.33 - 0.165 * c + 0.075, 0.27 + 0.165 * s - 0.05, 8 + 5 * (1 - s), 0]; }, c = Math.cos(a), REST: Foot = [0.13, 0.4, 0.3, 0, 0];
    return { p: [0, 1.0, -0.1], r: [o.lean ?? 12, c * 5, 0], s: [0, -c * 9, 0], n: [-(o.lean ?? 12) * 0.5, 0, 0], fl: o.arms ? REST : foot(a), fr: mir(o.arms ? REST : foot(a + Math.PI)), k: [0, 0.5, 1], hl: ['w', 0.24, 1.28, 0.36 - (o.legs ? 0 : 0.15 * c)], hr: ['w', -0.24, 1.28, 0.36 + (o.legs ? 0 : 0.15 * c)], e: [0.6, -1, -0.4], a: [0, 1, 0.1] };
  }, 'Pedal'), AIR = { rig: 'airbike' as const, cam: 62 };
  x('air-easy', 'Easy air bike', 'cardio', 'quads shoulders', 'back hamstrings', 'cardio warm', AIR, spin(1.15), 'Push and pull the handles as you pedal', 'Sit tall on the seat', 'The harder you push, the harder it gets');
  x('air-steady', 'Steady air bike', 'cardio', 'quads shoulders', 'back glutes', 'cardio', AIR, spin(0.92), 'Hold one speed on the display', 'Share the work between arms and legs', 'Breathe in a steady rhythm');
  x('air-sprint', 'Air bike sprint', 'cardio', 'quads shoulders', 'back glutes hamstrings', 'cardio hiit pow', { ...AIR, lv: 2 }, spin(0.58, { lean: 18 }), 'Explode for the first few seconds', 'Drive the handles as hard as the pedals', 'Coast to a stop, do not jump off');
  x('air-arms', 'Arms-only air bike', 'cardio', 'shoulders back', 'chest abs', 'cardio warm', AIR, spin(1.05, { arms: true }), 'Rest your feet on the pegs', 'Push and pull with a flat back', 'Turn a little from your ribs');
  x('air-legs', 'Legs-only air bike', 'cardio', 'quads glutes', 'hamstrings', 'cardio warm', AIR, spin(0.95, { legs: true }), 'Hold the handles lightly', 'Push down and pull through', 'Keep your hips still');
}
