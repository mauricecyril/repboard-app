// Commercial gym: cables with adjustable pulleys, machines with one job each, and a bar on rails.
import type { Frame, Hand } from '../coach/pose.ts';
import type { V3 } from '../coach/skeleton.ts';
import { BENCHSUP, HINGE, KNEEL, LUNGE, pose, SPLIT, SQTOP, SQUAT, STAND } from './moves.ts';
import { HIPS } from './adaptive.ts';
import type { Add, Station } from './exercises.ts';

type Opt = Parameters<Add>[6];
const DOWN: V3 = [-1, 0, 0], UPW: V3 = [1, 0, 0], THUMB: V3 = [0, 1, 0], HR: Hand = ['c', -0.02, -0.4, 0.06];
/** Cables: `at` is the left pulley. With x at 0 both hands share one, on a rope or a bar. */
const cab = (at: V3, load: number, o: Opt = {}): Opt => ({ rig: 'cable', station: 'cable', at, load, ...o });
const one = (at: V3, load: number, o: Opt = {}): Opt => cab(at, load, { on: 'L', each: 1, ...o });
const mach = (station: Station, load: number, o: Opt = {}): Opt => ({ rig: 'mach', station, load, ...o });
/** Facing the tower, and facing away from it with one foot forward. */
const FACE = pose(STAND, 1, { p: [0, 0.89, -0.02], f: [0.13, 0.07, 0, 0, 8], r: [4, 0, 0] });
const AWAY = pose(STAND, 1, { p: [0, 0.86, 0.04], r: [6, 0, 0], fl: [0.12, 0.07, 0.24, 0, 4], fr: [-0.12, 0.12, -0.22, 40, -4] });
/** Sitting against a back pad. */
const SEAT = pose(null, 1, { p: [0, 0.555, 0], r: [-4, 0, 0], f: [0.15, 0.07, 0.5, 0, 6], h: ['c', 0.06, -0.12, 0.16], e: [1, -0.3, -0.4], a: DOWN });
const SIDE = (z: number): Hand => ['w', 0.23, 0.5, z];

