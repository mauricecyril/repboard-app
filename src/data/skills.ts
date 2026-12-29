// Advanced calisthenics: muscle-ups, levers, planches, flags and handstands, each with steps toward it.
// `top` is the most reps, or seconds held, that one set should ask for. These appear in workouts only when the user turns them on.
import type { Frame, Hand } from '../coach/pose.ts';
import type { V3 } from '../coach/skeleton.ts';
import { alt, KNEEL, PLANK, pose, PUSHLOW, SQTOP, STAND, SUP } from './moves.ts';
import { CLASP } from './adaptive.ts';
import type { Add } from './exercises.ts';

const hold = (f: Frame) => [pose(f, 1.6, {}, 'Hold'), pose(f, 1.6, { p: [f.p[0], f.p[1] + 0.006, f.p[2]] }, 'Breathe')];
const BAR = { rig: 'bar' as const, skill: 1 as const }, AWAY: V3 = [-1, 0, 0];
const HB: Hand = ['w', 0.27, 2.2, 0];
const HG = pose(null, 1, { p: [0, 1.17, -0.03], n: [-6, 0, 0], h: HB, e: [1, 0, 0.2], a: AWAY, f: [0.06, 0.34, -0.12, 40, 0] });
const HIGH = pose(HG, 1, { p: [0, 1.72, -0.2], r: [-6, 0, 0], s: [-10, 0, 0], e: [0.7, -1, -0.2], f: [0.06, 0.92, 0.02, 40, 0] });
/** Chest over the bar, elbows bent, and the straight-arm support above it. */
const OVERBAR = pose(HG, 1, { p: [0, 1.93, -0.16], r: [38, 0, 0], n: [-16, 0, 0], e: [0.4, 0.4, -1], f: [0.06, 1.12, -0.22, 50, 0] }), SUPPORT = pose(HG, 1, { p: [0, 2.26, -0.1], r: [10, 0, 0], n: [-6, 0, 0], e: [0.4, 0, -1], f: [0.06, 1.43, -0.3, 50, 0] });
/** Flat under the bar, face up, and flat in front of the arms, face down. */
const FRONT = pose(HG, 1, { p: [0, 1.66, 0.44], r: [-88, 0, 0], n: [10, 0, 0], e: [1, 0, 0], f: [0.05, 1.67, 1.28, -70, 0], k: [0, 1, 0] }), BACK = pose(HG, 1, { p: [0, 1.68, -0.5], r: [90, 0, 0], n: [-14, 0, 0], e: [1, 0, 0], f: [0.05, 1.68, -1.34, 160, 0], k: [0, -1, 0] });
/** Upside down on straight arms. */
const HAND = pose(null, 1, { p: [0, 1.12, 0], r: [180, 0, 0], n: [-14, 0, 0], h: ['w', 0.2, 0.045, 0.0], e: [0.8, 0, -0.6], f: [0.05, 1.96, 0.0, 225, 0], k: [0, 0, -1], flat: 1 });
/** Balanced on straight arms with the feet off the floor. */
const PLA = pose(null, 1, { p: [0, 0.6, -0.27], r: [88, 0, 0], n: [-16, 0, 0], h: ['w', 0.19, 0.045, 0.1], e: [0.6, 0, -1], f: [0.05, 0.62, -1.11, 160, 0], k: [0, -1, 0], flat: 1 });
const line = (deg: number, y: number, z: number): Partial<Frame> => { const a = (deg * Math.PI) / 180, u = [Math.cos(a), Math.sin(a)]; return { p: [0, y - 0.5 * u[0], z - 0.5 * u[1]], r: [deg, 0, 0], fl: [0.05, y - 1.34 * u[0], z - 1.34 * u[1], deg + 40, 0], fr: [-0.05, y - 1.34 * u[0], z - 1.34 * u[1], deg + 40, 0] }; };

