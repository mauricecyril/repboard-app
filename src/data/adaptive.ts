// Moves for sitting, pregnancy and after birth, limb loss, one-sided weakness and rehab. What they are based on is in docs/adaptive.md.
import type { Frame, Hand } from '../coach/pose.ts';
import type { V3 } from '../coach/skeleton.ts';
import { alt, KNEEL, pose, QUAD, STAND, SUP, type Spec } from './moves.ts';
import type { Add } from './exercises.ts';

const breathe = (f: Frame, a = 'Hold', b = 'Breathe') => [pose(f, 1.8, {}, a), pose(f, 1.8, { p: [f.p[0], f.p[1] + 0.006, f.p[2]], n: [f.n[0] + 2, f.n[1], f.n[2]] }, b)];
export const LAP: Hand = ['c', -0.02, -0.4, 0.28], GUARD: Hand = ['c', -0.09, 0.06, 0.2], HIPS: Hand = ['c', 0.05, -0.35, 0.05], DOWN: Hand = ['s', 0.1, -0.5, 0.02], OVER: Hand = ['c', -0.03, 0.54, 0.03], CLASP: Hand = ['c', -0.15, -0.12, 0.24];
const R = (h: Hand): Hand => [h[0], -h[1], h[2], h[3]];
/** Sitting tall with the hands resting on the lap. */
/** Hands holding the sides of the seat. */
const SEATED = { h: ['w', 0.24, 0.57, 0.05] as Hand, e: [0.3, 0, -1] as V3, a: [0, 0, 1] as V3 };
export const CH = pose(null, 1, { p: [0, 0.56, 0], r: [-2, 0, 0], f: [0.12, 0.07, 0.42, 0, 5], h: LAP, e: [0.6, -0.8, -0.4], a: [-1, 0, 0] });
/** Anything to sit on, a wheelchair first. The legs stay still in all of these. */
const S = { seat: 'wheel chair bench stool', bench: [0, -0.02, 90] as [number, number, number] };
/** Moves that need both feet, so a wheelchair is left out. */
const F = { ...S, seat: 'chair bench stool' };
/** One arm from the coach's left, spelled out. */
const L = (hl: Hand, el?: V3, al?: V3): Spec => ({ hl, ...(el ? { el } : {}), ...(al ? { al } : {}) });
/** Lying on the right side with the head on the lower arm. */
const SIDE = pose(null, 1, { p: [0, 0.15, 0], r: [0, 0, 90], s: [0, 0, -5], n: [0, 0, -4], hr: ['w', -1.02, 0.05, 0.14], er: [0, 0.3, 1], hl: ['w', -0.3, 0.05, 0.3], el: [0.2, 0.3, 1], al: [-1, 0, 0], ar: [0, 1, 0], fl: [0.7, 0.2, 0.28, 0, 0, 90], fr: [0.7, 0.07, 0.28, 0, 0, 90] });
/** A chair in front, with the hands on its back. */
const REST = { back: 1 as const, seat: 'chair', bench: [0, 0.5, 90] as [number, number, number] }, ONTOP: Hand = ['w', 0.16, 0.93, 0.31];
const HOLD = pose(STAND, 1, { p: [0, 0.905, -0.02], h: ONTOP, e: [0.6, -0.8, -0.3], a: [-1, 0, 0], f: [0.11, 0.07, 0, 0, 5] });
const WALL = { rig: 'wall' as const }, FLAT: V3 = [0, 1, 0];