export function machines(x: Add) {
  /* ---------- Cables, facing away ---------- */
  x('cable-press', 'Cable chest press', 'push', 'chest triceps', 'shoulders abs', 'str hiit', cab([0.5, 1.22, -0.75], 40, { cam: 48 }), [pose(AWAY, 1.5, { h: ['c', 0.14, -0.1, 0.13], e: [1, -0.3, -0.6], a: DOWN }, 'Return'), pose(AWAY, 1, { h: ['c', -0.04, -0.04, 0.52], e: [0.9, -0.5, -0.2], a: DOWN }, 'Press')],
    'Set both pulleys at chest height', 'Step forward and press straight ahead', 'Do not let your elbows drift behind you');
  x('cable-incline-press', 'Low cable press', 'push', 'chest shoulders', 'triceps', 'str hiit', cab([0.5, 0.3, -0.75], 30, { cam: 50 }), [pose(AWAY, 1.5, { h: ['c', 0.13, -0.2, 0.12], e: [0.8, -0.8, -0.5], a: DOWN }, 'Return'), pose(AWAY, 1, { h: ['c', -0.05, 0.16, 0.49], e: [0.9, -0.6, 0], a: DOWN }, 'Press')],
    'Set the pulleys low', 'Press up and forward to eye height', 'Keep your ribs down');
  x('cable-fly', 'Cable chest fly', 'push', 'chest', 'shoulders', 'str hiit', cab([0.75, 1.25, -0.45], 25, { cam: 28 }), [pose(AWAY, 1.6, { h: ['c', 0.44, -0.02, 0.14], e: [0.2, -0.4, -1], a: THUMB }, 'Open'), pose(AWAY, 1.1, { h: ['c', -0.13, -0.04, 0.48], e: [1, -0.3, 0], a: THUMB }, 'Hug')],
    'Pulleys at chest height, one foot forward', 'Bring your hands together in a wide arc', 'Open only until your chest stretches');
  x('cable-fly-down', 'High to low cable fly', 'push', 'chest', 'shoulders abs', 'str hiit', cab([0.8, 2.0, -0.35], 25, { cam: 26 }), [pose(AWAY, 1.6, { h: ['c', 0.42, 0.2, 0.12], e: [0.3, -0.5, -1], a: THUMB }, 'Open'), pose(AWAY, 1.1, { r: [12, 0, 0], h: ['c', -0.12, -0.38, 0.34], e: [1, 0, 0], a: THUMB }, 'Hug')],
    'Set the pulleys above your head', 'Sweep down to your front pockets', 'Lean forward a little');
  x('cable-fly-up', 'Low to high cable fly', 'push', 'chest shoulders', '', 'str hiit', cab([0.75, 0.2, -0.4], 20, { cam: 28 }), [pose(AWAY, 1.6, { h: ['c', 0.24, -0.46, 0.04], e: [0.3, 0, -1], a: UPW }, 'Lower'), pose(AWAY, 1.1, { h: ['c', -0.13, 0.08, 0.47], e: [0.8, -0.8, 0], a: UPW }, 'Scoop')],
    'Set the pulleys at the bottom', 'Scoop up until your hands meet', 'Keep a soft bend in your elbows');
  x('cable-one-press', 'One-arm cable press', 'push', 'chest triceps', 'obliques shoulders', 'str hiit', one([0.35, 1.22, -0.8], 35, { cam: 46 }), [pose(AWAY, 1.4, { s: [0, 14, 0], hl: ['c', 0.14, -0.1, 0.12], el: [1, -0.3, -0.6], hr: ['c', 0.02, -0.14, 0.24], al: DOWN }, 'Return'), pose(AWAY, 0.9, { s: [0, -14, 0], hl: ['c', -0.06, -0.02, 0.52], el: [0.9, -0.5, 0], hr: ['c', -0.02, -0.18, 0.12], al: DOWN, ease: 'out' }, 'Press')],
    'Stand with the opposite foot forward', 'Press and turn your chest a little', 'Do not let the cable twist you back');
  x('cable-overhead-ext', 'Overhead cable extension', 'arms', 'triceps', 'shoulders', 'str hiit', cab([0, 1.75, -0.8], 35, { cam: 62 }), [pose(AWAY, 1.5, { r: [22, 0, 0], h: ['c', -0.08, 0.2, -0.1], e: [0.25, 1, 0.8], a: [0, 0.3, -1] }, 'Return'), pose(AWAY, 1, { r: [22, 0, 0], h: ['c', -0.06, 0.4, 0.34], e: [0.3, 0.6, 0.6], a: [0, 0.3, -1] }, 'Extend')],
    'Hold the rope behind your head', 'Straighten your arms without moving your elbows', 'Lean forward and brace your stomach');

  /* ---------- Cables, facing the tower ---------- */
  x('cable-row', 'Standing cable row', 'pull', 'back', 'biceps shoulders', 'str hiit', cab([0.3, 1.2, 0.95], 45, { cam: 62 }), [pose(FACE, 1.4, { h: ['c', 0.0, -0.1, 0.52], a: THUMB }, 'Reach'), pose(FACE, 1, { r: [0, 0, 0], h: ['c', 0.1, -0.22, 0.12], e: [0.25, -0.5, -1], a: THUMB }, 'Pull')],
    'Pulleys at chest height, knees soft', 'Pull your elbows straight back', 'Squeeze, then reach slowly');
  x('cable-one-row', 'One-arm cable row', 'pull', 'back', 'biceps obliques', 'str hiit', one([0.18, 0.9, 0.95], 40, { cam: 58 }), [pose(AWAY, 1.4, { p: [0, 0.82, -0.04], r: [14, 0, 0], fr: [-0.12, 0.07, 0.24, 0, -4], fl: [0.12, 0.12, -0.26, 40, 4], s: [0, -14, 0], hl: ['c', -0.02, -0.16, 0.5], hr: HR, al: THUMB }, 'Reach'), pose(AWAY, 1, { p: [0, 0.82, -0.04], r: [8, 0, 0], fr: [-0.12, 0.07, 0.24, 0, -4], fl: [0.12, 0.12, -0.26, 40, 4], s: [0, 14, 0], hl: ['c', 0.08, -0.28, 0.08], el: [0.2, -0.4, -1], hr: HR, al: THUMB }, 'Row')],
    'Take a split stance, opposite foot forward', 'Pull your elbow to your back pocket', 'Let your shoulder blade slide forward');
  x('cable-face-pull', 'Cable face pull', 'pull', 'shoulders back', 'biceps', 'str hiit warm', cab([0, 1.65, 0.95], 30, { cam: 46 }), [pose(FACE, 1.4, { h: ['c', -0.09, 0.1, 0.49], a: DOWN }, 'Reach'), pose(FACE, 1.1, { r: [-2, 0, 0], h: ['c', 0.1, 0.16, 0.13], e: [1, 0.1, -0.3], a: [-0.4, 0, -1] }, 'Pull')],
    'Use the rope at face height', 'Pull toward your forehead, elbows high', 'Finish with your thumbs pointing back');
  x('cable-rear-fly', 'Cable rear fly', 'pull', 'shoulders back', '', 'str hiit', cab([0.3, 1.45, 0.95], 12, { cam: 128 }), [pose(FACE, 1.4, { h: ['c', -0.08, 0.0, 0.5], a: THUMB }, 'Reach'), pose(FACE, 1.1, { h: ['c', 0.42, 0.0, 0.18], e: [0.3, -0.3, -1], a: THUMB }, 'Open')],
    'Start with your hands together in front', 'Open your arms wide with soft elbows', 'Keep your shoulders away from your ears');
  x('cable-one-pulldown', 'Kneeling one-arm pulldown', 'pull', 'back', 'biceps obliques', 'str hiit', one([0.2, 2.1, 0.6], 35, { cam: 58 }), [pose(KNEEL, 1.5, { p: [0, 0.5, 0], r: [8, 0, 0], hl: ['c', 0.02, 0.44, 0.24], hr: HR, el: [0.8, -0.6, 0], al: DOWN }, 'Reach'), pose(KNEEL, 1.1, { p: [0, 0.5, 0], r: [2, 0, 0], hl: ['c', 0.08, -0.06, 0.14], el: [0.6, -1, -0.2], hr: HR, al: [0, 0.2, -1] }, 'Pull')],
    'Kneel under the pulley', 'Drive your elbow down to your hip', 'Let your arm go all the way up');
  x('cable-rope-pushdown', 'Rope pushdown', 'arms', 'triceps', '', 'str hiit', cab([0, 2.05, 0.6], 40, { cam: 58 }), [pose(FACE, 1.3, { h: ['c', -0.08, -0.16, 0.27], e: [0.15, -1, -0.2], a: THUMB }, 'Return'), pose(FACE, 0.9, { h: ['c', 0.02, -0.49, 0.13], e: [0.15, -0.6, -1], a: THUMB }, 'Press')],
    'Pin your elbows to your sides', 'Push down and pull the rope apart', 'Return only to chest height');
  x('cable-rope-curl', 'Rope hammer curl', 'arms', 'biceps', '', 'str hiit', cab([0, 0.16, 0.6], 35, { cam: 58 }), [pose(FACE, 1.4, { h: ['c', -0.06, -0.5, 0.14], a: [0, 0.3, 1] }, 'Lower'), pose(FACE, 1, { h: ['c', -0.05, -0.08, 0.24], e: [0.1, -1, -0.1], a: THUMB }, 'Curl')],
    'Hold the rope with your thumbs up', 'Curl without swinging your body', 'Lower until your arms are straight');
  x('cable-high-curl', 'High cable curl', 'arms', 'biceps', 'shoulders', 'str', cab([0.95, 1.62, 0.12], 20, { cam: 12 }), [pose(STAND, 1.5, { h: ['c', 0.5, 0.05, 0.08], e: [0.2, -1, 0], a: [0, 0, 1] }, 'Open'), pose(STAND, 1.1, { h: ['c', 0.12, 0.12, 0.08], e: [1, 0, 0], a: [0, 0, 1] }, 'Curl')],
    'Stand between two high pulleys', 'Curl your hands toward your ears', 'Keep your elbows at shoulder height');
  x('cable-squat-row', 'Cable squat to row', 'full', 'quads back', 'glutes biceps', 'str hiit', cab([0.3, 0.9, 1.05], 40, { lv: 2, cam: 62 }), [pose(SQUAT, 1.3, { p: [0, 0.5, -0.3], r: [28, 0, 0], h: ['s', 0, 0.02, 0.52], a: THUMB }, 'Lower'), pose(SQTOP, 0.8, { h: ['c', 0.0, -0.14, 0.5], a: THUMB }, 'Drive'), pose(SQTOP, 0.8, { r: [-2, 0, 0], h: ['c', 0.1, -0.24, 0.1], e: [0.25, -0.5, -1], a: THUMB }, 'Pull'), pose(SQTOP, 0.8, { h: ['c', 0.0, -0.14, 0.5], a: THUMB }, 'Reach')],
    'Sit back with your arms long', 'Stand up, then row', 'Reach before you squat again');
  x('cable-goblet-squat', 'Cable squat', 'squat', 'quads glutes', 'abs', 'str hiit', cab([0, 0.16, 0.62], 60, { cam: 46 }), [pose(SQTOP, 1.1, { h: ['c', -0.12, -0.16, 0.18], e: [0.4, -1, 0.1], a: THUMB }, 'Drive up'), pose(SQUAT, 1.7, { p: [0, 0.48, -0.22], r: [30, 0, 0], h: ['c', -0.12, -0.14, 0.2], e: [0.4, -1, 0.1], a: THUMB }, 'Lower')],
    'Hold the low handle at your chest', 'Sit down between your heels', 'Let the cable keep you balanced');
  x('cable-front-raise', 'Cable front raise', 'press', 'shoulders', '', 'str', cab([0, 0.16, -0.5], 20, { cam: 60 }), [pose(STAND, 1.4, { fl: [0.2, 0.07, 0, 0, 10], fr: [-0.2, 0.07, 0, 0, -10], h: ['c', -0.12, -0.5, 0.12], a: DOWN }, 'Lower'), pose(STAND, 1.1, { fl: [0.2, 0.07, 0, 0, 10], fr: [-0.2, 0.07, 0, 0, -10], h: ['c', -0.12, 0.02, 0.5], a: DOWN }, 'Raise')],
    'Face away with the cable between your legs', 'Raise to eye height with straight arms', 'Lower slowly');

  /* ---------- Cables from the side ---------- */
  x('cable-lateral', 'Cable side raise', 'press', 'shoulders', '', 'str hiit', one([-0.75, 0.16, 0.04], 10, { cam: 14 }), [pose(STAND, 1.4, { hl: ['c', -0.1, -0.5, 0.14], el: [0.4, 0, -1], hr: HR, al: [-0.3, 0, 1] }, 'Lower'), pose(STAND, 1.1, { hl: ['c', 0.5, -0.02, 0.1], el: [0, 0.2, -1], hr: HR, al: [0, 0, 1] }, 'Raise')],
    'Stand side-on, cable across your body', 'Lead with your elbow to shoulder height', 'Lower for two seconds');
  x('cable-turn', 'Cable rotation', 'core', 'obliques abs', 'shoulders', 'core str hiit', cab([0.98, 1.2, 0.05], 30, { on: 'hands', each: 1, cam: 22 }), [pose(STAND, 1.4, { p: [0, 0.88, 0], f: [0.2, 0.07, 0, 0, 10], r: [0, 16, 0], s: [0, 30, 0], h: ['c', -0.17, -0.1, 0.46], a: THUMB }, 'Return'), pose(STAND, 0.9, { p: [0, 0.88, 0], f: [0.2, 0.07, 0, 0, 10], r: [0, -14, 0], s: [0, -30, 0], h: ['c', -0.17, -0.1, 0.46], a: THUMB, ease: 'out' }, 'Turn')],
    'Hold the handle at your chest with straight arms', 'Turn your ribs away from the tower', 'Your hips follow, your arms only hold on');
  x('cable-hold', 'Cable anti-turn press', 'core', 'abs obliques', 'shoulders', 'core str', cab([0.98, 1.2, 0.05], 25, { on: 'hands', each: 1, cam: 30 }), [pose(STAND, 1.6, { p: [0, 0.87, 0], f: [0.18, 0.07, 0, 0, 10], h: ['c', -0.16, -0.14, 0.18], e: [0.6, -0.8, 0], a: THUMB }, 'Return'), pose(STAND, 1.6, { p: [0, 0.87, 0], f: [0.18, 0.07, 0, 0, 10], h: ['c', -0.17, -0.08, 0.5], a: THUMB }, 'Press')],
    'Stand side-on with the handle at your chest', 'Press out and do not let it turn you', 'Breathe out as you press');
  x('cable-chop', 'High to low cable chop', 'core', 'obliques', 'abs shoulders', 'core str hiit', cab([0.95, 2.0, 0.05], 30, { on: 'hands', each: 1, cam: 26 }), [pose(STAND, 1.4, { p: [0, 0.89, 0], f: [0.2, 0.07, 0, 0, 10], r: [0, 18, 0], s: [0, 26, 0], h: ['c', -0.16, 0.2, 0.43], a: THUMB }, 'Reach'), pose(STAND, 0.9, { p: [0, 0.82, -0.04], f: [0.2, 0.07, 0, 0, 10], r: [14, -16, 0], s: [8, -28, 0], h: ['c', -0.16, -0.36, 0.32], a: THUMB, ease: 'out' }, 'Chop')],
    'Reach up toward the pulley', 'Pull down across to your far hip', 'Bend your knees as you turn');
  x('cable-lift', 'Low to high cable lift', 'core', 'obliques', 'glutes shoulders', 'core str hiit', cab([0.95, 0.16, 0.05], 25, { on: 'hands', each: 1, cam: 26 }), [pose(STAND, 1.4, { p: [0, 0.76, -0.08], f: [0.2, 0.07, 0, 0, 12], r: [22, 18, 0], s: [10, 26, 0], h: ['c', -0.16, -0.36, 0.34], a: THUMB }, 'Lower'), pose(STAND, 0.9, { p: [0, 0.9, 0], f: [0.2, 0.07, 0, 0, 12], r: [-2, -16, 0], s: [0, -26, 0], h: ['c', -0.16, 0.14, 0.44], a: THUMB, ease: 'out' }, 'Lift')],
    'Start low, beside your knee', 'Drive up across your body', 'Let your back heel lift');
  x('cable-rotate-out', 'Cable outward rotation', 'press', 'shoulders', '', 'str warm hiit', one([-0.95, 1.05, 0.1], 7.5, { cam: 12 }), [pose(STAND, 1.4, { hl: ['c', -0.14, -0.27, 0.22], el: [0.1, -1, -0.3], hr: HR, al: THUMB }, 'Return'), pose(STAND, 1.1, { hl: ['c', 0.22, -0.27, 0.2], el: [0.1, -1, -0.3], hr: HR, al: THUMB }, 'Turn out')],
    'Elbow at your side, bent to 90 degrees', 'Turn your hand outward', 'Use a very light weight');
  x('cable-rotate-in', 'Cable inward rotation', 'press', 'shoulders', 'chest', 'str warm hiit', one([0.98, 1.05, 0.1], 10, { cam: 12 }), [pose(STAND, 1.4, { hl: ['c', 0.22, -0.27, 0.2], el: [0.1, -1, -0.3], hr: HR, al: THUMB }, 'Return'), pose(STAND, 1.1, { hl: ['c', -0.14, -0.27, 0.22], el: [0.1, -1, -0.3], hr: HR, al: THUMB }, 'Turn in')],
    'Elbow at your side, bent to 90 degrees', 'Bring your hand across your stomach', 'Keep your shoulder down');
  x('cable-side-bend', 'Cable side bend', 'core', 'obliques', 'lowerback', 'core str', one([0.7, 0.16, 0], 40, { cam: 8 }), [pose(STAND, 1.4, { hl: ['s', 0.1, -0.52, 0.02], hr: HR, s: [0, 0, -24] }, 'Lower'), pose(STAND, 1.1, { hl: ['s', 0.09, -0.52, 0.02], hr: HR, s: [0, 0, 10] }, 'Pull up')],
    'Stand side-on to the low pulley', 'Slide your hand down your leg', 'Pull yourself tall with your waist');

  /* ---------- Cables on the ankle ---------- */
  const leg = (at: V3, load: number, o: Opt = {}): Opt => one(at, load, { back: 1, ...o });
  x('cable-leg-out', 'Cable leg raise to the side', 'hinge', 'glutes', '', 'str hiit', leg([-0.75, 0.14, 0], 12, { cam: 10 }), [pose(STAND, 1.3, { p: [-0.05, 0.905, 0], h: HIPS, e: [1, -0.2, -0.6], fr: [-0.08, 0.07, 0, 0, -4], fl: [0.05, 0.12, 0.08, 0, 0] }, 'Return'), pose(STAND, 1, { p: [-0.07, 0.905, 0], r: [0, 0, 6], h: HIPS, e: [1, -0.2, -0.6], fr: [-0.08, 0.07, 0, 0, -4], fl: [0.5, 0.28, 0.02, 0, 0] }, 'Lift')],
    'Clip the strap around your outer ankle', 'Lift your leg out with your toes forward', 'Stay tall, do not lean away');
  x('cable-leg-in', 'Cable leg pull across', 'hinge', 'glutes', 'quads', 'str hiit', leg([0.95, 0.14, 0], 15, { cam: 10 }), [pose(STAND, 1.3, { p: [-0.05, 0.905, 0], h: HIPS, e: [1, -0.2, -0.6], fr: [-0.08, 0.07, -0.02, 0, -4], fl: [0.42, 0.22, 0.06, 0, 0] }, 'Open'), pose(STAND, 1, { p: [-0.05, 0.905, 0], h: HIPS, e: [1, -0.2, -0.6], fr: [-0.08, 0.07, -0.02, 0, -4], fl: [-0.1, 0.13, 0.17, 0, 0] }, 'Pull across')],
    'Clip the strap around your inner ankle', 'Sweep your leg across the other one', 'Move from your inner thigh');
  x('cable-knee-drive', 'Cable knee drive', 'core', 'abs quads', 'glutes', 'core str hiit', leg([0.1, 0.14, -0.8], 15, { cam: 64 }), [pose(STAND, 1.1, { p: [-0.03, 0.88, 0.02], r: [8, 0, 0], h: HIPS, e: [1, -0.2, -0.6], fr: [-0.08, 0.07, 0.02, 0, -4], fl: [0.1, 0.18, -0.34, 40, 0] }, 'Return'), pose(STAND, 0.8, { p: [-0.03, 0.905, 0], h: HIPS, e: [1, -0.2, -0.6], fr: [-0.08, 0.07, 0.02, 0, -4], fl: [0.1, 0.56, 0.24, 0, 0], ease: 'out' }, 'Drive')],
    'Face away with the strap on your ankle', 'Drive your knee up to hip height', 'Stand tall on the other leg');

  /* ---------- Leg press ---------- */
  const sled = (d: number, w: number, turn: number, up = 0): Partial<Frame> => ({ fl: [w, 0.4 + d * 0.707 + up, -0.26 + d * 0.707 - up, -135, turn], fr: [-w, 0.4 + d * 0.707 + up, -0.26 + d * 0.707 - up, -135, -turn] });
  const LAID = pose(null, 1, { p: [0, 0.4, -0.26], r: [-46, 0, 0], n: [16, 0, 0], h: ['w', 0.29, 0.44, -0.12], e: [0.6, -0.2, -1], a: [0, 0.4, 1], k: [0.25, 0.7, -0.7] });
  const press = (id: string, name: string, m: string, also: string, load: number, w: number, turn: number, up: number, ...c: [string, string, string]) => x(id, name, 'squat', m, also, 'str hiit', mach('sled', load, { cam: 74 }), [pose(LAID, 1.1, sled(0.77, w, turn, up), 'Press'), pose(LAID, 1.8, sled(w > 0.2 ? 0.52 : 0.48, w * 1.05, turn, up), 'Lower')], ...c);
  press('leg-press', 'Leg press', 'quads glutes', 'hamstrings', 220, 0.13, 6, 0, 'Feet in the middle, as wide as your hips', 'Lower until your knees bend to 90 degrees', 'Press through your whole foot, knees soft at the top');
  press('leg-press-wide', 'Wide leg press', 'glutes quads', 'hamstrings', 220, 0.24, 26, 0.02, 'Feet wide with your toes turned out', 'Let your knees follow your toes', 'Keep your hips down on the seat');
  press('leg-press-high', 'High-foot leg press', 'glutes hamstrings', 'quads', 200, 0.13, 6, 0.07, 'Place your feet high on the plate', 'Lower slowly to a deep stretch', 'Push through your heels');
  x('leg-press-one', 'One-leg press', 'lunge', 'quads glutes', 'hamstrings', 'str', mach('sled', 100, { each: 1, lv: 2, cam: 74 }), [pose(LAID, 1.1, { ...sled(0.77, 0.1, 4), fr: [-0.16, 0.07, 0.3, 0, -6], kr: [0, 1, 0.3] }, 'Press'), pose(LAID, 1.8, { ...sled(0.46, 0.12, 4), fr: [-0.16, 0.07, 0.3, 0, -6], kr: [0, 1, 0.3] }, 'Lower')],
    'One foot in the middle of the plate', 'Lower until your knee bends to 90 degrees', 'Keep both hips level');
  x('leg-press-calf', 'Leg press calf raise', 'squat', 'calves', '', 'str hiit', mach('sled', 160, { cam: 74 }), [pose(LAID, 1.2, { ...sled(0.75, 0.1, 3), fl: [0.1, 0.4 + 0.75 * 0.707, -0.26 + 0.75 * 0.707, -147, 3], fr: [-0.1, 0.4 + 0.75 * 0.707, -0.26 + 0.75 * 0.707, -147, -3] }, 'Lower'), pose(LAID, 1, { ...sled(0.775, 0.1, 3), fl: [0.1, 0.4 + 0.775 * 0.707, -0.26 + 0.775 * 0.707, -100, 3], fr: [-0.1, 0.4 + 0.775 * 0.707, -0.26 + 0.775 * 0.707, -100, -3] }, 'Push')],
    'Only the balls of your feet on the plate edge', 'Point your toes to push the plate away', 'Keep your knees soft, never locked');

  /* ---------- Machines for one job ---------- */
  x('machine-shoulder-press', 'Machine shoulder press', 'press', 'shoulders', 'triceps', 'str hiit', mach('over', 50, { cam: 40 }), [pose(SEAT, 1.6, { h: ['c', 0.15, 0.08, 0.1], e: [0.8, -1, 0], a: DOWN }, 'Lower'), pose(SEAT, 1.1, { h: ['c', 0.06, 0.5, 0.08], e: [0.9, -0.5, 0.2], a: DOWN }, 'Press')],
    'Set the seat so the handles start at your ears', 'Press up without arching your back', 'Lower until your elbows pass your shoulders');
  x('machine-row', 'Machine row', 'pull', 'back', 'biceps shoulders', 'str hiit', mach('row', 70, { cam: 62 }), [pose(SEAT, 1.5, { r: [6, 0, 0], h: ['c', 0.0, -0.1, 0.52], a: THUMB }, 'Reach'), pose(SEAT, 1.1, { r: [2, 0, 0], h: ['c', 0.1, -0.2, 0.14], e: [0.25, -0.4, -1], a: THUMB }, 'Pull')],
    'Rest your chest on the pad', 'Pull your elbows past your ribs', 'Reach until your shoulder blades slide apart');
  x('machine-row-one', 'One-arm machine row', 'pull', 'back', 'biceps', 'str', mach('row', 35, { each: 1, on: 'L', cam: 58 }), [pose(SEAT, 1.5, { r: [6, 0, 0], hl: ['c', 0.0, -0.1, 0.52], hr: ['c', 0, -0.12, 0.3], al: THUMB, ar: THUMB }, 'Reach'), pose(SEAT, 1.1, { r: [2, 0, 0], s: [0, 10, 0], hl: ['c', 0.1, -0.2, 0.12], el: [0.25, -0.4, -1], hr: ['c', 0.02, -0.12, 0.3], al: THUMB, ar: THUMB }, 'Pull')],
    'Hold on with your free hand', 'Pull one elbow straight back', 'Keep your chest on the pad');
  x('machine-dip', 'Seated dip machine', 'push', 'triceps chest', 'shoulders', 'str hiit', mach('dip', 90, { cam: 48 }), [pose(SEAT, 1.5, { r: [4, 0, 0], h: ['c', 0.1, -0.2, 0.08], e: [0.3, 0.1, -1], a: [0, 0, 1] }, 'Return'), pose(SEAT, 1.1, { r: [4, 0, 0], h: ['c', 0.09, -0.5, 0.12], e: [0.3, 0, -1], a: [0, 0, 1] }, 'Press')],
    'Sit tall with the handles beside your ribs', 'Press down until your arms are straight', 'Let your elbows go back, not out');
  x('machine-crunch', 'Machine crunch', 'core', 'abs', 'obliques', 'core str hiit', mach('abs', 50, { cam: 66 }), [pose(SEAT, 1.5, { r: [-6, 0, 0], h: ['c', -0.02, 0.1, 0.12], e: [0.3, -1, 0.5], a: [0, 0, -1] }, 'Return'), pose(SEAT, 1.1, { r: [6, 0, 0], s: [46, 0, 0], h: ['c', -0.02, 0.1, 0.12], e: [0.3, -1, 0.5], a: [0, 0, -1] }, 'Crunch')],
    'Hold the handles beside your head', 'Curl your ribs toward your hips', 'Pull with your stomach, not your arms');
  x('machine-leg-curl', 'Seated leg curl', 'hinge', 'hamstrings', 'calves', 'str hiit', mach('ham', 60, { cam: 68 }), [pose(SEAT, 1.5, { r: [-8, 0, 0], f: [0.1, 0.5, 0.84, -50, 0], k: [0, 1, 0.2], h: SIDE(0.02), e: [0.3, 0, -1] }, 'Return'), pose(SEAT, 1.1, { r: [-8, 0, 0], f: [0.1, 0.16, 0.28, 10, 0], k: [0, 1, 0.4], h: SIDE(0.02), e: [0.3, 0, -1], arc: true }, 'Curl')],
    'Put the roller just above your heels', 'Pull your heels down and under the seat', 'Return slowly for a full stretch');
  const knees = (w: number, k: number): Partial<Frame> => ({ fl: [w, 0.12, 0.42, 0, 8], fr: [-w, 0.12, 0.42, 0, -8], kl: [k, 1, 0.3], kr: [-k, 1, 0.3] });
  x('machine-hip-out', 'Hip abductor machine', 'hinge', 'glutes', '', 'str hiit', mach('hip', 80, { cam: 18 }), [pose(SEAT, 1.5, { r: [2, 0, 0], ...knees(0.11, 0.05), h: SIDE(0), e: [0.3, 0, -1] }, 'Return'), pose(SEAT, 1, { r: [2, 0, 0], ...knees(0.33, 0.5), h: SIDE(0), e: [0.3, 0, -1] }, 'Push out')],
    'Rest the pads outside your knees', 'Push your knees apart', 'Come back slowly without letting the stack touch');
  x('machine-hip-in', 'Hip adductor machine', 'squat', 'glutes', 'quads', 'str hiit', mach('hip', 80, { back: 1, cam: 18 }), [pose(SEAT, 1.5, { r: [2, 0, 0], ...knees(0.32, 0.5), h: SIDE(0), e: [0.3, 0, -1] }, 'Open'), pose(SEAT, 1, { r: [2, 0, 0], ...knees(0.1, 0.05), h: SIDE(0), e: [0.3, 0, -1] }, 'Squeeze')],
    'Rest the pads inside your knees', 'Squeeze your knees together', 'Open only to a mild stretch');
  x('machine-calf', 'Standing calf machine', 'squat', 'calves', '', 'str hiit', mach('calf', 120, { cam: 64 }), [pose(STAND, 1.3, { p: [0, 1.03, 0.0], f: [0.1, 0.17, 0.0, -14, 4], h: ['c', 0.12, 0.05, 0.2], e: [0.6, -1, 0.2], a: DOWN }, 'Lower'), pose(STAND, 1, { p: [0, 1.12, 0.01], f: [0.1, 0.27, 0.02, 32, 4], h: ['c', 0.12, 0.05, 0.2], e: [0.6, -1, 0.2], a: DOWN }, 'Rise')],
    'Shoulders under the pads, toes on the step', 'Rise as high as you can', 'Sink your heels below the step');
  x('machine-kickback', 'Glute kickback machine', 'hinge', 'glutes', 'hamstrings', 'str hiit', mach('glute', 50, { each: 1, on: 'L', cam: 74 }), [pose(STAND, 1.4, { p: [-0.02, 0.86, -0.06], r: [38, 0, 0], n: [-14, 0, 0], h: ['w', 0.2, 0.98, 0.5], e: [0.5, -1, 0], a: [0, 0.5, 1], fr: [-0.09, 0.07, 0.02, 0, -4], fl: [0.1, 0.46, -0.1, 30, 0], kl: [0.1, -0.4, 1] }, 'Return'), pose(STAND, 1.1, { p: [-0.02, 0.87, -0.06], r: [40, 0, 0], n: [-14, 0, 0], h: ['w', 0.2, 0.98, 0.5], e: [0.5, -1, 0], a: [0, 0.5, 1], fr: [-0.09, 0.07, 0.02, 0, -4], fl: [0.1, 0.46, -0.72, 70, 0], kl: [0.1, -1, 0.4] }, 'Push back')],
    'Rest your chest on the pad and hold the handles', 'Push the plate straight back', 'Stop before your lower back arches');

  /* ---------- Smith machine: the bar only goes up and down ---------- */
  const smith = (load: number, o: Opt = {}): Opt => ({ rig: 'smith', station: 'smith', load, ...o });
  const BACK = { h: ['c', 0.2, 0.08, -0.07] as Hand, e: [0.3, -1, -0.6] as V3, a: DOWN };
  x('smith-squat', 'Smith machine squat', 'squat', 'quads glutes', 'hamstrings', 'str hiit', smith(115, { back: 1, cam: 40 }), [pose(SQTOP, 1.2, { ...BACK, p: [0, 0.89, -0.05], f: [0.17, 0.07, 0.14, 0, 18] }, 'Drive up'), pose(SQUAT, 1.9, { ...BACK, p: [0, 0.46, -0.12], r: [16, 0, 0], n: [-10, 0, 0], f: [0.17, 0.07, 0.2, 0, 18] }, 'Lower')],
    'Feet a little in front of the bar', 'Sit straight down', 'Turn the bar to unhook it, and set the stops');
  x('smith-split', 'Smith split squat', 'lunge', 'quads glutes', 'hamstrings', 'str', smith(65, { back: 1, each: 1, lv: 2, cam: 58 }), [pose(SPLIT, 1.1, { ...BACK, p: [0, 0.78, -0.04] }, 'Drive up'), pose(LUNGE, 1.7, { ...BACK, r: [2, 0, 0], p: [0, 0.47, -0.05] }, 'Lower')],
    'One foot forward, one back', 'Drop your back knee straight down', 'Push through your front heel');
  x('smith-calf', 'Smith calf raise', 'squat', 'calves', '', 'str hiit', smith(115, { back: 1, cam: 52 }), [pose(STAND, 1.2, { ...BACK, p: [0, 0.905, 0] }, 'Lower'), pose(STAND, 1, { ...BACK, p: [0, 0.985, 0.02], f: [0.1, 0.15, 0, 36, 6] }, 'Rise')],
    'Bar on your upper back, knees soft', 'Rise onto the balls of your feet', 'Lower for two seconds');
  const bar = (y: number, z: number, w = 0.3): Partial<Frame> & { h: Hand } => ({ h: ['w', w, y, z] });
  x('smith-rdl', 'Smith Romanian deadlift', 'hinge', 'hamstrings glutes', 'lowerback', 'str', smith(105, { cam: 74 }), [pose(STAND, 1.1, { ...bar(0.9, 0.12, 0.24), p: [0, 0.905, -0.03], a: DOWN }, 'Hips through'), pose(HINGE, 1.8, { p: [0, 0.84, -0.24], r: [68, 0, 0], ...bar(0.5, 0.12, 0.24), a: DOWN }, 'Hinge')],
    'Stand close to the bar', 'Push your hips back with a flat back', 'Stop at mid-shin and drive up');
  x('smith-row', 'Smith bent-over row', 'pull', 'back', 'biceps lowerback', 'str', smith(85, { cam: 64 }), [pose(HINGE, 1.4, { p: [0, 0.82, -0.26], r: [58, 0, 0], ...bar(0.6, 0.14, 0.26), a: DOWN }, 'Lower'), pose(HINGE, 1, { p: [0, 0.82, -0.26], r: [58, 0, 0], ...bar(0.92, 0.14, 0.26), e: [0.5, 0.6, -0.6], a: DOWN }, 'Row')],
    'Hinge until your chest faces the floor', 'Pull the bar to your lower ribs', 'Keep your back flat');
  x('smith-shrug', 'Smith shrug', 'pull', 'back', 'shoulders', 'str', smith(135, { cam: 40 }), [pose(STAND, 1.2, { ...bar(0.885, 0.12, 0.25), a: DOWN }, 'Lower'), pose(STAND, 0.9, { ...bar(0.935, 0.12, 0.25), lift: 16, a: DOWN }, 'Shrug')],
    'Arms long, bar at your thighs', 'Lift your shoulders to your ears', 'Do not roll them');
  x('smith-press', 'Smith bench press', 'push', 'chest triceps', 'shoulders', 'str', smith(105, { bench: [0, -0.36, 0], cam: 50 }), [pose(BENCHSUP, 1.1, { h: ['w', 0.33, 1.05, -0.4], a: DOWN }, 'Press'), pose(BENCHSUP, 1.8, { h: ['w', 0.36, 0.72, -0.4], e: [0.7, -0.6, -0.9], a: DOWN }, 'Lower')],
    'Line the bar up with the middle of your chest', 'Lower until it touches lightly', 'Set the safety stops just below your chest');
  x('smith-overhead', 'Smith seated press', 'press', 'shoulders', 'triceps', 'str', smith(65, { seat: 'bench', bench: [0, -0.02, 90], cam: 44 }), [pose(SEAT, 1.1, { r: [-3, 0, 0], f: [0.17, 0.07, 0.42, 0, 10], h: ['w', 0.27, 1.56, 0.1], e: [0.9, -0.5, 0.2], a: DOWN }, 'Press'), pose(SEAT, 1.7, { r: [-6, 0, 0], f: [0.17, 0.07, 0.42, 0, 10], h: ['w', 0.29, 1.12, 0.1], e: [0.7, -1, 0], a: DOWN }, 'Lower')],
    'Sit so the bar passes just in front of your face', 'Press up without arching', 'Lower to your chin');
  x('smith-thrust', 'Smith hip thrust', 'hinge', 'glutes', 'hamstrings', 'str', smith(115, { on: 'feet', lv: 2, seat: 'bench', bench: [0, -0.62, 90], cam: 84 }), [pose(null, 1.6, { p: [0, 0.27, -0.12], r: [-46, 0, 0], n: [26, 0, 0], f: [0.17, 0.07, 0.38, 0, 8], h: ['w', 0.3, 0.42, 0.02], e: [1, -0.4, -0.4], a: DOWN }, 'Lower'), pose(null, 1.1, { p: [0, 0.47, -0.05], r: [-88, 0, 0], n: [30, 0, 0], f: [0.17, 0.07, 0.4, 0, 8], h: ['w', 0.3, 0.58, 0.02], e: [1, -0.4, -0.4], a: DOWN }, 'Thrust')],
    'Upper back on the bench, padded bar on your hips', 'Push through your heels until your hips are level', 'Tuck your chin at the top');
}
