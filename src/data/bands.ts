// Resistance band moves: under the feet, on a door anchor, around the back, between the hands and as a loop around the legs.
import type { Hand } from '../coach/pose.ts';
import type { V3 } from '../coach/skeleton.ts';
import { alt, HINGE, KNEEL, pose, SQTOP, SQUAT, STAND, SUP, BENT } from './moves.ts';
import { CH, CLASP, GUARD, OVER } from './adaptive.ts';
import type { Add } from './exercises.ts';

const B = { rig: 'band' as const }, PULLDOWN: V3 = [-1, 0, 0];
const SEATED = { ...B, seat: 'wheel chair bench stool', bench: [0, -0.02, 90] as [number, number, number] };
/** Facing the anchor, and with it behind. */
const FACE = pose(STAND, 1, { p: [0, 0.89, -0.02], f: [0.13, 0.07, 0, 0, 8], r: [4, 0, 0] }), AWAY = pose(STAND, 1, { p: [0, 0.86, 0.04], r: [6, 0, 0], fl: [0.12, 0.07, 0.24, 0, 4], fr: [-0.12, 0.12, -0.22, 40, -4] });
const SIDEL = { p: [0, 0.15, 0] as V3, r: [0, 0, 90] as V3 };

export function bands(x: Add) {
  /* ---------- Under the feet ---------- */
  x('band-curl', 'Band curl', 'arms', 'biceps', '', 'str hiit', { ...B, band: 'feet', pull: 2, cam: 34 }, [pose(STAND, 1.5, { h: ['c', 0.05, -0.52, 0.06], a: [1, 0, 0.2] }, 'Lower'), pose(STAND, 1.1, { h: ['c', 0.02, -0.06, 0.22], e: [0.1, -1, -0.1], a: [1, 0, 0] }, 'Curl')],
    'Stand on the band, one end in each hand', 'Curl without moving your elbows', 'Let it pull you back slowly');
  x('band-press', 'Band shoulder press', 'press', 'shoulders', 'triceps', 'str hiit', { ...B, band: 'feet', pull: 2, cam: 34 }, [pose(STAND, 1.1, { h: OVER, e: [0.9, -0.5, 0.2], a: PULLDOWN }, 'Press'), pose(STAND, 1.6, { h: ['c', 0.12, 0.08, 0.1], e: [0.8, -1, 0], a: PULLDOWN }, 'Lower')],
    'Stand on the band with it behind your arms', 'Press straight up', 'Step wider to make it harder');
  x('band-lateral', 'Band side raise', 'press', 'shoulders', '', 'str hiit', { ...B, band: 'feet', pull: 1, cam: 18 }, [pose(STAND, 1.4, { h: ['c', 0.08, -0.52, 0.06] }, 'Lower'), pose(STAND, 1.1, { h: ['c', 0.5, -0.04, 0.12], e: [0, 0.2, -1] }, 'Raise')],
    'Stand on the band with one foot for less pull', 'Raise your arms to shoulder height', 'Lead with your elbows');
  x('band-squat', 'Band squat', 'squat', 'quads glutes', 'hamstrings', 'str hiit', { ...B, band: 'feet', pull: 3, cam: 40 }, [pose(SQTOP, 1.1, { h: ['c', 0.03, 0.05, 0.12], e: [0.35, -1, 0.3], a: [0, 0.2, -1] }, 'Drive up'), pose(SQUAT, 1.7, { r: [32, 0, 0], h: ['c', 0.03, 0.05, 0.12], e: [0.35, -1, 0.3], a: [0, 0.2, -1] }, 'Lower')],
    'Stand on the band, hands at your shoulders', 'Sit down between your heels', 'Push hardest near the top');
  x('band-rdl', 'Band deadlift', 'hinge', 'hamstrings glutes', 'lowerback', 'str hiit', { ...B, band: 'feet', pull: 3, cam: 110 }, [pose(STAND, 1.1, { h: ['s', 0.02, -0.52, 0.08], a: PULLDOWN }, 'Hips through'), pose(HINGE, 1.8, { p: [0, 0.84, -0.18], r: [66, 0, 0], h: ['s', 0.0, -0.5, 0.0], a: PULLDOWN }, 'Hinge')],
    'Stand on the band and hold it short', 'Push your hips back', 'Drive your hips through to stand');
  x('band-row', 'Band bent-over row', 'pull', 'back', 'biceps shoulders', 'str hiit', { ...B, band: 'feet', pull: 3, cam: 62 }, [pose(BENT, 1.4, { h: ['s', 0.02, -0.5, 0.06], a: [-0.4, 0, 1] }, 'Lower'), pose(BENT, 1, { h: ['c', 0.08, -0.26, 0.08], e: [0.25, -0.4, -1] }, 'Row')],
    'Stand on the band and hinge forward', 'Row your elbows past your ribs', 'Keep your back flat');
  x('band-upright', 'Band high pull', 'full', 'shoulders glutes', 'back hamstrings', 'str hiit pow', { ...B, band: 'feet', pull: 2, lv: 2, cam: 38 }, [pose(HINGE, 0.9, { p: [0, 0.76, -0.16], r: [46, 0, 0], h: ['s', -0.02, -0.5, 0.06], a: PULLDOWN }, 'Load'), pose(STAND, 0.6, { p: [0, 0.94, 0.02], f: [0.1, 0.1, 0, 14, 8], h: ['c', 0.02, -0.06, 0.18], e: [1, 0.4, 0.1], a: PULLDOWN, ease: 'out' }, 'Pull')],
    'Hinge, then snap your hips forward', 'Elbows go up and out', 'Lower under control');
  x('band-thruster', 'Band squat to press', 'full', 'quads shoulders', 'glutes triceps', 'str hiit', { ...B, band: 'feet', pull: 2, lv: 2, cam: 36 }, [pose(SQUAT, 1.3, { r: [30, 0, 0], h: ['c', 0.08, 0.06, 0.12], e: [0.5, -1, 0.2], a: PULLDOWN }, 'Lower'), pose(SQTOP, 0.7, { h: ['c', 0.08, 0.1, 0.12], e: [0.5, -1, 0.2], a: PULLDOWN }, 'Drive'), pose(SQTOP, 0.7, { h: OVER, e: [0.9, -0.5, 0.2], a: PULLDOWN, ease: 'out' }, 'Press'), pose(SQTOP, 0.7, { h: ['c', 0.08, 0.08, 0.12], e: [0.5, -1, 0.2], a: PULLDOWN }, 'Bring down')],
    'Squat with your hands at your shoulders', 'Press as you stand up', 'Bring the band down before you squat again');
  x('band-side-bend', 'Band side bend', 'core', 'obliques', 'lowerback', 'core str', { ...B, band: 'foot', on: 'L', back: 1, pull: 2, each: 1, cam: 10 }, [pose(STAND, 1, { hl: ['s', 0.09, -0.52, 0.02], hr: HIPSR, er: [-1, -0.2, -0.6], s: [0, 0, 8] }, 'Pull up'), pose(STAND, 1.3, { hl: ['s', 0.05, -0.53, 0.02], hr: HIPSR, er: [-1, -0.2, -0.6], s: [0, 0, -28] }, 'Lower')],
    'Stand on the band with one foot', 'Slide your hand down your leg', 'Pull yourself tall with your waist');

  /* ---------- On a door anchor or a post in front ---------- */
  x('band-pull-row', 'Standing band row', 'pull', 'back', 'biceps shoulders', 'str hiit', { ...B, band: 'front', pull: 3, cam: 64 }, [pose(FACE, 1.4, { h: ['c', 0.0, -0.1, 0.52], a: [0, 1, 0] }, 'Reach'), pose(FACE, 1, { r: [0, 0, 0], h: ['c', 0.1, -0.22, 0.12], e: [0.25, -0.5, -1], a: [0, 1, 0] }, 'Pull')],
    'Fix the band at chest height', 'Pull your elbows straight back', 'Squeeze, then reach slowly');
  x('band-face-pull', 'Band face pull', 'pull', 'shoulders back', 'biceps', 'str hiit warm', { ...B, band: 'front', pull: 1, cam: 44 }, [pose(FACE, 1.4, { h: ['c', -0.08, 0.06, 0.51], a: PULLDOWN }, 'Reach'), pose(FACE, 1.1, { h: ['c', 0.12, 0.16, 0.12], e: [1, 0.1, -0.3], a: [-0.4, 0, -1] }, 'Pull')],
    'Pull the band toward your face', 'Elbows high, hands apart', 'Finish with your thumbs pointing back');
  x('band-pulldown', 'Band pulldown', 'pull', 'back', 'biceps', 'str hiit', { ...B, band: 'high', pull: 3, cam: 60 }, [pose(KNEEL, 1.5, { p: [0, 0.5, 0], r: [8, 0, 0], h: ['c', 0.06, 0.42, 0.3], e: [0.8, -0.6, 0], a: PULLDOWN }, 'Reach'), pose(KNEEL, 1.1, { p: [0, 0.5, 0], h: ['c', 0.12, -0.02, 0.18], e: [0.8, -1, -0.2], a: PULLDOWN }, 'Pull')],
    'Fix the band above you and kneel', 'Pull your elbows down to your ribs', 'Let your arms go long at the top');
  x('band-straight-pull', 'Band straight-arm pull', 'pull', 'back', 'triceps abs', 'str hiit', { ...B, band: 'high', pull: 2, cam: 66 }, [pose(FACE, 1.4, { r: [14, 0, 0], h: ['c', 0.0, 0.18, 0.49], a: PULLDOWN }, 'Reach'), pose(FACE, 1, { r: [8, 0, 0], h: ['c', 0.03, -0.5, 0.14], e: [0.6, 0, -1], a: PULLDOWN }, 'Pull')],
    'Arms straight, band above you', 'Sweep your hands down to your thighs', 'Use your back, not your elbows');
  x('band-pushdown', 'Band pushdown', 'arms', 'triceps', '', 'str hiit', { ...B, band: 'high', pull: 2, cam: 60 }, [pose(FACE, 1.4, { h: ['c', 0.0, -0.12, 0.24], e: [0.15, -1, -0.2], a: PULLDOWN }, 'Return'), pose(FACE, 1, { h: ['c', 0.02, -0.5, 0.14], e: [0.15, -0.6, -1], a: PULLDOWN }, 'Push down')],
    'Pin your elbows to your sides', 'Push down until your arms are straight', 'Come up only to chest height');
  x('band-chest-press', 'Band chest press', 'push', 'chest triceps', 'shoulders', 'str hiit', { ...B, band: 'behind', pull: 3, cam: 58 }, [pose(AWAY, 1, { h: ['c', -0.04, -0.04, 0.52], e: [0.9, -0.5, -0.2], a: PULLDOWN }, 'Press'), pose(AWAY, 1.5, { h: ['c', 0.12, -0.1, 0.14], e: [1, -0.3, -0.6], a: PULLDOWN }, 'Return')],
    'Face away from the anchor, one foot forward', 'Press forward at chest height', 'Do not let the band pull you back');
  x('band-fly', 'Band chest fly', 'push', 'chest', 'shoulders', 'str hiit', { ...B, band: 'behind', pull: 1, cam: 34 }, [pose(AWAY, 1.5, { h: ['c', 0.46, -0.04, 0.16], e: [0.2, -0.4, -1], a: [0, 1, 0] }, 'Open'), pose(AWAY, 1.1, { h: ['c', -0.14, -0.04, 0.48], e: [1, -0.3, 0], a: [0, 1, 0] }, 'Hug')],
    'Open your arms with soft elbows', 'Bring your hands together in a wide hug', 'Go back slowly');
  x('band-hug', 'Band hug', 'push', 'chest shoulders', 'back', 'str warm hiit', { ...B, band: 'back', pull: 1, own: 'all preg post rehab', cam: 30 }, [pose(STAND, 1.4, { h: ['c', 0.36, -0.12, 0.26], e: [0.8, -0.3, -0.5], a: [0, 1, 0] }, 'Open'), pose(STAND, 1.1, { s: [6, 0, 0], h: ['c', -0.16, -0.06, 0.42], e: [1, -0.2, 0], a: [0, 1, 0] }, 'Hug')],
    'Wrap the band around your upper back', 'Hug a big tree', 'Reach from your shoulder blades at the end');
  x('band-punch', 'Band punches', 'cardio', 'shoulders chest', 'abs triceps', 'cardio hiit', { ...B, band: 'behind', pull: 1, rpc: 2, cam: 40 }, alt(pose(AWAY, 0.36, { s: [0, -22, 0], n: [0, 16, 0], hl: ['c', -0.08, 0.04, 0.52], hr: ['c', 0.09, 0.06, 0.2], el: [0.6, -1, 0], er: [-0.4, -1, 0], al: PULLDOWN, ar: [0, 0, -1], ease: 'out' }, 'Punch'), pose(AWAY, 0.32, { h: GUARD, e: [0.4, -1, 0], a: [0, 0, -1] }, 'Guard')).map((f) => ({ ...f, fl: [0.14, 0.07, 0.18, 0, 6], fr: [-0.14, 0.1, -0.2, 28, -16] })),
    'Punch against the band', 'Turn your hips and shoulders', 'Control it on the way back');
  x('band-anti-turn', 'Band press-out hold', 'core', 'abs obliques', 'shoulders', 'core str', { ...B, band: 'side', pull: 2, each: 1, cam: 28 }, [pose(STAND, 1.4, { p: [0, 0.88, 0], f: [0.16, 0.07, 0, 0, 10], h: ['c', -0.15, -0.12, 0.2], e: [0.6, -1, 0], a: [0, 1, 0] }, 'Return'), pose(STAND, 1.8, { p: [0, 0.88, 0], f: [0.16, 0.07, 0, 0, 10], h: ['c', -0.16, -0.08, 0.49], e: [0.8, -0.8, 0], a: [0, 1, 0] }, 'Press out')],
    'Stand side-on to the anchor', 'Push your hands straight out', 'Do not let the band turn you');
  x('band-chop', 'Band wood chop', 'core', 'obliques', 'shoulders abs', 'core str hiit', { ...B, band: 'side', pull: 2, each: 1, cam: 24 }, [pose(STAND, 1.3, { p: [0.02, 0.86, 0], f: [0.2, 0.07, 0, 0, 12], s: [0, 34, 0], n: [0, -8, 0], h: ['c', -0.15, 0.2, 0.4], e: [0.7, -0.8, 0], a: [0, 1, 0] }, 'Load'), pose(STAND, 1, { p: [-0.03, 0.84, 0], f: [0.2, 0.07, 0, 0, 12], r: [10, 0, 0], s: [8, -34, 0], n: [0, 8, 0], h: ['c', -0.15, -0.34, 0.36], e: [0.7, -0.5, -0.4], a: [0, 1, 0] }, 'Chop')],
    'Stand side-on to the anchor', 'Pull across and down to the far hip', 'Turn from your ribs and hips together');
  x('band-rotate-out', 'Band outward rotation', 'press', 'shoulders', 'back', 'str warm hiit', { ...B, band: 'side', pull: 1, on: 'R', each: 1, cam: 16 }, [pose(STAND, 1.4, { hr: ['c', 0.12, -0.26, 0.24], er: [-0.1, -1, -0.1], ar: [0, 1, 0], hl: ['c', 0.02, -0.4, 0.06], el: [1, -0.2, -0.6] }, 'In'), pose(STAND, 1.2, { hr: ['c', -0.22, -0.26, 0.18], er: [0, -1, -0.1], ar: [0, 1, 0], hl: ['c', 0.02, -0.4, 0.06], el: [1, -0.2, -0.6] }, 'Turn out')],
    'Elbow at your ribs, bent like an L', 'Turn your hand away from the anchor', 'Keep a towel under your elbow if it helps');
  x('band-kickback', 'Band leg kickback', 'hinge', 'glutes', 'hamstrings', 'str hiit', { ...B, band: 'low', on: 'L', pull: 2, each: 1, back: 1, seat: 'chair', bench: [0, 0.5, 90], cam: 70 }, (() => { const b = pose(STAND, 1, { p: [0, 0.905, -0.02], h: ['w', 0.16, 0.93, 0.31], e: [0.6, -0.8, -0.3], a: PULLDOWN }); return [pose(b, 1.3, {}, 'Lower'), pose(b, 1, { p: [0, 0.905, 0.01], r: [14, 0, 0], fl: [0.11, 0.26, -0.48, 34, 4], kl: [0, 0, 1] }, 'Kick back')]; })(),
    'Loop the band around your ankle', 'Hold a chair and push your heel back', 'Squeeze your glute at the end');

  /* ---------- Between the hands ---------- */
  x('band-pull-apart', 'Band pull-apart', 'pull', 'back shoulders', '', 'str hiit warm', { ...B, band: 'hands', pull: 1, cam: 26 }, [pose(STAND, 1.3, { h: ['c', 0.0, -0.02, 0.53], a: PULLDOWN }, 'Return'), pose(STAND, 1, { h: ['c', 0.5, -0.04, 0.12], e: [0.2, -0.4, -1], a: PULLDOWN }, 'Pull apart')],
    'Hold the band in front of you', 'Pull it apart until it touches your chest', 'Keep your shoulders down');
  x('band-overhead-open', 'Band overhead pass', 'mobility', 'shoulders', 'chest back', 'warm mob', { ...B, band: 'hands', pull: 1, cam: 52 }, [pose(STAND, 1.4, { h: ['c', 0.28, -0.44, 0.12], a: PULLDOWN }, 'Down'), pose(STAND, 1.6, { h: ['c', 0.2, 0.5, 0.02], e: [1, 0, -0.2], a: PULLDOWN }, 'Overhead')],
    'Hold the band wide', 'Lift it over your head with straight arms', 'Go only as far as feels smooth');
  x('band-ext', 'Band triceps extension', 'arms', 'triceps', 'shoulders', 'str hiit', { ...B, band: 'hands', on: 'L', pull: 2, each: 1, cam: 142 }, [pose(STAND, 1.4, { hl: ['c', -0.08, 0.2, -0.12], el: [0.5, 1, 0], hr: ['c', 0.14, -0.26, -0.18], er: [-0.6, -0.4, -1] }, 'Lower'), pose(STAND, 1.1, { hl: ['c', -0.02, 0.52, -0.02], el: [0.5, 1, 0], hr: ['c', 0.14, -0.26, -0.18], er: [-0.6, -0.4, -1] }, 'Extend')],
    'Hold the band behind your back', 'One hand stays low, the other presses up', 'Keep your elbow close to your head');
  x('band-ham-stretch', 'Band hamstring stretch', 'mobility', 'hamstrings', 'calves', 'mob cool', { ...B, band: 'foot', on: 'L', pull: 1, own: 'all post amp weak rehab', hold: 1, each: 1, cam: 74 }, [0, 0.01].map((d) => pose(SUP, 1.8, { fl: [0.08, 0.86 + d, 0.26, -80, 0], kl: [0, 0.3, -1], fr: [-0.1, 0.09, 0.84, -80, 0], h: ['c', -0.08, -0.16, 0.3], e: [0.8, 0, -0.4] }, d ? 'Breathe' : 'Hold')),
    'Loop the band around one foot', 'Lift that leg until you feel a gentle pull', 'Relax your shoulders and breathe');

  /* ---------- Loops around the legs ---------- */
  x('band-walk', 'Band side walk', 'cardio', 'glutes', 'quads', 'cardio hiit warm str', { ...B, band: 'ankles', pull: 2, rpc: 2, cam: 14 }, alt(pose(STAND, 0.55, { p: [0.08, 0.8, -0.08], r: [18, 0, 0], fl: [0.32, 0.09, 0, 6, 6], fr: [-0.14, 0.07, 0, 0, -6], h: CLASP, e: [0.5, -1, 0] }, 'Step out'), pose(STAND, 0.5, { p: [0, 0.8, -0.08], r: [18, 0, 0], f: [0.14, 0.07, 0, 0, 6], h: CLASP, e: [0.5, -1, 0] }, 'Step in')),
    'Loop above your ankles, knees bent', 'Step wide against the band', 'Keep your hips low and level');
  x('band-bridge', 'Band bridge', 'hinge', 'glutes', 'hamstrings abs', 'str hiit core', { ...B, band: 'knees', pull: 2, cam: 84 }, [pose(SUP, 1, { f: [0.13, 0.07, 0.42, 0, 6] }, 'Lower'), pose(SUP, 1, { p: [0, 0.37, -0.09], r: [-122, 0, 0], n: [26, 0, 0], f: [0.15, 0.07, 0.42, 0, 10], k: [0.3, 1, 0.2] }, 'Squeeze up')],
    'Loop just above your knees', 'Push your knees out as you lift', 'Pause at the top');
  x('band-clam', 'Band clamshell', 'hinge', 'glutes', '', 'core hiit warm str', { ...B, band: 'knees', pull: 1, own: 'all preg post rehab', each: 1, cam: 16 }, (() => { const b = pose(null, 1, { ...SIDEL, s: [0, 0, -5], hr: ['w', -1.02, 0.05, 0.14], er: [0, 0.3, 1], hl: ['w', -0.3, 0.05, 0.3], el: [0.2, 0.3, 1], fl: [0.5, 0.18, 0.02, 0, 0, 90], fr: [0.5, 0.07, 0.02, 0, 0, 90], kl: [0.2, 0, 1], kr: [0.2, 0, 1] }); return [pose(b, 1.1, {}, 'Close'), pose(b, 1.1, { kl: [0.2, 1.2, 1] }, 'Open')]; })(),
    'Lie on your side, loop above your knees', 'Open the top knee against the band', 'Do not roll your hips back');
  x('band-loop-squat', 'Loop squat', 'squat', 'glutes quads', '', 'str hiit warm', { ...B, band: 'knees', pull: 2, cam: 22 }, [pose(SQTOP, 1, { h: CLASP, e: [0.5, -1, 0] }, 'Drive up'), pose(SQUAT, 1.5, { p: [0, 0.5, -0.22], r: [34, 0, 0], h: CLASP, e: [0.5, -1, 0], k: [0.4, 0, 1] }, 'Lower')],
    'Loop just above your knees', 'Push your knees out the whole way', 'Stand tall and squeeze');
  x('band-side-leg', 'Band side leg lift', 'hinge', 'glutes', 'obliques', 'str hiit warm', { ...B, band: 'ankles', pull: 1, each: 1, back: 1, seat: 'chair', bench: [0, 0.5, 90], cam: 14 }, (() => { const b = pose(STAND, 1, { p: [0, 0.905, -0.02], h: ['w', 0.16, 0.93, 0.31], e: [0.6, -0.8, -0.3], a: PULLDOWN }); return [pose(b, 1.1, { f: [0.12, 0.07, 0, 0, 5] }, 'Lower'), pose(b, 1, { p: [-0.05, 0.905, -0.02], fl: [0.38, 0.2, 0, 0, 5, 20] }, 'Lift')]; })(),
    'Hold a chair, loop at your ankles', 'Lift one leg out to the side', 'Stand tall, no tipping');
  x('band-dead-bug', 'Band leg press-out', 'core', 'abs', 'quads', 'core hiit', { ...B, band: 'knees', pull: 1, rpc: 2, cam: 72 }, alt(pose(SUP, 1, { f: [0.1, 0.52, 0.42, 0, 0], k: [0, 1, 0], h: ['w', 0.24, 0.05, 0.06] }, 'Return'), pose(SUP, 1.1, { fl: [0.1, 0.3, 0.84, -50, 0], fr: [-0.1, 0.52, 0.36, 0, 0], k: [0, 1, 0], h: ['w', 0.24, 0.05, 0.06] }, 'Press out')),
    'Loop around your thighs, knees over hips', 'Press one leg away', 'Keep your lower back down');

  /* ---------- Sitting ---------- */
  x('band-seat-row', 'Seated band row', 'pull', 'back', 'biceps', 'str hiit', { ...SEATED, band: 'front', pull: 2, own: 'sit preg post amp weak rehab', cam: 62 }, [pose(CH, 1.4, { r: [6, 0, 0], h: ['c', 0.0, -0.08, 0.52], a: [0, 1, 0] }, 'Reach'), pose(CH, 1, { r: [-4, 0, 0], h: ['c', 0.12, -0.2, 0.12], e: [0.25, -0.5, -1], a: [0, 1, 0] }, 'Pull')],
    'Fix the band in front of you at chest height', 'Pull your elbows back', 'Good balance for wheelchair pushing');
  x('band-seat-press', 'Seated band chest press', 'push', 'chest triceps', 'shoulders', 'str hiit', { ...SEATED, band: 'behind', pull: 2, own: 'sit preg post amp', cam: 56 }, [pose(CH, 1, { h: ['c', -0.02, -0.06, 0.52], e: [0.9, -0.5, -0.2], a: PULLDOWN }, 'Press'), pose(CH, 1.5, { h: ['c', 0.14, -0.1, 0.14], e: [1, -0.3, -0.6], a: PULLDOWN }, 'Return')],
    'Band behind you or behind the backrest', 'Press forward at chest height', 'Bring it back slowly');
  x('band-seat-down', 'Seated band pulldown', 'pull', 'back', 'biceps shoulders', 'str hiit', { ...SEATED, band: 'high', pull: 2, own: 'sit preg post amp', cam: 56 }, [pose(CH, 1.5, { r: [4, 0, 0], h: ['c', 0.08, 0.42, 0.3], e: [0.8, -0.6, 0], a: PULLDOWN }, 'Reach'), pose(CH, 1.1, { h: ['c', 0.14, -0.04, 0.18], e: [0.8, -1, -0.2], a: PULLDOWN }, 'Pull')],
    'Fix the band above and in front of you', 'Pull your elbows down to your ribs', 'Let your arms go long at the top');
  x('band-seat-apart', 'Seated band pull-apart', 'pull', 'back shoulders', '', 'str hiit warm', { ...SEATED, band: 'hands', pull: 1, own: 'sit preg post rehab', cam: 26 }, [pose(CH, 1.3, { h: ['c', 0.0, -0.04, 0.52], a: PULLDOWN }, 'Return'), pose(CH, 1, { h: ['c', 0.48, -0.06, 0.12], e: [0.2, -0.4, -1], a: PULLDOWN }, 'Pull apart')],
    'Hold the band in front of you', 'Pull your hands apart', 'Squeeze between your shoulder blades');
  x('band-seat-curl', 'Seated band curl', 'arms', 'biceps', '', 'str hiit', { ...SEATED, band: 'feet', pull: 2, own: 'sit preg post amp', cam: 40 }, [pose(CH, 1.5, { h: ['c', 0.04, -0.46, 0.2], e: [0.2, -0.4, -1], a: [1, 0, 0.2] }, 'Lower'), pose(CH, 1.1, { h: ['c', 0.02, -0.06, 0.22], e: [0.1, -1, -0.1], a: [1, 0, 0] }, 'Curl')],
    'Band under your feet or footplates', 'Curl your hands to your shoulders', 'Lower slowly');
  x('band-seat-push', 'Seated band shoulder press', 'press', 'shoulders', 'triceps', 'str hiit', { ...SEATED, band: 'hips', pull: 1, own: 'sit preg post amp', cam: 34 }, [pose(CH, 1.1, { h: OVER, e: [0.9, -0.5, 0.2], a: PULLDOWN }, 'Press'), pose(CH, 1.6, { h: ['c', 0.13, 0.08, 0.1], e: [0.8, -1, 0], a: PULLDOWN }, 'Lower')],
    'Sit on the middle of the band', 'Press up and slightly in', 'Stop at ear height on the way down');
  x('band-seat-rotate', 'Seated band outward rotation', 'press', 'shoulders', 'back', 'str warm hiit', { ...SEATED, band: 'hands', pull: 1, own: 'sit preg post rehab', cam: 14 }, [pose(CH, 1.3, { h: ['c', -0.06, -0.26, 0.26], e: [0.1, -1, -0.1], a: [0, 1, 0] }, 'In'), pose(CH, 1.1, { h: ['c', 0.2, -0.26, 0.19], e: [0, -1, -0.1], a: [0, 1, 0] }, 'Turn out')],
    'Hold the band with your elbows at your ribs', 'Turn both hands outward', 'It protects hard-working shoulders');
  x('band-seat-push-down', 'Seated band pushdown', 'arms', 'triceps', '', 'str hiit', { ...SEATED, band: 'high', pull: 2, own: 'sit post amp', cam: 60 }, [pose(CH, 1.4, { h: ['c', 0.02, -0.1, 0.24], e: [0.2, -1, -0.2], a: PULLDOWN }, 'Return'), pose(CH, 1, { h: ['c', 0.06, -0.46, 0.2], e: [0.3, -0.6, -1], a: PULLDOWN }, 'Push down')],
    'Pin your elbows to your ribs', 'Push down until your arms are straight', 'Helps with transfers and pushing');
  x('band-seat-chop', 'Seated band chop', 'core', 'obliques', 'shoulders abs', 'core str hiit', { ...SEATED, band: 'side', pull: 1, own: 'sit post', each: 1, cam: 24 }, [pose(CH, 1.2, { s: [0, 28, 0], n: [0, -8, 0], h: ['c', -0.15, 0.16, 0.4], e: [0.7, -0.8, 0], a: [0, 1, 0] }, 'Load'), pose(CH, 1, { r: [8, 0, 0], s: [6, -28, 0], n: [0, 8, 0], h: ['c', -0.15, -0.3, 0.36], e: [0.7, -0.5, -0.4], a: [0, 1, 0] }, 'Chop')],
    'Sit side-on to the anchor', 'Pull across your body to the far hip', 'Brakes on, hips still');
  x('band-leg-press', 'Seated band leg press', 'squat', 'quads glutes', 'hamstrings', 'str hiit', { ...B, seat: 'chair bench stool', bench: [0, -0.02, 90], band: 'foot', on: 'L', pull: 2, own: 'sit preg post weak rehab', each: 1, cam: 64 }, [pose(CH, 1.4, { r: [-6, 0, 0], fl: [0.12, 0.46, 0.36, -20, 2], kl: [0, 1, 0.6], h: ['c', 0.02, -0.3, 0.14], e: [0.4, -0.4, -1] }, 'Bend'), pose(CH, 1, { r: [-6, 0, 0], fl: [0.12, 0.42, 0.78, -40, 2], kl: [0, 1, 0.2], h: ['c', 0.02, -0.3, 0.14], e: [0.4, -0.4, -1] }, 'Press')],
    'Band around the bottom of one foot', 'Push your foot away against it', 'Bend your knee back slowly');
  x('band-seat-open', 'Seated band knee press-out', 'squat', 'glutes', '', 'str hiit warm', { ...B, seat: 'chair bench stool', bench: [0, -0.02, 90], band: 'knees', pull: 2, own: 'sit preg post weak rehab', cam: 16 }, [pose(CH, 1, { f: [0.1, 0.07, 0.4, 0, 0] }, 'Close'), pose(CH, 1, { f: [0.22, 0.07, 0.38, 0, 22], k: [0.7, 0.2, 1] }, 'Press out')],
    'Loop above your knees', 'Press your knees apart', 'Close them slowly');
}
const HIPSR: Hand = ['c', -0.02, -0.4, 0.06];