export function skills(x: Add) {
  /* ---------- Muscle-ups ---------- */
  x('high-pull-up', 'Chest-to-bar pull-up', 'pull', 'back biceps', 'shoulders abs', 'str', { ...BAR, lv: 2, top: 5, cam: 140 }, [pose(HG, 1.4, {}, 'Lower'), pose(HIGH, 0.7, { ease: 'out' }, 'Pull hard')],
    'Pull fast, elbows down and back', 'Touch your chest to the bar', 'The first step toward a muscle-up');
  x('muscle-up-slow', 'Slow muscle-up lowering', 'pull', 'back triceps', 'chest shoulders biceps', 'str', { ...BAR, lv: 2, top: 4, cam: 62 }, [pose(SUPPORT, 1, {}, 'On top'), pose(OVERBAR, 2, {}, 'Lower'), pose(HIGH, 1.8, {}, 'Roll under'), pose(HG, 2, {}, 'To a hang')],
    'Start on top, using a box or a jump', 'Roll your wrists under slowly', 'Keep the bar close to your chest');
  x('muscle-up', 'Muscle-up', 'pull', 'back triceps chest', 'biceps shoulders abs', 'str pow', { ...BAR, lv: 3, top: 4, cam: 62 }, [pose(HG, 1, { p: [0, 1.17, -0.1], f: [0.06, 0.38, 0.22, 20, 0] }, 'Hang'), pose(HIGH, 0.65, { ease: 'out' }, 'Pull'), pose(OVERBAR, 0.45, {}, 'Turn over'), pose(SUPPORT, 0.8, {}, 'Press'), pose(OVERBAR, 0.9, {}, 'Lower'), pose(HIGH, 0.8, {}, 'Under')],
    'Pull the bar toward your hips', 'Throw your chest over the bar', 'Finish with straight arms');
  x('bar-dip', 'Straight-bar dip', 'push', 'triceps chest', 'shoulders', 'str', { ...BAR, lv: 2, top: 8, cam: 62 }, [pose(SUPPORT, 1, {}, 'Press'), pose(OVERBAR, 1.5, {}, 'Lower')],
    'Support yourself on top of the bar', 'Lean forward as you lower', 'Touch your lower chest to the bar');
  const RG = pose(HG, 1, { p: [0, 0.97, -0.03], h: ['w', 0.24, 2.0, 0], a: [0, 0, 1], f: [0.07, 0.34, -0.42, 85, 0], k: [0, -0.2, 1] });
  x('ring-muscle-up', 'Ring muscle-up', 'pull', 'back triceps chest', 'biceps shoulders abs', 'str pow', { rig: 'rings', at: [0, 2.6, 0], skill: 1, lv: 3, top: 3, cam: 46 }, [pose(RG, 1, {}, 'Hang'), pose(RG, 0.8, { p: [0, 1.52, -0.18], r: [-4, 0, 0], h: ['w', 0.16, 2.0, 0.04], e: [0.5, -1, 0], f: [0.07, 0.84, -0.42, 85, 0], ease: 'out' }, 'Pull'), pose(RG, 0.5, { p: [0, 1.68, -0.18], r: [30, 0, 0], n: [-12, 0, 0], h: ['w', 0.24, 1.96, 0.02], e: [0.3, 0.3, -1], f: [0.07, 0.96, -0.5, 85, 0] }, 'Turn over'), pose(RG, 0.9, { p: [0, 2.04, -0.03], r: [4, 0, 0], h: ['w', 0.26, 1.98, 0], e: [0.3, 0, -1], f: [0.07, 1.36, -0.4, 85, 0] }, 'Press'), pose(RG, 1, { p: [0, 1.62, -0.18], r: [20, 0, 0], h: ['w', 0.22, 1.98, 0.02], e: [0.4, -0.2, -1], f: [0.07, 0.94, -0.46, 85, 0] }, 'Lower')],
    'Use a false grip, wrists over the rings', 'Pull to your chest, then lean through', 'Press until your arms are straight');

  /* ---------- Harder pull-ups ---------- */
  x('l-pull-up', 'L-sit pull-up', 'pull', 'back biceps abs', 'quads', 'str', { ...BAR, lv: 3, top: 6, cam: 66 }, [pose(HG, 1.5, { r: [-8, 0, 0], f: [0.05, 1.16, 0.83, -60, 0], k: [0, 1, 0] }, 'Lower'), pose(HG, 1.1, { p: [0, 1.6, -0.12], r: [-8, 0, 0], e: [0.8, -1, 0.1], f: [0.05, 1.6, 0.73, -60, 0], k: [0, 1, 0] }, 'Pull')],
    'Hold your legs straight out in front', 'Pull without letting them drop', 'Bend your knees to make it easier');
  x('archer-pull-up', 'Archer pull-up', 'pull', 'back biceps', 'shoulders abs', 'str', { ...BAR, lv: 3, top: 6, rpc: 2, cam: 160 }, alt(pose(HG, 1.4, { h: ['w', 0.46, 2.18, 0], p: [0, 1.22, -0.03], f: [0.06, 0.4, -0.12, 40, 0] }, 'Lower'), pose(HG, 1.2, { h: ['w', 0.46, 2.18, 0], p: [0.26, 1.6, -0.12], r: [4, 0, 0], el: [0.6, -1, 0.1], f: [0.06, 0.8, -0.3, 45, 0], fl: [0.3, 0.8, -0.3, 45, 0], fr: [0.18, 0.8, -0.3, 45, 0] }, 'Pull to one side')),
    'Take a wide grip', 'Pull toward one hand, the other arm stays long', 'A step toward one-arm pull-ups');
  x('typewriter', 'Typewriter pull-up', 'pull', 'back biceps', 'shoulders abs', 'str', { ...BAR, lv: 3, top: 6, rpc: 2, cam: 160 }, alt(pose(HG, 1.1, { h: ['w', 0.44, 2.18, 0], p: [0.24, 1.58, -0.13], r: [6, 0, 0], e: [0.7, -1, 0], fl: [0.3, 0.8, -0.32, 45, 0], fr: [0.18, 0.8, -0.32, 45, 0] }, 'Slide across'), pose(HG, 0.8, { h: ['w', 0.44, 2.18, 0], p: [0, 1.56, -0.14], r: [6, 0, 0], e: [0.8, -1, 0], f: [0.06, 0.78, -0.32, 45, 0] }, 'Centre')),
    'Stay at the top, chin over the bar', 'Slide from one hand to the other', 'Do not drop between sides');
  x('toes-to-bar', 'Toes to bar', 'core', 'abs', 'back quads', 'str core', { ...BAR, lv: 3, top: 8, cam: 72 }, [pose(HG, 1.4, {}, 'Lower'), pose(HG, 1.1, { p: [0, 1.32, 0.17], r: [-68, 0, 0], s: [38, 0, 0], f: [0.08, 2.14, 0.2, -20, 0], k: [0, 0.6, 1], arc: true }, 'Toes up')],
    'Pull down on the bar as you lift', 'Touch your toes between your hands', 'Lower without a swing');
  x('hanging-wipers', 'Hanging windshield wipers', 'core', 'obliques abs', 'back', 'str core', { ...BAR, lv: 3, top: 8, rpc: 2, cam: 18 }, alt(pose(HG, 1.1, { p: [0, 1.4, 0.2], r: [-62, 0, -10], s: [18, 0, 0], fl: [0.62, 1.95, 0.42, -30, 20], fr: [0.52, 1.9, 0.46, -30, 20], k: [0, 0.6, 1] }, 'Swing'), pose(HG, 0.7, { p: [0, 1.4, 0.2], r: [-62, 0, 0], s: [18, 0, 0], f: [0.06, 2.16, 0.46, -30, 0], k: [0, 0.6, 1] }, 'Centre')),
    'Lift your legs up to the bar first', 'Turn them side to side like a wiper', 'Move only as far as you can control');

  /* ---------- Levers ---------- */
  x('front-tuck', 'Tuck front lever', 'pull', 'back abs', 'shoulders', 'str core', { ...BAR, hold: 1, lv: 2, top: 15, cam: 78 }, hold(pose(FRONT, 1, { p: [0, 1.65, 0.42], r: [-84, 0, 0], s: [14, 0, 0], f: [0.08, 1.74, 0.4, -20, 0], k: [0, 1, 0.1] })),
    'Hang, then lift until your back is level', 'Knees tucked, arms straight', 'Push the bar down toward your hips');
  x('front-one', 'One-leg front lever', 'pull', 'back abs', 'shoulders glutes', 'str core', { ...BAR, hold: 1, each: 1, lv: 3, top: 12, cam: 78 }, hold(pose(FRONT, 1, { fr: [-0.08, 1.74, 0.42, -20, 0], kr: [0, 1, 0.1] })),
    'Start in a tuck and straighten one leg', 'Keep your hips level with your shoulders', 'Swap legs halfway');
  x('front-lever', 'Front lever (cantilever)', 'pull', 'back abs', 'shoulders glutes', 'str core', { ...BAR, hold: 1, lv: 3, top: 10, cam: 78 }, hold(FRONT),
    'Your whole body level, face up', 'Straight arms, shoulders pulled down', 'Squeeze your glutes and point your toes');
  x('front-raise-lever', 'Front lever raises', 'pull', 'back abs', 'shoulders', 'str core', { ...BAR, lv: 3, top: 5, cam: 78 }, (() => { const m = pose(FRONT, 0.8, { p: [0, 1.31, 0.32], r: [-44, 0, 0], f: [0.05, 0.7, 0.9, -20, 0], ease: 'in' }, 'Raise'); return [pose(HG, 1, { ease: 'out' }, 'Lower'), m, pose(FRONT, 0.8, { ease: 'out' }, 'Raise'), pose(m, 1, { ease: 'in' }, 'Lower')]; })(),
    'Lift from a hang with a straight body', 'Pull with straight arms', 'Tuck your knees if you lose the line');
  x('skin-cat', 'Skin the cat', 'pull', 'back shoulders', 'abs chest', 'str', { ...BAR, lv: 2, top: 4, cam: 74 }, (() => { const T = { k: [0, 1, 0.2] as V3 }; const up = pose(HG, 1.3, { p: [0, 1.66, 0.36], r: [-84, 0, 0], s: [16, 0, 0], f: [0.08, 1.8, 0.32, -20, 0], ...T }, 'Lift'), over = pose(HG, 1.3, { p: [0, 2.1, 0.08], r: [-165, 0, 0], s: [16, 0, 0], f: [0.08, 2.0, -0.26, -120, 0], k: [0, 0.2, -1] }, 'Over'), low = pose(HG, 1.6, { p: [0, 1.93, -0.4], r: [-236, 0, 0], s: [14, 0, 0], f: [0.08, 1.52, -0.52, -190, 0], k: [0, -1, -0.2] }, 'Lower behind'); return [pose(HG, 1.4, {}, 'Hang'), up, over, low, pose(over, 1.3, {}, 'Back'), pose(up, 1.3, {}, 'Return')]; })(),
    'Tuck and roll your hips between your arms', 'Lower only as far as your shoulders allow', 'Return the same way, slowly');
  x('back-tuck', 'Tuck back lever', 'push', 'shoulders back', 'chest biceps abs', 'str core', { ...BAR, hold: 1, lv: 2, top: 15, cam: 70 }, hold(pose(BACK, 1, { p: [0, 1.7, -0.46], r: [96, 0, 0], s: [12, 0, 0], f: [0.08, 1.4, -0.52, 120, 0], k: [0, -0.4, 1] })),
    'Roll through into a tuck, face down', 'Keep your arms straight and elbows turned in', 'Come out if your elbows ache');
  x('back-lever', 'Back lever', 'push', 'shoulders back', 'chest biceps glutes', 'str core', { ...BAR, hold: 1, lv: 3, top: 10, cam: 70 }, hold(BACK),
    'Your whole body level, face down', 'Squeeze your glutes and thighs', 'Lower slowly out of it');
  x('human-flag', 'Human flag', 'core', 'obliques shoulders', 'back abs', 'str core', { rig: 'bar', back: 1, skill: 1, hold: 1, each: 1, lv: 3, top: 8, cam: 8 }, hold(pose(null, 1, { p: [0.0, 1.32, 0], r: [0, 0, 88], s: [0, 0, 2], hl: ['w', -0.98, 1.72, 0.02], hr: ['w', -0.98, 0.94, 0.02], el: [0, 0, -1], er: [0, 0, -1], al: [0, 1, 0], ar: [0, 1, 0], fl: [0.84, 1.42, 0, 0, 0, 90], fr: [0.84, 1.3, 0, 0, 0, 90] })),
    'Pull with the top arm, push with the bottom one', 'Keep both arms straight', 'Use a post that cannot tip or bend');
  x('flag-tuck', 'Tuck flag', 'core', 'obliques shoulders', 'back abs', 'str core', { rig: 'bar', back: 1, skill: 1, hold: 1, each: 1, lv: 2, top: 10, cam: 8 }, hold(pose(null, 1, { p: [0.0, 1.3, 0], r: [0, 0, 82], hl: ['w', -0.98, 1.72, 0.02], hr: ['w', -0.98, 0.94, 0.02], el: [0, 0, -1], er: [0, 0, -1], al: [0, 1, 0], ar: [0, 1, 0], fl: [0.2, 1.36, 0.12, 40, 0, 90], fr: [0.2, 1.22, 0.12, 40, 0, 90], k: [-0.2, 0, 1] })),
    'Tuck your knees and lift your hips level', 'Push hard with the lower arm', 'Straighten one leg when it feels solid');
  x('dragon-flag', 'Dragon flag', 'core', 'abs', 'back glutes', 'str core', { seat: 'bench', bench: [0, 0.18, 0], skill: 1, lv: 3, top: 6, cam: 84 }, (() => { const b = pose(SUP, 1, { h: ['w', 0.13, 0.52, -0.62], e: [0.6, 0.4, 1], k: [0, 1, 0] }); return [pose(b, 2.4, line(-98, 0.52, -0.22) as never, 'Lower'), pose(b, 1.3, line(-148, 0.54, -0.22) as never, 'Lift')]; })(),
    'Hold the bench behind your head', 'Keep one straight line from shoulders to toes', 'Lower slowly and stop before your back arches');

  /* ---------- Handstands ---------- */
  x('wall-handstand', 'Wall handstand', 'press', 'shoulders', 'abs triceps', 'str core', { rig: 'wall', at: [0, 0, 0.17], skill: 1, hold: 1, lv: 2, top: 25, cam: 122 }, hold(pose(HAND, 1, { f: [0.06, 1.95, 0.09, 215, 0] })),
    'Hands a palm’s width from the wall', 'Push the floor away, ears by your arms', 'Come down one foot at a time');
  x('handstand', 'Free handstand', 'press', 'shoulders', 'abs triceps back', 'str core', { skill: 1, hold: 1, lv: 3, top: 20, cam: 48 }, hold(HAND),
    'Squeeze into one straight line', 'Balance with your fingertips', 'Learn to turn out sideways first');
  x('handstand-pushup', 'Wall handstand push-up', 'press', 'shoulders triceps', 'chest abs', 'str', { rig: 'wall', at: [0, 0, 0.17], skill: 1, lv: 3, top: 6, cam: 122 }, [pose(HAND, 1.1, { f: [0.06, 1.95, 0.09, 215, 0] }, 'Press'), pose(HAND, 1.7, { p: [0, 0.87, 0.02], n: [-24, 0, 0], h: ['w', 0.24, 0.045, -0.02], e: [0.7, 0.2, 1], f: [0.06, 1.7, 0.09, 215, 0] }, 'Lower')],
    'Lower your head softly to a mat', 'Elbows point back, not out', 'Press until your arms are straight');
  x('high-pike', 'Feet-up pike push-up', 'press', 'shoulders triceps', 'chest abs', 'str', { seat: 'bench chair', bench: [0, -0.72, 90], skill: 1, lv: 2, top: 8, cam: 68 }, [pose(PLANK, 1, { p: [0, 1.04, -0.12], r: [158, 0, 0], h: ['w', 0.21, 0.045, 0.14], f: [0.09, 0.54, -0.72, 60, 0] }, 'Press'), pose(PLANK, 1.6, { p: [0, 0.82, -0.12], r: [160, 0, 0], n: [-20, 0, 0], h: ['w', 0.23, 0.045, 0.12], f: [0.09, 0.54, -0.74, 70, 0], e: [0.8, 0, -0.8] }, 'Lower')],
    'Feet on the bench, hips stacked over your hands', 'Lower the top of your head toward the floor', 'A step toward handstand push-ups');

  /* ---------- Balance on the hands ---------- */
  x('frog-stand', 'Frog stand', 'core', 'shoulders abs', 'triceps', 'str core', { skill: 1, hold: 1, lv: 2, top: 20, cam: 58 }, hold(pose(PLA, 1, { p: [0, 0.64, -0.13], r: [112, 0, 0], h: ['w', 0.17, 0.045, 0.16], e: [0.7, 0, -1], f: [0.07, 0.4, -0.36, 130, 0], k: [0.9, 0, 0.9] })),
    'Rest your knees on your upper arms', 'Lean forward until your feet float', 'Look at the floor ahead of you');
  x('planche-tuck', 'Tuck planche', 'push', 'shoulders chest', 'abs triceps', 'str core', { skill: 1, hold: 1, lv: 3, top: 12, cam: 66 }, hold(pose(PLA, 1, { p: [0, 0.62, -0.25], r: [94, 0, 0], s: [14, 0, 0], f: [0.07, 0.34, -0.34, 130, 0], k: [0, -0.4, 1] })),
    'Lock your elbows and lean forward', 'Tuck your knees and lift your feet', 'Round your upper back and push the floor away');
  x('planche-straddle', 'Straddle planche', 'push', 'shoulders chest', 'abs glutes triceps', 'str core', { skill: 1, hold: 1, lv: 3, top: 8, cam: 40 }, hold(pose(PLA, 1, { f: [0.55, 0.64, -0.9, 160, 30] })),
    'Open your legs wide to make it lighter', 'Keep your hips level with your shoulders', 'Straight arms the whole time');
  x('planche', 'Full planche', 'push', 'shoulders chest', 'abs glutes triceps', 'str core', { skill: 1, hold: 1, lv: 3, top: 6, cam: 66 }, hold(PLA),
    'Your whole body level on straight arms', 'Lean your shoulders well past your hands', 'Point your toes and squeeze your glutes');
  x('elbow-lever', 'Elbow lever', 'core', 'abs shoulders', 'lowerback glutes triceps', 'str core', { skill: 1, hold: 1, lv: 2, top: 15, cam: 66 }, hold(pose(PLA, 1, { p: [0, 0.34, -0.1], r: [86, 0, 0], h: ['w', 0.15, 0.045, 0.06], e: [0.1, -1, -1], f: [0.05, 0.4, -0.94, 160, 0] })),
    'Dig your elbows in beside your belly button', 'Tip forward until your feet float', 'Stretch out long and level');
  x('v-sit', 'V-sit', 'core', 'abs quads', 'triceps shoulders', 'str core', { skill: 1, hold: 1, lv: 3, top: 10, cam: 66 }, hold(pose(null, 1, { p: [0, 0.18, 0], r: [-26, 0, 0], s: [20, 0, 0], h: ['w', 0.21, 0.045, 0.02], e: [0.3, 0, -1], f: [0.05, 0.86, 0.51, -80, 0], k: [0, 1, -0.4], flat: 1 })),
    'Hands beside your hips, push down hard', 'Lift your legs as high as you can', 'Keep your knees straight');
  x('floor-l', 'Floor L-sit', 'core', 'abs quads', 'triceps shoulders', 'str core', { skill: 1, hold: 1, lv: 2, top: 15, cam: 66 }, hold(pose(null, 1, { p: [0, 0.17, 0], r: [-6, 0, 0], s: [10, 0, 0], h: ['w', 0.21, 0.045, 0.04], e: [0.3, 0, -1], f: [0.05, 0.22, 0.84, -80, 0], k: [0, 1, 0], flat: 1 })),
    'Hands beside your hips, arms straight', 'Lift your seat, then your heels', 'Tuck one knee if it is too hard');

  /* ---------- Harder push-ups ---------- */
  x('one-arm-pushup', 'One-arm push-up', 'push', 'chest triceps', 'shoulders abs obliques', 'str', { skill: 1, each: 1, lv: 3, top: 6, cam: 40 }, (() => { const o = { hr: ['c', 0.12, -0.36, -0.12] as Hand, er: [-1, 0, -0.8] as V3, f: [0.32, 0.13, -0.7, 60, 0] as [number, number, number, number, number], flat: 0 }; return [pose(PLANK, 1, { ...o, p: [0.03, 0.41, 0.03], hl: ['w', 0.13, 0.045, 0.5] }, 'Press'), pose(PUSHLOW, 1.7, { ...o, p: [0.03, 0.21, 0.05], r: [86, 0, 0], hl: ['w', 0.17, 0.045, 0.46], el: [0.7, -0.6, -0.8] }, 'Lower')]; })(),
    'Feet wide, hand under your chest', 'Keep your hips and shoulders level', 'Start with your hand on a bench');
  x('clap-pushup', 'Clap push-up', 'push', 'chest triceps', 'shoulders abs', 'str pow', { skill: 1, im: 1, lv: 3, top: 8, cam: 52 }, [pose(PLANK, 0.5, {}, 'Set'), pose(PUSHLOW, 0.8, {}, 'Load'), pose(PLANK, 0.3, { p: [0, 0.52, 0.03], r: [62, 0, 0], h: ['c', -0.15, -0.02, 0.36], e: [0.8, -0.6, -0.2], flat: 0, ease: 'out' }, 'Clap'), pose(PLANK, 0.28, { p: [0, 0.4, 0.03], r: [72, 0, 0], ease: 'in' }, 'Land')],
    'Push off hard enough to leave the floor', 'Clap once, then get your hands down', 'Land with soft elbows');
  x('decline-lean', 'Planche push-up lean', 'push', 'shoulders chest', 'triceps abs', 'str', { seat: 'bench chair', bench: [0, -0.86, 90], skill: 1, lv: 3, top: 8, cam: 66 }, [pose(PLANK, 1, { p: [0, 0.58, -0.03], r: [88, 0, 0], h: ['w', 0.2, 0.045, 0.24], f: [0.08, 0.54, -0.86, 75, 0] }, 'Press'), pose(PLANK, 1.6, { p: [0, 0.38, 0.0], r: [98, 0, 0], h: ['w', 0.2, 0.045, 0.24], e: [0.3, -0.8, -1], f: [0.08, 0.53, -0.82, 75, 0] }, 'Lower')],
    'Feet on the bench, hands by your waist', 'Lean your shoulders past your hands', 'Builds the strength for a planche');

  /* ---------- Harder leg moves ---------- */
  x('shrimp-squat', 'Shrimp squat', 'squat', 'quads glutes', 'hamstrings abs', 'str', { skill: 1, each: 1, lv: 3, top: 8, cam: 62 }, (() => { const o = { hl: ['c', -0.06, -0.06, 0.46] as Hand, kr: [0, -1, 0.4] as V3 }; return [pose(STAND, 1.2, { ...o, p: [0.03, 0.9, 0], r: [8, 0, 0], fl: [0.05, 0.07, 0, 0, 4], fr: [-0.1, 0.62, -0.32, 110, 0], hr: ['w', -0.14, 0.7, -0.3] }, 'Stand up'), pose(STAND, 1.9, { ...o, p: [0.03, 0.44, -0.13], r: [40, 0, 0], n: [-18, 0, 0], fl: [0.05, 0.07, 0, 0, 4], fr: [-0.1, 0.4, -0.5, 125, 0], hr: ['w', -0.14, 0.46, -0.46] }, 'Lower')]; })(),
    'Hold one foot behind you', 'Lower until your back knee nears the floor', 'Lean forward to balance');
  x('nordic-curl', 'Nordic curl', 'hinge', 'hamstrings', 'glutes calves', 'str', { skill: 1, lv: 3, top: 5, cam: 72 }, (() => { const f = (d: number): Partial<Frame> => { const a = (d * Math.PI) / 180; return { p: [0, 0.05 + 0.43 * Math.cos(a), -0.12 + 0.43 * Math.sin(a)], r: [d, 0, 0] }; }, b = pose(KNEEL, 1, { f: [0.1, 0.06, -0.53, 165, 0], k: [0, -0.4, 1], h: ['c', -0.02, -0.12, 0.3], e: [0.4, -1, 0], a: [0, 1, 0] }); return [pose(b, 1.5, f(4) as never, 'Pull up'), pose(b, 2.6, f(56) as never, 'Lower')]; })(),
    'Hook your heels under something that cannot move', 'Fall forward as slowly as you can', 'Push off the floor to help yourself up');
  x('sissy-squat', 'Sissy squat', 'squat', 'quads', 'abs calves', 'str', { skill: 1, lv: 3, top: 10, cam: 68 }, [pose(SQTOP, 1.1, { f: [0.12, 0.13, -0.05, 36, 4], p: [0, 0.96, -0.02], h: CLASP, e: [0.5, -1, 0] }, 'Stand up'), pose(SQTOP, 1.9, { f: [0.12, 0.15, -0.05, 52, 4], p: [0, 0.55, 0.06], r: [-42, 0, 0], n: [14, 0, 0], h: CLASP, e: [0.5, -1, 0] }, 'Lean back')],
    'Rise onto your toes and lean back', 'Knees travel forward, hips stay straight', 'Hold a post, and skip it with sore knees');
  x('hollow-rock', 'Hollow rock', 'core', 'abs', 'quads', 'str core', { skill: 1, lv: 2, top: 15, cam: 74 }, (() => { const b = pose(SUP, 1, { s: [34, 0, 0], h: ['c', -0.02, 0.52, 0.1], e: [1, 0, 0], k: [0, 1, 0] }); return [pose(b, 0.7, { r: [-82, 0, 0], p: [0, 0.13, 0], f: [0.05, 0.18, 0.84, -45, 0] }, 'Rock'), pose(b, 0.7, { r: [-98, 0, 0], p: [0, 0.15, 0], f: [0.05, 0.44, 0.78, -45, 0] }, 'Rock')]; })(),
    'Make a banana shape and hold it', 'Rock from your shoulders to your hips', 'Do not bend at your waist to swing');
}