export function adaptive(x: Add) {
  /* ---------- Sitting: cardio ---------- */
  x('seat-punch', 'Seated punches', 'cardio', 'shoulders', 'chest triceps obliques', 'cardio hiit warm', { ...S, own: 'sit preg post amp', rpc: 2, cam: 38 }, alt(pose(CH, 0.34, { r: [4, 0, 0], s: [0, -20, 0], n: [0, 16, 0], h: GUARD, ...L(['c', -0.08, 0.03, 0.53], [0.6, -1, 0], [-1, 0, 0]), ease: 'out' }, 'Punch'), pose(CH, 0.28, { r: [4, 0, 0], h: GUARD, e: [0.4, -1, 0], a: [0, 0, -1] }, 'Guard')),
    'Turn your chest into each punch', 'Bring your hand straight back to your chin', 'Sit tall, away from the backrest if you can');
  x('seat-uppercut', 'Seated uppercuts', 'cardio', 'shoulders biceps', 'abs obliques', 'cardio hiit', { ...S, own: 'sit amp', rpc: 2, cam: 34 }, alt(pose(CH, 0.3, { r: [6, 0, 0], s: [0, 14, 0], h: GUARD, ...L(['c', 0.0, -0.3, 0.14], [0.3, -1, -0.1], [1, 0, 0]) }, 'Load'), pose(CH, 0.32, { s: [0, -20, 0], n: [0, 14, 0], h: GUARD, ...L(['c', -0.14, 0.12, 0.36], [0.2, -1, 0.2], [1, 0, 0]), ease: 'out' }, 'Punch')),
    'Drop one hand, then drive it up', 'Turn from your ribs', 'Keep the other hand by your chin');
  x('seat-hook', 'Seated hooks', 'cardio', 'shoulders chest', 'obliques', 'cardio hiit', { ...S, own: 'sit amp', rpc: 2, cam: 26 }, alt(pose(CH, 0.32, { s: [0, 16, 0], h: GUARD, ...L(['c', 0.3, 0.02, 0.16], [1, -0.1, -0.2], [0, 1, 0]) }, 'Load'), pose(CH, 0.32, { s: [0, -26, 0], n: [0, 18, 0], h: GUARD, ...L(['c', -0.14, 0.04, 0.36], [1, 0.1, 0.1], [0, 1, 0]), ease: 'out' }, 'Hook')),
    'Lift your elbow to shoulder height', 'Swing across, no wider than your body', 'Let your chest turn with your arm');
  x('seat-jack', 'Seated arm jacks', 'cardio', 'shoulders', 'back', 'cardio hiit warm', { ...S, own: 'sit preg post amp weak', cam: 16 }, [pose(CH, 0.5, { h: ['c', 0.12, -0.5, 0.04], e: [0.6, 0, -1] }, 'Down'), pose(CH, 0.5, { h: ['c', 0.12, 0.5, 0.04], e: [1, 0, -0.3] }, 'Up')],
    'Sweep both arms out and up', 'Go only as high as feels easy', 'Keep a steady rhythm');
  x('seat-ski', 'Seated ski poles', 'cardio', 'back shoulders', 'triceps abs', 'cardio hiit', { ...S, own: 'sit amp', cam: 62 }, [pose(CH, 0.55, { r: [2, 0, 0], h: ['c', 0.02, 0.3, 0.42], e: [0.5, -1, 0], a: [0, 1, 0] }, 'Reach'), pose(CH, 0.5, { r: [16, 0, 0], s: [14, 0, 0], h: ['c', 0.12, -0.46, -0.16], e: [0.2, 0, -1], a: [0, 0, 1], ease: 'out' }, 'Pull')],
    'Reach up in front of you', 'Pull down and back past your hips', 'Lean from your hips as you pull');
  x('seat-climb', 'Seated rope climb', 'cardio', 'back shoulders', 'biceps', 'cardio hiit warm', { ...S, own: 'sit preg post amp', rpc: 2, cam: 32 }, alt(pose(CH, 0.45, { s: [0, 0, -5], hl: ['c', -0.06, 0.5, 0.16], hr: ['c', 0.02, -0.06, 0.22], e: [0.5, -1, 0], a: [0, 1, 0] }, 'Reach')),
    'Reach high with one hand', 'Pull it down as the other reaches', 'Stay tall through your middle');
  x('seat-swim', 'Seated front crawl', 'cardio', 'shoulders back', 'obliques', 'cardio hiit warm', { ...S, own: 'sit post amp', rpc: 2, cam: 44 }, alt(pose(CH, 0.35, { r: [14, 0, 0], s: [0, -18, 0], n: [-6, 12, 0], hl: ['c', -0.02, 0.24, 0.47], hr: ['c', -0.12, -0.44, -0.12], e: [0.7, 0.2, -0.6] }, 'Reach'), pose(CH, 0.35, { r: [14, 0, 0], hl: ['c', 0.02, -0.28, 0.36], hr: ['c', -0.34, 0.08, -0.02], el: [0.5, -0.6, -0.6], er: [-0.6, 0.8, -0.6] }, 'Pull')),
    'Reach forward as if you swim', 'Pull your hand down past your hip', 'Turn your shoulders with each stroke');
  x('seat-roll', 'Seated speed bag', 'cardio', 'shoulders', 'biceps', 'cardio hiit warm', { ...S, own: 'sit preg post amp', rpc: 2, cam: 40 }, alt(pose(CH, 0.2, { hl: ['c', -0.13, 0.1, 0.26], hr: ['c', 0.13, 0.0, 0.17], e: [0.8, -0.6, 0], a: [0, 1, 0] }, 'Roll'), pose(CH, 0.2, { hl: ['c', -0.13, 0.05, 0.31], hr: ['c', 0.13, 0.05, 0.13], e: [0.8, -0.6, 0], a: [0, 1, 0] }, 'Roll')),
    'Roll your hands around each other', 'Hold them at chin height', 'Go small and fast');
  x('seat-stroke', 'Seated push strokes', 'cardio', 'shoulders chest', 'triceps', 'cardio hiit', { ...S, own: 'sit', cam: 72 }, [pose(CH, 0.5, { r: [4, 0, 0], h: ['c', 0.11, -0.36, -0.2], e: [0.3, 0.2, -1], a: [0, 0, 1] }, 'Set'), pose(CH, 0.4, { r: [16, 0, 0], h: ['c', 0.1, -0.44, 0.26], e: [0.8, 0, -0.5], a: [0, 0, 1], ease: 'out' }, 'Push'), pose(CH, 0.35, { r: [8, 0, 0], h: ['c', 0.12, -0.52, 0.02], e: [0.5, 0, -1], a: [0, 0, 1] }, 'Swing back')],
    'Start with your hands behind your hips', 'Push long and smooth', 'Let your arms drop and swing back');
  x('seat-cross', 'Seated cross reaches', 'cardio', 'obliques shoulders', 'abs', 'cardio hiit warm', { ...S, own: 'sit preg post amp', rpc: 2, cam: 28 }, alt(pose(CH, 0.45, { r: [8, 0, 0], s: [4, -32, 0], n: [0, 10, 0], h: GUARD, ...L(['c', -0.24, 0.02, 0.46], [0.6, -0.8, 0], [0, 1, 0]) }, 'Reach across'), pose(CH, 0.35, { h: GUARD, e: [0.4, -1, 0] }, 'Centre')),
    'Reach across to the other side', 'Turn your chest, not only your arm', 'Come back to the middle each time');
  x('seat-drum', 'Air drums', 'cardio', 'shoulders', 'biceps abs', 'cardio hiit warm', { ...S, own: 'sit post amp weak', rpc: 2, cam: 40 }, alt(pose(CH, 0.24, { r: [6, 0, 0], hl: ['c', 0.0, 0.14, 0.24], hr: ['c', 0.02, -0.24, 0.36], e: [0.5, -1, 0], a: [-0.6, 0.6, 0] }, 'Drum')),
    'Drum up and down, one hand at a time', 'Aim high, low and to the sides', 'Keep your shoulders loose');
  x('seat-march', 'Seated march', 'cardio', 'quads abs', 'shoulders', 'cardio hiit warm', { ...F, own: 'sit preg post weak rehab', rpc: 2, cam: 52 }, alt(pose(CH, 0.45, { fl: [0.12, 0.27, 0.36, 8, 4], hl: ['c', 0.03, -0.44, -0.12], hr: ['c', -0.02, -0.2, 0.3], e: [0.3, -0.4, -1], a: [0, 1, 0] }, 'Lift'), pose(CH, 0.3, { h: ['c', 0.03, -0.36, 0.1], e: [0.3, -0.4, -1], a: [0, 1, 0] }, 'Step')),
    'Lift one knee, then the other', 'Swing the opposite arm', 'Sit tall without leaning back');
  x('seat-tap', 'Seated heel taps', 'cardio', 'quads', 'calves hamstrings', 'cardio hiit warm', { ...F, own: 'sit preg post weak rehab', rpc: 2, cam: 58 }, alt(pose(CH, 0.35, { fl: [0.12, 0.09, 0.66, -24, 4], h: ['c', 0.02, -0.22, 0.26], e: [0.3, -1, -0.4] }, 'Tap'), pose(CH, 0.3, { h: ['c', 0.02, -0.3, 0.2], e: [0.3, -1, -0.4] }, 'Back')),
    'Tap one heel out in front', 'Pull your toes toward you', 'Bring it back before you switch');
  x('seat-run', 'Seated fast feet', 'cardio', 'quads calves', 'abs shoulders', 'cardio hiit', { ...F, own: 'sit rehab', rpc: 2, cam: 56 }, alt(pose(CH, 0.17, { r: [6, 0, 0], fl: [0.12, 0.17, 0.4, 22, 4], fr: [-0.12, 0.09, 0.42, 14, -4], hl: ['c', 0.02, -0.34, -0.1], hr: ['c', -0.02, -0.14, 0.26], e: [0.3, -0.6, -1], a: [0, 1, 0] }, 'Run')),
    'Quick, light steps on your toes', 'Pump your arms', 'Lean forward a little from your hips');

  /* ---------- Sitting: strength ---------- */
  x('seat-curl', 'Seated curl', 'arms', 'biceps', '', 'str hiit', { ...S, own: 'sit preg post amp', db: 'two', load: 20, cam: 34 }, [pose(CH, 1.5, { h: ['c', 0.08, -0.52, 0.02], e: [0.1, -0.2, -1], a: [1, 0, 0.2] }, 'Lower'), pose(CH, 1.1, { h: ['c', 0.02, -0.08, 0.2], e: [0.1, -1, -0.1], a: [1, 0, 0] }, 'Curl')],
    'Let your arms hang beside the seat', 'Curl without moving your elbows', 'Lower for two slow counts');
  x('seat-hammer', 'Seated hammer curl', 'arms', 'biceps', '', 'str hiit', { ...S, own: 'sit post amp', rpc: 2, db: 'two', load: 20, cam: 40 }, alt(pose(CH, 1, { h: ['c', 0.08, -0.52, 0.02], e: [0.1, -0.2, -1], a: [0, 0, 1] }, 'Lower'), pose(CH, 1, { h: ['c', 0.08, -0.52, 0.02], ...L(['c', 0.02, -0.08, 0.2], [0.1, -1, -0.1], [0, 1, -0.4]), er: [-0.1, -0.2, -1], a: [0, 0, 1] }, 'Curl')),
    'Palms face each other', 'Curl one arm at a time', 'Keep your wrists straight');
  x('seat-lateral', 'Seated side raise', 'press', 'shoulders', '', 'str hiit', { ...S, own: 'sit post amp', db: 'two', load: 10, cam: 16 }, [pose(CH, 1.5, { h: ['c', 0.1, -0.5, 0.04], a: [0, 0, 1] }, 'Lower'), pose(CH, 1.1, { h: ['c', 0.5, -0.06, 0.12], e: [0, 0.1, -1], a: [0, 0, 1] }, 'Raise')],
    'Lift your arms out to the sides', 'Stop just below your shoulders', 'Lower slowly past the wheels or seat');
  x('seat-scaption', 'Seated scaption raise', 'press', 'shoulders', 'back', 'str hiit warm', { ...S, own: 'sit preg post amp rehab', db: 'two', load: 8, cam: 34 }, [pose(CH, 1.5, { h: ['c', 0.08, -0.5, 0.1], a: [0, 1, 0.4] }, 'Lower'), pose(CH, 1.2, { h: ['c', 0.32, 0.02, 0.42], e: [0.4, -1, -0.4], a: [0, 1, 0] }, 'Raise')],
    'Raise your arms in a wide V, thumbs up', 'Stop at shoulder height', 'Keep your neck long');
  x('seat-row', 'Seated bent row', 'pull', 'back', 'biceps shoulders', 'str hiit', { ...S, own: 'sit amp', db: 'two', load: 22, cam: 64 }, [pose(CH, 1.4, { r: [40, 0, 0], n: [-14, 0, 0], h: ['s', 0.12, -0.48, 0.0], a: [0, 0, 1] }, 'Lower'), pose(CH, 1, { r: [40, 0, 0], n: [-14, 0, 0], h: ['c', 0.12, -0.2, 0.02], e: [0.35, -0.3, -1], a: [0, 0, 1] }, 'Row')],
    'Lean forward with a flat back', 'Pull your elbows past your ribs', 'Rest your chest on your thighs if you tire');
  x('seat-fly', 'Seated reverse fly', 'pull', 'back shoulders', '', 'str hiit', { ...S, own: 'sit amp rehab', db: 'two', load: 8, cam: 24 }, [pose(CH, 1.4, { r: [42, 0, 0], n: [-14, 0, 0], h: ['s', 0.02, -0.46, 0.14], a: [0, 0, 1], e: [1, 0, 0] }, 'Lower'), pose(CH, 1.1, { r: [42, 0, 0], n: [-14, 0, 0], h: ['c', 0.48, 0.0, 0.1], e: [0.2, 0.4, -1], a: [0, 0, 1] }, 'Open')],
    'Lean forward and let your arms hang', 'Open your arms like wings', 'Squeeze your shoulder blades');
  x('seat-ext', 'Seated overhead extension', 'arms', 'triceps', 'shoulders', 'str hiit', { ...S, own: 'sit post', db: 'goblet', load: 22, cam: 58 }, [pose(CH, 1, { h: ['c', -0.15, 0.52, 0.0], e: [0.3, 0.2, 1], a: [0, 1, 0] }, 'Extend'), pose(CH, 1.5, { h: ['c', -0.14, 0.24, -0.16], e: [0.25, 1, 0.5], a: [0, 1, 0] }, 'Lower')],
    'Hold one weight in both hands', 'Lower it behind your head', 'Keep your elbows pointing up');
  x('seat-press-out', 'Seated press-out', 'push', 'chest', 'shoulders triceps', 'str hiit', { ...S, own: 'sit preg post', db: 'goblet', load: 12, cam: 50 }, [pose(CH, 1, { h: ['c', -0.15, -0.08, 0.5], e: [0.8, -0.6, 0], a: [0, 1, 0] }, 'Press'), pose(CH, 1.3, { h: ['c', -0.15, -0.1, 0.18], e: [1, -0.5, 0], a: [0, 1, 0] }, 'Return')],
    'Squeeze the weight between your palms', 'Push it straight out from your chest', 'Bring it back slowly');
  x('seat-shrug', 'Seated shrug', 'pull', 'back', 'shoulders', 'str hiit warm', { ...S, own: 'sit preg post amp', db: 'two', load: 30, cam: 26 }, [pose(CH, 1, { h: ['c', 0.1, -0.52, 0.02], a: [0, 0, 1] }, 'Lower'), pose(CH, 0.9, { h: ['c', 0.1, -0.46, 0.02], a: [0, 0, 1], lift: 26, n: [-3, 0, 0] }, 'Shrug')],
    'Lift your shoulders toward your ears', 'Hold for one count', 'Let them down slowly');
  x('seat-rotate', 'Seated outward rotation', 'press', 'shoulders', 'back', 'str hiit warm', { ...S, own: 'sit preg post amp rehab', db: 'two', load: 6, cam: 14 }, [pose(CH, 1.3, { h: ['c', -0.08, -0.26, 0.26], e: [0.1, -1, -0.1], a: [0, 1, 0] }, 'In'), pose(CH, 1.1, { h: ['c', 0.22, -0.26, 0.18], e: [0, -1, -0.1], a: [0, 1, 0] }, 'Turn out')],
    'Pin your elbows to your ribs', 'Turn your hands outward like a gate', 'Use a light weight or none');
  x('seat-raise', 'Seat push-up', 'push', 'triceps', 'shoulders back chest', 'str hiit', { ...S, seat: 'wheel chair bench', own: 'sit', lv: 2, cam: 38 }, [pose(CH, 1.4, { h: ['w', 0.27, 0.6, 0.02], e: [0.3, 0, -1], a: [0, 0, 1] }, 'Lower'), pose(CH, 1.1, { p: [0, 0.68, 0.03], r: [8, 0, 0], h: ['w', 0.27, 0.6, 0.02], e: [0.3, 0, -1], a: [0, 0, 1] }, 'Push up')],
    'Hands on the armrests, wheels or seat, brakes on', 'Push your hips off the seat', 'Lower with control and keep your shoulders down');
  x('seat-hinge', 'Seated bow', 'hinge', 'lowerback', 'glutes abs', 'core hiit warm', { ...S, own: 'sit', cam: 66 }, [pose(CH, 1.1, { h: ['c', -0.13, -0.06, 0.16], e: [0.6, -1, 0.2] }, 'Sit tall'), pose(CH, 1.5, { r: [44, 0, 0], n: [-12, 0, 0], h: ['c', -0.13, -0.06, 0.16], e: [0.6, -1, 0.2] }, 'Bow')],
    'Cross your arms on your chest', 'Fold forward from your hips with a flat back', 'Use your back to sit tall again');
  x('knee-extension', 'Seated leg extension', 'squat', 'quads', '', 'str hiit warm core', { ...F, own: 'sit preg post amp weak rehab', each: 1, cam: 66 }, [pose(CH, 1.4, SEATED, 'Lower'), pose(CH, 1.1, { fl: [0.12, 0.5, 0.86, -70, 2], kl: [0, 1, 0.2], ...SEATED }, 'Straighten')],
    'Straighten one knee slowly', 'Pull your toes toward you at the top', 'Lower without letting it drop');
  x('seat-heel', 'Seated heel and toe raise', 'squat', 'calves', '', 'hiit warm str', { ...F, own: 'sit preg post amp weak rehab', cam: 62 }, [pose(CH, 0.9, { f: [0.12, 0.15, 0.4, 38, 4] }, 'Heels up'), pose(CH, 0.9, { f: [0.12, 0.075, 0.42, -26, 4] }, 'Toes up')],
    'Lift your heels, then your toes', 'Go through your whole range', 'It keeps blood moving in your legs');
  x('seat-open', 'Seated knee press-out', 'squat', 'glutes', 'quads', 'hiit warm core', { ...F, own: 'sit preg post weak rehab', cam: 16 }, [pose(CH, 1, { f: [0.09, 0.07, 0.4, 0, 0] }, 'Close'), pose(CH, 1, { f: [0.28, 0.07, 0.36, 0, 34], k: [0.8, 0.2, 1] }, 'Open')],
    'Open your knees and feet wide', 'Bring them back together slowly', 'Sit tall the whole time');
  x('sit-stand', 'Sit to stand', 'squat', 'quads glutes', 'hamstrings abs', 'str hiit warm', { ...F, seat: 'chair bench', own: 'preg post amp weak rehab', cam: 58 }, [pose(CH, 1.5, { r: [26, 0, 0], f: [0.15, 0.07, 0.26, 0, 8], h: CLASP, e: [0.5, -1, 0] }, 'Sit down'), pose(STAND, 1.3, { p: [0, 0.9, 0.24], f: [0.15, 0.07, 0.26, 0, 8], h: CLASP, e: [0.5, -1, 0] }, 'Stand up')],
    'Lean forward, nose over your toes', 'Stand by pushing the floor away', 'Sit back down for three slow counts');
  x('sit-stand-push', 'Sit to stand with your hands', 'squat', 'quads glutes', 'triceps', 'str hiit warm', { ...F, seat: 'chair bench', own: 'preg post amp weak rehab', cam: 58 }, [pose(CH, 1.6, { r: [28, 0, 0], f: [0.15, 0.07, 0.26, 0, 8], h: ['w', 0.24, 0.62, 0.1], e: [0.3, 0, -1], a: [0, 0, 1] }, 'Sit down'), pose(STAND, 1.4, { p: [0, 0.9, 0.24], f: [0.15, 0.07, 0.26, 0, 8], h: ['c', 0.06, -0.46, 0.06] }, 'Stand up')],
    'Push with your hands beside you', 'Stand all the way up, then pause', 'Reach back for the seat before you sit');

  /* ---------- Sitting: core ---------- */
  x('seat-lean', 'Seated lean-back', 'core', 'abs', 'obliques', 'core hiit str', { ...S, own: 'sit amp', cam: 70 }, [pose(CH, 1.1, { r: [6, 0, 0], h: CLASP, e: [0.6, -1, 0] }, 'Sit tall'), pose(CH, 1.4, { r: [-17, 0, 0], s: [8, 0, 0], n: [8, 0, 0], h: CLASP, e: [0.6, -1, 0] }, 'Lean back')],
    'Sit forward on the seat', 'Lean back until your abs switch on', 'Come back up without a swing');
  x('seat-twist', 'Seated weight twist', 'core', 'obliques', 'abs shoulders', 'core hiit str', { ...S, own: 'sit post', rpc: 2, db: 'goblet', load: 12, cam: 24 }, alt(pose(CH, 0.9, { s: [4, 34, 0], n: [0, -14, 0], h: ['c', -0.15, -0.14, 0.3], e: [0.6, -1, 0], a: [0, 1, 0] }, 'Twist')),
    'Hold the weight in front of your chest', 'Turn your ribs, keep your hips still', 'Move slowly from side to side');
  x('seat-side', 'Seated side lean', 'core', 'obliques', 'lowerback', 'core hiit warm', { ...S, own: 'sit post amp weak', rpc: 2, cam: 8 }, alt(pose(CH, 1, { s: [0, 0, -30], n: [0, 0, 6], hl: ['c', 0.0, 0.2, -0.09], hr: ['s', -0.12, -0.48, 0.02], el: [1, 0.2, 0], er: [-0.4, 0, -1] }, 'Lean'), pose(CH, 0.8, { h: ['c', 0.1, -0.5, 0.02] }, 'Centre')),
    'Slide one hand down toward the floor', 'Lean straight to the side', 'Pull yourself back up with your waist');
  x('seat-knee', 'Seated knee tuck', 'core', 'abs', 'quads', 'core hiit', { ...F, own: 'sit rehab', cam: 64 }, [pose(CH, 1, { r: [-14, 0, 0], h: ['w', 0.24, 0.52, -0.08], e: [0.4, 0, -1], f: [0.08, 0.2, 0.62, -10, 0] }, 'Reach'), pose(CH, 0.9, { r: [-8, 0, 0], s: [14, 0, 0], h: ['w', 0.24, 0.52, -0.08], e: [0.4, 0, -1], f: [0.08, 0.42, 0.36, 10, 0], k: [0, 1, 0.6] }, 'Tuck')],
    'Hold the sides of the seat', 'Pull your knees toward your chest', 'Do not let your back round hard');
  x('seat-chop', 'Seated wood chop', 'core', 'obliques', 'shoulders abs', 'core hiit str', { ...S, own: 'sit post amp', each: 1, db: 'goblet', load: 10, cam: 22 }, [pose(CH, 1.1, { s: [0, 26, 0], n: [0, -8, 0], h: ['c', -0.15, 0.34, 0.3], e: [0.5, -0.8, 0.2], a: [0, 1, 0] }, 'Lift'), pose(CH, 0.9, { r: [10, 0, 0], s: [10, -28, 0], n: [0, 8, 0], h: ['c', -0.15, -0.34, 0.34], e: [0.6, -0.4, -0.6], a: [0, 1, 0] }, 'Chop')],
    'Lift the weight up on one side', 'Chop down across your body', 'Turn from your ribs');
  x('seat-circle', 'Seated trunk circles', 'core', 'abs obliques', 'lowerback', 'core warm hiit', { ...S, own: 'sit preg post', cam: 30 }, [pose(CH, 0.8, { r: [14, 0, 0], h: HIPS, e: [1, -0.2, -0.6], ease: 'lin' }, 'Forward'), pose(CH, 0.8, { r: [0, 0, -9], s: [0, 0, -6], h: HIPS, e: [1, -0.2, -0.6], ease: 'lin' }, 'Side'), pose(CH, 0.8, { r: [-10, 0, 0], h: HIPS, e: [1, -0.2, -0.6], ease: 'lin' }, 'Back'), pose(CH, 0.8, { r: [0, 0, 9], s: [0, 0, 6], h: HIPS, e: [1, -0.2, -0.6], ease: 'lin' }, 'Side')],
    'Draw a slow circle with your ribs', 'Keep your weight even on the seat', 'Change direction halfway');
  x('seat-brace', 'Seated palm press', 'core', 'abs chest', 'shoulders', 'core str', { ...S, own: 'sit preg post rehab', hold: 1, cam: 30 }, breathe(pose(CH, 1, { h: ['c', -0.17, -0.1, 0.3], e: [1, -0.3, 0], a: [0, 1, 0] }), 'Press', 'Breathe'),
    'Press your palms together in front of you', 'Brace your middle as if to cough', 'Keep breathing, never hold your breath');

  /* ---------- Sitting: mobility ---------- */
  x('seat-cat', 'Seated cat cow', 'mobility', 'lowerback', 'abs back', 'warm mob cool', { ...S, own: 'sit preg post amp weak', cam: 68 }, [pose(CH, 1.8, { r: [-10, 0, 0], s: [34, 0, 0], n: [20, 0, 0], h: ['c', 0.0, -0.3, 0.38] }, 'Round'), pose(CH, 1.8, { r: [12, 0, 0], s: [-24, 0, 0], n: [-14, 0, 0], h: ['c', 0.02, -0.42, 0.2] }, 'Arch')],
    'Hands on your thighs', 'Round your back, then lift your chest', 'Move with your breath');
  x('seat-side-stretch', 'Seated side stretch', 'mobility', 'obliques', 'back', 'mob cool', { ...S, own: 'sit preg post amp', hold: 1, each: 1, cam: 10 }, breathe(pose(CH, 1, { s: [0, 0, -24], n: [0, 0, 4], hl: ['c', -0.18, 0.5, 0.04], el: [1, 0.2, 0], hr: ['w', -0.26, 0.6, 0.04], er: [-0.6, 0, -1] })),
    'Reach one arm up and over', 'Hold the seat with the other hand', 'Breathe into your ribs');
  x('seat-chest', 'Seated chest opener', 'mobility', 'chest', 'shoulders', 'mob cool', { ...S, own: 'sit preg post amp', hold: 1, cam: 28 }, breathe(pose(CH, 1, { s: [-12, 0, 0], n: [-6, 0, 0], h: ['c', 0.44, -0.12, -0.18], e: [0, -0.6, -1], a: [0, 1, -0.4] })),
    'Open your arms wide, palms forward', 'Lift your chest', 'It undoes hours of pushing or desk work');
  x('seat-cross-stretch', 'Seated cross-body stretch', 'mobility', 'shoulders', 'back', 'mob cool', { ...S, own: 'sit preg post', hold: 1, each: 1, cam: 24 }, breathe(pose(CH, 1, { hl: ['c', -0.42, -0.04, 0.24], el: [0.4, -1, 0.4], hr: ['c', 0.2, -0.08, 0.28], er: [-0.4, -1, 0.5] })),
    'Bring one arm across your chest', 'Pull gently with the other', 'Keep your shoulder down');
  x('seat-fold', 'Seated forward fold', 'mobility', 'lowerback', 'hamstrings', 'mob cool', { ...S, own: 'sit post amp', hold: 1, cam: 66 }, breathe(pose(CH, 1, { r: [46, 0, 0], s: [30, 0, 0], n: [10, 0, 0], f: [0.16, 0.07, 0.42, 0, 8], h: ['s', 0.0, -0.4, 0.22] })),
    'Fold forward over your legs', 'Let your head and arms hang', 'Come up slowly, one bone at a time');
  x('seat-shoulder-roll', 'Shoulder rolls', 'mobility', 'shoulders', 'back', 'warm mob cool', { ...S, own: 'sit preg post amp weak', cam: 40 }, [pose(CH, 0.7, { r: [2, 0, 0], lift: 0, s: [6, 0, 0] }, 'Forward'), pose(CH, 0.7, { lift: 24 }, 'Up'), pose(CH, 0.7, { lift: 14, s: [-8, 0, 0] }, 'Back'), pose(CH, 0.7, { lift: 0, s: [-4, 0, 0] }, 'Down')],
    'Roll your shoulders up, back and down', 'Make slow, full circles', 'Let your arms rest');
  x('seat-neck', 'Gentle neck turns', 'mobility', 'back', 'shoulders', 'warm mob cool', { ...S, own: 'sit preg post amp weak', rpc: 2, cam: 14 }, alt(pose(CH, 1.6, { n: [0, 42, 0] }, 'Turn'), pose(CH, 1.1, {}, 'Centre')),
    'Turn to look over one shoulder', 'Stop where it starts to feel tight', 'Come back to the middle and switch');
  x('seat-open-book', 'Seated open book', 'mobility', 'chest obliques', 'back shoulders', 'warm mob', { ...S, own: 'sit post amp', each: 1, cam: 26 }, [pose(CH, 1.4, { s: [0, -16, 0], hl: ['c', -0.2, -0.04, 0.48], hr: ['c', -0.02, -0.04, 0.5], e: [0.7, -0.6, 0], a: [0, 1, 0] }, 'Close'), pose(CH, 1.8, { s: [0, 40, 0], n: [0, 20, 0], hl: ['c', 0.44, 0.02, -0.2], el: [0, -0.8, 0.6], hr: ['c', -0.02, -0.04, 0.5], a: [0, 1, 0] }, 'Open')],
    'Start with both arms forward', 'Sweep one arm back and follow it with your eyes', 'Keep both hips on the seat');
  x('seat-reach-up', 'Seated tall reaches', 'mobility', 'back shoulders', 'obliques', 'warm mob', { ...S, own: 'sit preg post amp', rpc: 2, cam: 18 }, alt(pose(CH, 1, { s: [0, 0, -7], hl: ['c', -0.02, 0.54, 0.02], hr: ['c', -0.02, -0.4, 0.26], el: [1, 0, 0] }, 'Reach'), pose(CH, 0.7, {}, 'Centre')),
    'Reach one hand toward the ceiling', 'Grow taller through that side', 'Switch slowly');
  x('seat-ham', 'Seated hamstring stretch', 'mobility', 'hamstrings', 'calves lowerback', 'mob cool', { ...F, own: 'sit preg post weak rehab', hold: 1, each: 1, cam: 66 }, breathe(pose(CH, 1, { r: [28, 0, 0], n: [-8, 0, 0], fl: [0.12, 0.08, 0.78, -24, 2], hl: ['w', 0.13, 0.6, 0.3], hr: ['w', -0.13, 0.7, 0.28] })),
    'Straighten one leg, heel on the floor', 'Lean forward from your hips', 'Keep your back long');
  x('seat-four', 'Seated figure four', 'mobility', 'glutes', '', 'mob cool', { ...F, own: 'sit preg post rehab', hold: 1, each: 1, cam: 34 }, breathe(pose(CH, 1, { r: [18, 0, 0], fl: [-0.12, 0.64, 0.38, 0, -50, 30], kl: [1, 0.2, 0.4], hl: ['w', 0.36, 0.66, 0.26], hr: ['w', -0.12, 0.7, 0.34] })),
    'Rest one ankle on the other knee', 'Lean forward a little', 'Breathe and let your hip soften');
  x('seat-ankle', 'Seated ankle pumps', 'mobility', 'calves', '', 'warm mob cool', { ...F, own: 'sit preg post amp weak rehab', each: 1, cam: 62 }, [pose(CH, 0.8, { fl: [0.12, 0.22, 0.72, 25, 2], kl: [0, 1, 0.4] }, 'Point'), pose(CH, 0.8, { fl: [0.12, 0.22, 0.72, -42, 2], kl: [0, 1, 0.4] }, 'Pull up')],
    'Hold one foot off the floor', 'Point your toes, then pull them up', 'Good for stiff or swollen ankles');
  x('seat-breathe', 'Seated belly breathing', 'mobility', 'abs', '', 'mob cool warm', { ...S, own: 'sit preg post amp weak rehab', hold: 1, cam: 30 }, [pose(CH, 3.4, { s: [-4, 0, 0], hl: ['c', -0.16, -0.26, 0.2], hr: ['c', 0.12, -0.12, 0.17], e: [0.8, -0.8, 0] }, 'Breathe in'), pose(CH, 4.6, { s: [5, 0, 0], n: [4, 0, 0], hl: ['c', -0.16, -0.26, 0.16], hr: ['c', 0.12, -0.12, 0.15], e: [0.8, -0.8, 0] }, 'Breathe out')],
    'One hand on your belly, one on your chest', 'Breathe in through your nose, down to your belly', 'Breathe out longer than you breathe in');

  /* ---------- Pregnancy and after birth: at a wall, a chair, on the knees and on the side ---------- */
  const WP = pose(null, 1, { p: [0, 0.88, -0.24], r: [14, 0, 0], n: [-6, 0, 0], h: ['w', 0.2, 1.32, 0.455], e: [0.7, -0.8, -0.2], a: FLAT, wall: 1, f: [0.11, 0.09, -0.5, 14, 4] });
  x('wall-pushup', 'Wall push-up', 'push', 'chest triceps', 'shoulders', 'str hiit warm', { ...WALL, at: [0, 0, 0.5], own: 'preg post amp weak rehab', cam: 68 }, [pose(WP, 1, {}, 'Press'), pose(WP, 1.4, { p: [0, 0.88, -0.14], r: [23, 0, 0], e: [0.9, -0.6, -0.4] }, 'Lower')],
    'Hands on the wall at chest height', 'Lean in with a straight body', 'Step closer to make it easier');
  x('wall-slide', 'Wall slide', 'press', 'shoulders', 'back', 'warm hiit core', { ...WALL, at: [0, 0, -0.17], own: 'preg post rehab', cam: 22 }, [pose(STAND, 1.4, { p: [0, 0.88, -0.03], r: [-2, 0, 0], f: [0.11, 0.07, 0.14, 0, 5], h: ['c', 0.2, 0.18, -0.04], e: [0.8, -1, -0.2], a: [-1, 0, 0] }, 'Slide down'), pose(STAND, 1.4, { p: [0, 0.88, -0.03], r: [-2, 0, 0], f: [0.11, 0.07, 0.14, 0, 5], h: ['c', 0.14, 0.5, -0.04], e: [1, -0.4, -0.2], a: [-1, 0, 0] }, 'Slide up')],
    'Stand with your back on the wall', 'Slide your arms up like a goalpost', 'Keep your ribs down');
  x('wall-squat', 'Wall slide squat', 'squat', 'quads glutes', '', 'str hiit', { ...WALL, at: [0, 0, -0.17], own: 'preg post rehab', cam: 60 }, [pose(STAND, 1.2, { p: [0, 0.84, -0.03], r: [-2, 0, 0], f: [0.15, 0.07, 0.34, 0, 6], h: HIPS, e: [1, -0.2, -0.6] }, 'Slide up'), pose(STAND, 1.6, { p: [0, 0.62, -0.03], r: [-2, 0, 0], f: [0.15, 0.07, 0.34, 0, 6], h: HIPS, e: [1, -0.2, -0.6] }, 'Slide down')],
    'Lean your back on the wall, feet forward', 'Slide down only as far as feels good', 'Push through your heels to slide up');
  x('wall-tilt', 'Wall pelvic tilt', 'core', 'abs', 'lowerback', 'core warm hiit mob', { ...WALL, at: [0, 0, -0.17], own: 'preg post rehab', cam: 74 }, [pose(STAND, 1.2, { p: [0, 0.86, -0.02], r: [8, 0, 0], s: [-14, 0, 0], f: [0.12, 0.07, 0.2, 0, 5], h: HIPS, e: [1, -0.2, -0.6] }, 'Relax'), pose(STAND, 1.5, { p: [0, 0.86, -0.02], r: [-10, 0, 0], s: [10, 0, 0], f: [0.12, 0.07, 0.2, 0, 5], h: HIPS, e: [1, -0.2, -0.6] }, 'Tilt')],
    'Knees soft, back against the wall', 'Press your lower back into the wall', 'Breathe out as you tilt');
  x('wall-hold', 'Standing wall plank', 'core', 'abs', 'shoulders', 'core str', { ...WALL, at: [0, 0, 0.5], own: 'preg post rehab', hold: 1, cam: 70 }, breathe(pose(WP, 1, { p: [0, 0.87, -0.09], r: [14, 0, 0], h: ['w', 0.16, 1.56, 0.45], e: [0.1, -1, 0.7], f: [0.11, 0.09, -0.36, 12, 4] })),
    'Lean your forearms on the wall', 'Hug your baby or belly in gently', 'Keep a straight line and breathe');
  x('chair-squat', 'Supported squat', 'squat', 'quads glutes', 'hamstrings', 'str hiit warm', { ...REST, own: 'preg post amp weak rehab', cam: 60 }, [pose(HOLD, 1.1, { f: [0.18, 0.07, 0, 0, 18] }, 'Drive up'), pose(HOLD, 1.6, { p: [0, 0.6, -0.26], r: [26, 0, 0], n: [-12, 0, 0], f: [0.18, 0.07, 0, 0, 18] }, 'Lower')],
    'Hold the back of a sturdy chair', 'Sit back with your feet wide', 'Stand tall and squeeze your glutes');
  x('chair-side-leg', 'Standing side leg raise', 'hinge', 'glutes', 'obliques', 'str hiit warm core', { ...REST, own: 'preg post amp weak rehab', each: 1, cam: 14 }, [pose(HOLD, 1.1, {}, 'Lower'), pose(HOLD, 1, { p: [-0.05, 0.905, -0.02], fl: [0.46, 0.24, 0, 0, 5, 24] }, 'Lift')],
    'Hold the chair and stand tall', 'Lift your leg out to the side', 'Do not tip your body over');
  x('chair-back-leg', 'Standing back leg raise', 'hinge', 'glutes hamstrings', 'lowerback', 'str hiit warm core', { ...REST, own: 'preg post amp weak rehab', each: 1, cam: 72 }, [pose(HOLD, 1.1, {}, 'Lower'), pose(HOLD, 1, { p: [0, 0.905, 0], r: [10, 0, 0], fl: [0.11, 0.24, -0.44, 32, 4], kl: [0, 0, 1] }, 'Lift')],
    'Hold the chair with both hands', 'Lift one leg straight behind you', 'Squeeze your glute, do not arch your back');
  x('chair-calf', 'Supported calf raise', 'squat', 'calves', '', 'str hiit warm', { ...REST, own: 'preg post weak rehab', cam: 62 }, [pose(HOLD, 1.1, {}, 'Lower'), pose(HOLD, 1, { p: [0, 0.98, 0], f: [0.11, 0.15, -0.01, 38, 5] }, 'Rise')],
    'Hold the chair for balance', 'Rise onto the balls of your feet', 'Lower for two slow counts');
  x('chair-march', 'Supported march', 'cardio', 'quads', 'abs glutes', 'cardio hiit warm', { ...REST, own: 'preg post amp weak rehab', rpc: 2, cam: 56 }, alt(pose(HOLD, 0.6, { fl: [0.11, 0.36, 0.14, 12, 4], kl: [0, 0.3, 1] }, 'Lift'), pose(HOLD, 0.45, {}, 'Step')),
    'Hold the chair and stand tall', 'Lift one knee to a comfortable height', 'Put your foot down softly');
  x('chair-lunge', 'Supported split squat', 'lunge', 'quads glutes', 'hamstrings', 'str hiit', { ...REST, bench: [0.52, 0, 0], own: 'preg post', each: 1, cam: -52 }, (() => { const b = pose(STAND, 1, { p: [0, 0.8, -0.08], fl: [0.1, 0.07, 0.26, 0, 4], fr: [-0.1, 0.13, -0.4, 45, -4], hl: ['w', 0.36, 0.9, 0.02], el: [0.8, -0.6, -0.4], hr: R(HIPS), er: [-1, -0.2, -0.6] }); return [pose(b, 1.1, {}, 'Drive up'), pose(b, 1.6, { p: [0, 0.6, -0.08] }, 'Lower')]; })(),
    'Hold the chair at your side', 'Lower straight down, only partway', 'Push up through your front foot');
  x('chair-deep', 'Supported deep squat', 'mobility', 'glutes', 'quads lowerback', 'mob cool', { ...REST, own: 'preg', hold: 1, cam: 50 }, breathe(pose(STAND, 1, { p: [0, 0.38, -0.24], r: [30, 0, 0], n: [-16, 0, 0], f: [0.24, 0.07, 0, 0, 32], h: ['w', 0.17, 0.92, 0.31], e: [0.6, -0.8, -0.2], a: [-1, 0, 0] })),
    'Hold the chair and sink into a wide squat', 'Let your pelvic floor relax as you breathe', 'Skip it if you have pelvic or hip pain');
  x('step-touch', 'Side step touch', 'cardio', 'glutes quads', 'shoulders', 'cardio hiit warm', { own: 'preg post weak', rpc: 2, cam: 14 }, alt(pose(STAND, 0.55, { p: [0.16, 0.88, 0], fl: [0.36, 0.07, 0, 0, 8], fr: [-0.06, 0.09, 0, 14, -8], h: ['c', 0.26, -0.16, 0.24], e: [0.6, -1, -0.2] }, 'Step'), pose(STAND, 0.45, { p: [0.2, 0.905, 0], fl: [0.32, 0.07, 0, 0, 8], fr: [0.14, 0.1, 0.02, 24, -4], h: ['c', -0.02, -0.14, 0.24], e: [0.6, -1, 0] }, 'Touch')),
    'Step wide, then bring your feet together', 'Open and close your arms', 'Keep a pace where you can chat');
  x('hip-circle', 'Hip circles', 'mobility', 'glutes', 'lowerback obliques', 'warm mob cool', { own: 'preg post', cam: 24 }, [pose(STAND, 0.8, { p: [0, 0.88, 0.07], r: [-8, 0, 0], s: [8, 0, 0], f: [0.2, 0.07, 0, 0, 14], h: HIPS, e: [1, -0.2, -0.6], ease: 'lin' }, 'Forward'), pose(STAND, 0.8, { p: [0.08, 0.87, 0], r: [0, 0, 6], s: [0, 0, -8], f: [0.2, 0.07, 0, 0, 14], h: HIPS, e: [1, -0.2, -0.6], ease: 'lin' }, 'Side'), pose(STAND, 0.8, { p: [0, 0.88, -0.08], r: [10, 0, 0], s: [-6, 0, 0], f: [0.2, 0.07, 0, 0, 14], h: HIPS, e: [1, -0.2, -0.6], ease: 'lin' }, 'Back'), pose(STAND, 0.8, { p: [-0.08, 0.87, 0], r: [0, 0, -6], s: [0, 0, 8], f: [0.2, 0.07, 0, 0, 14], h: HIPS, e: [1, -0.2, -0.6], ease: 'lin' }, 'Side')],
    'Feet wide, knees soft', 'Draw big, slow circles with your hips', 'Change direction halfway');
  x('kneel-press', 'Kneeling shoulder press', 'press', 'shoulders', 'triceps abs', 'str hiit', { own: 'preg post', db: 'two', load: 15, cam: 34 }, [pose(KNEEL, 1.1, { p: [0, 0.5, 0], h: OVER, e: [0.9, -0.5, 0.2], a: [-1, 0, 0] }, 'Press'), pose(KNEEL, 1.6, { p: [0, 0.5, 0], h: ['c', 0.12, 0.08, 0.1], e: [0.8, -1, 0], a: [-1, 0, 0] }, 'Lower')],
    'Kneel tall on something soft', 'Press without leaning back', 'Breathe out as you press');
  x('kneel-curl', 'Kneeling curl', 'arms', 'biceps', 'abs', 'str hiit', { own: 'preg post', db: 'two', load: 18, cam: 36 }, [pose(KNEEL, 1.5, { p: [0, 0.5, 0], h: ['c', 0.06, -0.52, 0.04], a: [1, 0, 0.2] }, 'Lower'), pose(KNEEL, 1.1, { p: [0, 0.5, 0], h: ['c', 0.02, -0.08, 0.2], e: [0.1, -1, -0.1], a: [1, 0, 0] }, 'Curl')],
    'Kneel tall, hips over your knees', 'Curl without swinging', 'Keep your belly gently hugged in');
  x('kneel-hinge', 'Kneeling hip hinge', 'hinge', 'glutes', 'hamstrings quads', 'str hiit warm', { own: 'preg post rehab', cam: 68 }, [pose(KNEEL, 1, { p: [0, 0.5, 0], h: CLASP, e: [0.5, -1, 0] }, 'Squeeze up'), pose(KNEEL, 1.4, { p: [0, 0.33, -0.27], r: [38, 0, 0], n: [-10, 0, 0], h: CLASP, e: [0.5, -1, 0] }, 'Sit back')],
    'Kneel tall on a soft mat', 'Sit your hips back toward your heels', 'Squeeze your glutes to come up');
  x('quad-rock', 'Hands and knees rock', 'mobility', 'lowerback glutes', 'shoulders', 'warm mob cool', { own: 'preg post rehab', cam: 70 }, [pose(QUAD, 1.4, { p: [0, 0.47, -0.16], h: ['w', 0.2, 0.045, 0.36] }, 'Forward'), pose(QUAD, 1.8, { p: [0, 0.36, -0.4], r: [70, 0, 0], h: ['w', 0.2, 0.045, 0.36] }, 'Rock back')],
    'Hands under your shoulders, knees wide', 'Rock your hips back toward your heels', 'It can ease a sore back');
  x('quad-side-bend', 'Hands and knees side bend', 'mobility', 'obliques', 'lowerback', 'warm mob', { own: 'preg post', rpc: 2, cam: 32 }, alt(pose(QUAD, 1.3, { r: [75, 8, 0], s: [0, 26, 0], n: [0, 22, 0] }, 'Look to your hip'), pose(QUAD, 0.9, {}, 'Centre')),
    'Start on your hands and knees', 'Look round toward one hip', 'Keep your back flat');
  x('wide-child', 'Wide-knee child’s pose', 'mobility', 'back lowerback', 'glutes', 'mob cool', { own: 'preg post', hold: 1, cam: 66 }, breathe(pose(QUAD, 1, { p: [0, 0.25, -0.44], r: [80, 0, 0], s: [12, 0, 0], n: [6, 0, 0], h: ['w', 0.2, 0.045, 0.42], f: [0.1, 0.06, -0.62, 165, 0], kl: [0.7, -0.4, 1], kr: [-0.7, -0.4, 1] })),
    'Knees wide so your belly has room', 'Sit back and reach your arms forward', 'Rest your head on your hands or a pillow');
  x('side-leg', 'Side-lying leg raise', 'hinge', 'glutes', 'obliques', 'core hiit str warm', { own: 'preg post amp weak rehab', each: 1, cam: 18 }, [pose(SIDE, 1.1, { fl: [0.84, 0.21, 0.02, 0, 0, 90] }, 'Lower'), pose(SIDE, 1, { fl: [0.76, 0.52, 0.0, 0, 0, 114] }, 'Lift')],
    'Lie on your side, lower knee bent', 'Lift the top leg, toes forward', 'Lower slowly without letting it rest');
  x('clam', 'Clamshell', 'hinge', 'glutes', '', 'core hiit warm str', { own: 'preg post weak rehab', each: 1, cam: 16 }, [pose(SIDE, 1.1, { f: [0.5, 0.18, 0.02, 0, 0, 90], fr: [0.5, 0.07, 0.02, 0, 0, 90], kl: [0.2, 0, 1], kr: [0.2, 0, 1] }, 'Close'), pose(SIDE, 1.1, { fl: [0.5, 0.18, 0.02, 0, 0, 90], fr: [0.5, 0.07, 0.02, 0, 0, 90], kl: [0.2, 1.2, 1], kr: [0.2, 0, 1] }, 'Open')],
    'Lie on your side with your knees bent', 'Keep your feet together and open your top knee', 'Do not roll your hips back');
  x('side-inner', 'Side-lying inner thigh lift', 'hinge', 'glutes', 'quads', 'core hiit warm', { own: 'preg post', each: 1, cam: 18 }, [pose(SIDE, 1, { fl: [0.52, 0.09, 0.34, 0, 0, 40], kl: [0, 0.6, 1], fr: [0.84, 0.07, 0, 0, 0, 90] }, 'Lower'), pose(SIDE, 1, { fl: [0.52, 0.09, 0.34, 0, 0, 40], kl: [0, 0.6, 1], fr: [0.82, 0.21, 0, 0, 0, 78] }, 'Lift')],
    'Put your top foot on the floor in front', 'Lift your lower leg a little', 'Small, slow lifts');
  x('side-book', 'Side-lying open book', 'mobility', 'chest', 'back obliques', 'mob warm', { own: 'preg post rehab', each: 1, cam: 24 }, [pose(SIDE, 1.5, { hl: ['w', -0.32, 0.1, 0.5], el: [0, -0.4, 1] }, 'Close'), pose(SIDE, 2, { s: [0, 46, 0], n: [0, 24, 0], hl: ['c', 0.5, 0.02, 0.0], el: [0, -1, 0] }, 'Open')],
    'Lie on your side with your knees bent', 'Open your top arm like a book', 'Follow your hand with your eyes');
  x('side-rest', 'Side-lying rest', 'mobility', 'lowerback', '', 'mob cool', { own: 'preg post', hold: 1, cam: 16 }, breathe(SIDE, 'Breathe in', 'Breathe out'),
    'Lie on your side, a pillow between your knees', 'Breathe slowly down into your belly', 'Let your whole body grow heavy');
  x('pelvic-floor', 'Pelvic floor lifts', 'core', 'abs', '', 'core warm cool', { ...F, seat: 'wheel chair bench stool', own: 'preg post', cam: 34 }, [pose(CH, 3, { s: [0, 0, 0], h: ['c', -0.14, -0.3, 0.2] }, 'Let go'), pose(CH, 3, { r: [-3, 0, 0], s: [3, 0, 0], p: [0, 0.566, 0], h: ['c', -0.14, -0.29, 0.18] }, 'Squeeze and lift')],
    'Squeeze as if you stop gas and urine', 'Lift inside, with no push from your belly', 'Let go fully before the next one');

  /* ---------- After birth and rehab, on the floor ---------- */
  x('back-breathe', 'Lying belly breathing', 'mobility', 'abs', '', 'mob cool warm', { own: 'post rehab', hold: 1, cam: 72 }, [pose(SUP, 3.4, { hl: ['c', -0.15, -0.3, 0.16], hr: ['c', 0.13, -0.14, 0.15], e: [1, 0, 0] }, 'Breathe in'), pose(SUP, 4.6, { s: [3, 0, 0], hl: ['c', -0.15, -0.3, 0.13], hr: ['c', 0.13, -0.14, 0.13], e: [1, 0, 0] }, 'Breathe out')],
    'Lie down with your knees bent', 'Breathe in and let your belly rise', 'Breathe out and hug it in gently');
  x('back-tilt', 'Lying pelvic tilt', 'core', 'abs', 'lowerback glutes', 'core warm hiit mob', { own: 'post rehab', cam: 88 }, [pose(SUP, 1.2, { r: [-84, 0, 0], s: [-8, 0, 0] }, 'Relax'), pose(SUP, 1.5, { r: [-98, 0, 0], s: [10, 0, 0], p: [0, 0.125, 0] }, 'Tilt')],
    'Lie down with your knees bent', 'Flatten your lower back to the floor', 'Breathe out as you tilt');
  x('heel-slide', 'Heel slides', 'core', 'abs', 'hamstrings quads', 'core warm hiit', { own: 'post amp weak rehab', rpc: 2, cam: 78 }, alt(pose(SUP, 1.1, {}, 'Slide in'), pose(SUP, 1.4, { fl: [0.11, 0.09, 0.82, -60, 2] }, 'Slide out')),
    'Lie down and hug your belly in', 'Slide one heel along the floor', 'Keep your lower back still');
  x('knee-fallout', 'Bent-knee fall-outs', 'core', 'abs glutes', 'obliques', 'core warm hiit', { own: 'post rehab', rpc: 2, cam: 140 }, alt(pose(SUP, 1.1, {}, 'Close'), pose(SUP, 1.4, { fl: [0.2, 0.07, 0.42, 0, 30, 30], kl: [1.6, 1, 0.2] }, 'Open')),
    'Let one knee open to the side', 'Keep your hips level and still', 'Bring it back and switch');
  x('toe-tap', 'Lying toe taps', 'core', 'abs', 'quads', 'core hiit', { own: 'post rehab', rpc: 2, cam: 78 }, alt(pose(SUP, 1, { f: [0.1, 0.5, 0.42, 0, 0], k: [0, 1, 0] }, 'Lift'), pose(SUP, 1.1, { fl: [0.1, 0.1, 0.4, 10, 0], fr: [-0.1, 0.5, 0.42, 0, 0], k: [0, 1, 0] }, 'Tap')),
    'Start with both knees over your hips', 'Lower one foot to tap the floor', 'Stop if your belly domes up');
  x('leg-lift', 'Straight leg lift', 'hinge', 'quads', 'abs', 'core hiit warm str', { own: 'post amp weak rehab', each: 1, cam: 74 }, [pose(SUP, 1.3, { fl: [0.1, 0.1, 0.84, -75, 0] }, 'Lower'), pose(SUP, 1.1, { fl: [0.1, 0.44, 0.76, -55, 0] }, 'Lift')],
    'Bend one knee, keep the other leg straight', 'Tighten your thigh, then lift', 'Stop at the height of your other knee');
  x('short-arc', 'Short knee straighten', 'squat', 'quads', '', 'core hiit warm', { own: 'amp weak rehab', each: 1, cam: 74 }, [pose(SUP, 1.1, { fl: [0.1, 0.08, 0.7, -40, 0], kl: [0, 1, 0] }, 'Lower'), pose(SUP, 1.2, { fl: [0.1, 0.26, 0.8, -70, 0], kl: [0, 1, 0] }, 'Straighten')],
    'Rest your knee over a rolled towel', 'Lift your heel until your knee is straight', 'Hold for two counts');
  x('curl-up', 'Small curl-up', 'core', 'abs', '', 'core hiit', { own: 'rehab', each: 1, cam: 72 }, [pose(SUP, 1.1, { fl: [0.1, 0.09, 0.84, -80, 0], h: ['w', 0.1, 0.06, 0.02], e: [1, 0, 0] }, 'Lower'), pose(SUP, 1.6, { fl: [0.1, 0.09, 0.84, -80, 0], s: [16, 0, 0], h: ['w', 0.1, 0.06, 0.02], e: [1, 0, 0] }, 'Lift')],
    'Hands under your lower back, one knee bent', 'Lift only your head and shoulders', 'Keep your back in the same shape');
  x('knee-side-plank', 'Kneeling side plank', 'core', 'obliques', 'glutes shoulders', 'core str', { own: 'post rehab', each: 1, hold: 1, cam: 14 }, breathe(pose(null, 1, { p: [0, 0.29, 0], r: [0, 0, 74], hr: ['w', -0.53, 0.045, 0.26], er: [-1, 0, -0.1], hl: ['c', 0.02, -0.34, 0.06], el: [0.6, 0, -1], fl: [0.42, 0.17, -0.38, 90, 0, 60], fr: [0.42, 0.07, -0.38, 90, 0, 60], kl: [0.7, -0.2, 0.6], kr: [0.7, -0.4, 0.6] })),
    'Elbow under your shoulder, knees bent', 'Lift your hips into a straight line', 'Easier on the back than sit-ups');
  x('side-rotate', 'Side-lying shoulder rotation', 'press', 'shoulders', 'back', 'str hiit warm', { own: 'rehab amp', each: 1, db: 'one', load: 6, cam: 20 }, [pose(SIDE, 1.5, { hl: ['c', -0.06, -0.24, 0.27], el: [0, -1, 0], al: [-1, 0, 0] }, 'Lower'), pose(SIDE, 1.2, { hl: ['c', 0.2, -0.24, 0.16], el: [0, -1, 0], al: [-1, 0, 0] }, 'Turn up')],
    'Lie on your side, elbow on your ribs', 'Turn your forearm up like a gate', 'Use the lightest weight you own');
  x('single-balance', 'Supported balance', 'core', 'glutes', 'calves abs', 'core warm', { ...REST, own: 'post amp weak rehab', each: 1, hold: 1, cam: 46 }, breathe(pose(HOLD, 1, { p: [0.04, 0.905, -0.02], fr: [-0.11, 0.24, -0.1, 24, -4], hl: ONTOP, hr: ['w', -0.16, 0.93, 0.31] })),
    'Stand on one leg with your hands on the chair', 'Try fewer fingers as you improve', 'Look at one spot in front of you');

  /* ---------- One-sided weakness: the strong side helps ---------- */
  x('assist-raise', 'Clasped arm raise', 'press', 'shoulders', 'back', 'warm hiit mob str', { ...S, own: 'weak', cam: 50 }, [pose(CH, 1.6, { h: ['c', -0.16, -0.4, 0.3], e: [0.8, -0.6, 0], a: [0, 1, 0] }, 'Lower'), pose(CH, 1.8, { h: ['c', -0.16, 0.24, 0.46], e: [0.8, -0.6, 0], a: [0, 1, 0] }, 'Lift')],
    'Hold your weaker hand with your stronger one', 'Lift both arms together, thumbs up', 'Stop before your shoulder pinches');
  x('assist-bend', 'Assisted elbow bend', 'arms', 'biceps', '', 'warm hiit mob str', { ...S, own: 'weak', cam: 40 }, [pose(CH, 1.5, { h: ['c', -0.16, -0.38, 0.34], e: [0.6, -0.8, 0], a: [0, 1, 0] }, 'Lower'), pose(CH, 1.5, { h: ['c', -0.16, -0.06, 0.2], e: [0.6, -1, 0], a: [0, 1, 0] }, 'Bend')],
    'Clasp your hands in your lap', 'Bring them up to your chin', 'Let the weaker arm do what it can');
  x('assist-push', 'Clasped forward push', 'push', 'chest shoulders', 'triceps', 'warm hiit mob str', { ...S, own: 'weak', cam: 52 }, [pose(CH, 1.5, { h: ['c', -0.16, -0.14, 0.2], e: [0.8, -0.8, 0], a: [0, 1, 0] }, 'Return'), pose(CH, 1.6, { r: [10, 0, 0], h: ['c', -0.16, -0.12, 0.48], e: [0.8, -0.8, 0], a: [0, 1, 0] }, 'Push out')],
    'Clasp your hands at your chest', 'Push them straight forward', 'Reach from your shoulder blades');
  x('assist-pull', 'Clasped row', 'pull', 'back', 'biceps shoulders', 'warm hiit mob str', { ...S, own: 'weak', cam: 52 }, [pose(CH, 1.5, { r: [18, 0, 0], s: [8, 0, 0], h: ['c', -0.16, -0.2, 0.47], e: [0.8, -0.8, 0], a: [0, 1, 0] }, 'Reach'), pose(CH, 1.6, { r: [-4, 0, 0], s: [-6, 0, 0], h: ['c', -0.16, -0.26, 0.17], e: [0.8, -0.4, -0.8], a: [0, 1, 0] }, 'Pull')],
    'Clasp your hands and reach forward', 'Pull them to your belly', 'Squeeze both shoulder blades');
  x('assist-twist', 'Clasped trunk turns', 'core', 'obliques', 'back', 'core warm hiit mob', { ...S, own: 'weak', rpc: 2, cam: 24 }, alt(pose(CH, 1.3, { s: [2, 32, 0], n: [0, 8, 0], h: ['c', -0.16, -0.16, 0.42], e: [0.8, -0.8, 0], a: [0, 1, 0] }, 'Turn'), pose(CH, 1, { h: ['c', -0.16, -0.16, 0.42], e: [0.8, -0.8, 0], a: [0, 1, 0] }, 'Centre')),
    'Hold your weaker hand in front of you', 'Turn both arms to one side, then the other', 'Keep both feet and hips still');
  x('assist-chop', 'Clasped diagonal reach', 'core', 'obliques shoulders', 'abs', 'core hiit warm', { ...S, own: 'weak', each: 1, cam: 28 }, [pose(CH, 1.4, { r: [12, 0, 0], s: [10, -24, 0], h: ['c', -0.16, -0.38, 0.32], e: [0.8, -0.4, -0.4], a: [0, 1, 0] }, 'Low'), pose(CH, 1.6, { s: [-2, 20, 0], n: [-6, 8, 0], h: ['c', -0.14, 0.24, 0.42], e: [0.8, -0.8, 0], a: [0, 1, 0] }, 'High')],
    'Clasp your hands beside one knee', 'Lift them across to the other shoulder', 'Follow your hands with your eyes');
  x('lap-slide', 'Thigh slides', 'cardio', 'shoulders abs', 'back', 'cardio warm hiit', { ...S, own: 'weak', cam: 60 }, [pose(CH, 0.9, { r: [-4, 0, 0], h: ['c', 0.0, -0.42, 0.2] }, 'Slide back'), pose(CH, 0.9, { r: [26, 0, 0], h: ['c', 0.0, -0.32, 0.4] }, 'Slide out')],
    'Rest both hands on your thighs', 'Slide them to your knees and back', 'Let your body rock with your arms');
  x('lean-hand', 'Side lean on the hand', 'arms', 'triceps', 'shoulders obliques', 'str hiit warm', { ...F, seat: 'bench', bench: [0, -0.02, 90], own: 'weak', each: 1, cam: 10 }, [pose(CH, 1.5, { hl: ['w', 0.42, 0.48, 0.02], el: [0.3, 0, -1], al: [0, 0, 1] }, 'Sit tall'), pose(CH, 1.6, { r: [0, 0, -8], s: [0, 0, -12], hl: ['w', 0.42, 0.48, 0.02], el: [0.6, 0, -1], al: [0, 0, 1] }, 'Lean')],
    'Put one palm flat beside you', 'Lean your weight onto it', 'Straighten the elbow to push back up');
  x('weight-shift', 'Standing weight shifts', 'cardio', 'glutes quads', 'abs', 'cardio warm hiit core', { ...REST, own: 'amp weak rehab', rpc: 2, cam: 14 }, alt(pose(HOLD, 1, { p: [0.09, 0.88, -0.02], s: [0, 0, 3], f: [0.18, 0.07, 0, 0, 6] }, 'Shift'), pose(HOLD, 0.7, { p: [0, 0.885, -0.02], f: [0.18, 0.07, 0, 0, 6] }, 'Centre')),
    'Hold the chair, feet hip-width apart', 'Move your weight onto one leg', 'Spend as long on your weaker side');
  x('chair-step', 'Supported step forward', 'lunge', 'quads glutes', 'calves', 'hiit warm str', { ...REST, bench: [0.52, 0.1, 0], own: 'amp weak rehab', each: 1, cam: -58 }, (() => { const b = pose(STAND, 1, { p: [0, 0.9, 0], hl: ['w', 0.36, 0.9, 0.1], el: [0.8, -0.6, -0.4], hr: ['c', -0.04, -0.4, 0.06] }); return [pose(b, 1.1, {}, 'Step back'), pose(b, 1.1, { p: [0, 0.87, 0.14], fr: [-0.1, 0.07, 0.32, 0, -4], fl: [0.1, 0.09, -0.02, 14, 4] }, 'Step forward')]; })(),
    'Hold the chair at your side', 'Step forward, heel first', 'Take your weight on that leg, then step back');
  x('assist-rock', 'Clasped forward reach', 'hinge', 'glutes lowerback', 'quads', 'core warm hiit', { ...F, seat: 'wheel chair bench', own: 'weak', cam: 62 }, [pose(CH, 1.4, { h: ['c', -0.16, -0.26, 0.36], e: [0.8, -0.6, 0], a: [0, 1, 0] }, 'Sit back'), pose(CH, 1.6, { r: [42, 0, 0], n: [-12, 0, 0], h: ['s', -0.16, -0.36, 0.32], e: [0.8, -0.6, 0], a: [0, 1, 0] }, 'Reach')],
    'Clasp your hands and reach toward the floor', 'Lean until your nose is over your knees', 'It trains the start of standing up');

  /* ---------- Limb loss ---------- */
  const PR = pose(null, 1, { p: [0, 0.1, 0], r: [90, 0, 0], n: [-24, 0, 0], f: [0.09, 0.1, -0.85, 155, 0], h: ['w', 0.1, 0.03, 0.7], e: [1, 0, -0.2], k: [0, -1, 0], a: [0, 0, -1] });
  x('prone-lift', 'Lying back leg raise', 'hinge', 'glutes hamstrings', 'lowerback', 'core hiit warm str', { own: 'amp rehab', each: 1, cam: 68 }, [pose(PR, 1.2, {}, 'Lower'), pose(PR, 1.1, { fl: [0.1, 0.34, -0.82, 130, 0] }, 'Lift')],
    'Lie on your front, head on your hands', 'Lift one leg, keeping your hip down', 'It keeps the front of your hip long');
  x('prone-rest', 'Lying hip stretch', 'mobility', 'quads', 'glutes', 'mob cool', { own: 'amp', hold: 1, cam: 64 }, breathe(PR),
    'Lie flat on your front', 'Let your hips sink into the floor', 'It helps after a day of sitting');
  x('hug-press', 'Knee hug hip stretch', 'mobility', 'glutes quads', 'lowerback', 'mob cool', { own: 'amp weak rehab', hold: 1, each: 1, cam: 74 }, breathe(pose(SUP, 1, { s: [12, 0, 0], fr: [-0.1, 0.44, 0.08, 20, 0], kr: [0, 1, -0.6], fl: [0.1, 0.09, 0.84, -80, 0], hl: ['w', 0.01, 0.42, -0.06], hr: ['w', -0.21, 0.42, -0.06], e: [1, 0, 0] })),
    'Hug one knee to your chest', 'Press the other leg flat to the floor', 'Feel the front of that hip open');
  x('roll-bridge', 'Straight-leg press bridge', 'hinge', 'glutes hamstrings', 'lowerback', 'core hiit str', { own: 'amp', cam: 98 }, [pose(SUP, 1.2, { f: [0.1, 0.14, 0.84, -80, 0], k: [0, 1, 0] }, 'Lower'), pose(SUP, 1.1, { p: [0, 0.2, 0], r: [-98, 0, 0], n: [8, 0, 0], f: [0.1, 0.14, 0.84, -80, 0], k: [0, 1, 0] }, 'Press')],
    'Rest your legs on a firm roll or cushion', 'Press down through your thighs to lift your hips', 'Works with a full or a shorter leg');
  x('thigh-squeeze', 'Thigh squeeze', 'squat', 'quads glutes', 'abs', 'core warm str', { ...F, own: 'amp rehab post', hold: 1, cam: 24 }, breathe(pose(CH, 1, { f: [0.07, 0.07, 0.42, 0, 0], h: ['c', -0.02, -0.4, 0.28] }), 'Squeeze', 'Keep breathing'),
    'Put a cushion or towel between your thighs', 'Squeeze and hold without holding your breath', 'Works with a full or a shorter leg');
  x('one-leg-squat', 'Supported one-leg squat', 'squat', 'quads glutes', 'calves', 'str hiit', { ...REST, own: 'amp rehab', each: 1, lv: 2, cam: 58 }, (() => { const b = pose(HOLD, 1, { p: [0.03, 0.9, -0.02], fr: [-0.11, 0.26, -0.18, 34, 0] }); return [pose(b, 1.1, {}, 'Drive up'), pose(b, 1.6, { p: [0.03, 0.72, -0.16], r: [22, 0, 0], n: [-8, 0, 0], fr: [-0.11, 0.22, -0.2, 34, 0] }, 'Lower')]; })(),
    'Hold a chair that cannot slide', 'Bend your standing knee a little', 'Push the floor away to stand tall');
  x('chair-knee', 'Standing knee lift', 'core', 'abs quads', 'glutes', 'core hiit warm', { ...REST, own: 'amp weak rehab', each: 1, cam: 56 }, [pose(HOLD, 1, {}, 'Lower'), pose(HOLD, 1, { p: [-0.03, 0.905, -0.02], fl: [0.11, 0.5, 0.2, 10, 4], kl: [0, 0.6, 1] }, 'Lift')],
    'Hold the chair and stand tall', 'Lift one thigh to hip height', 'Lower it slowly');
}
