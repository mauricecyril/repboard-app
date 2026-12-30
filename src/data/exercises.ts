import type { Foot, Frame, Hand } from '../coach/pose.ts';
import { mirrorFrame } from '../coach/pose.ts';
import type { V3 } from '../coach/skeleton.ts';
import {
  alt, ATH, BENCHSUP, BENT, FPLANK, GOBLET, HANG, HINGE, KNEEL, LUNGE, PLANK, pose, PUSHLOW, QUAD, RACK, SIT, SPLIT,
  SQTOP, SQUAT, STAND, SUP, SUPL, type Spec,
} from './moves.ts';
import { adaptive } from './adaptive.ts';
import { bands } from './bands.ts';
import { boxing } from './boxing.ts';
import { cardio } from './cardio.ts';
import { machines } from './machines.ts';
import { skills } from './skills.ts';
import { steps } from './steps.ts';
import { face } from './turns.ts';
import { versionsOf, type Way } from './versions.ts';
export type { Way } from './versions.ts';

export type Muscle = 'quads' | 'hamstrings' | 'glutes' | 'calves' | 'chest' | 'shoulders' | 'triceps' | 'biceps' | 'back' | 'lowerback' | 'abs' | 'obliques';
export type Pattern = 'squat' | 'hinge' | 'lunge' | 'push' | 'press' | 'pull' | 'arms' | 'core' | 'cardio' | 'full' | 'mobility';
/** str: loaded strength work. hiit: safe to do fast for time. cardio, core, mob (stretch), warm (warm-up), pow (explosive). */
export type Tag = 'str' | 'hiit' | 'cardio' | 'core' | 'mob' | 'warm' | 'cool' | 'pow';
export type DbMode = 'two' | 'one' | 'goblet' | 'swing';

/** Something to sit, lie or step on. `wheel` is a wheelchair. A bench can lie flat, tilt up or tilt down. */
export type Seat = 'bench' | 'incline' | 'decline' | 'chair' | 'stool' | 'wheel';
/** Things that stay put while the coach uses them. `gym` is a home machine with a weight stack. */
export type Rig = 'bar' | 'dips' | 'rings' | 'straps' | 'gym' | 'bike' | 'rope' | 'wheel' | 'ball' | 'dome' | 'rack' | 'land' | 'belt' | 'hack' | 'hyper' | 'ghd' | 'band' | 'step' | 'wall'
  /** Commercial gym: cables on towers, single machines, and a bar on rails. */ | 'cable' | 'mach' | 'smith'
  /** Cardio machines. */ | 'rower' | 'tread' | 'ellip' | 'stairs' | 'airbike'
  /** Boxing: a heavy bag that hangs or stands, a jab bag on a spring, a double-end bag and a speed bag. */ | 'bag' | 'jab' | 'dend' | 'speed';
/** Machines to do cardio on, and things to hit. */
export const RIDES = new Set<Rig | undefined>(['bike', 'rower', 'tread', 'ellip', 'stairs', 'airbike']), HITS = new Set<Rig | undefined>(['bag', 'jab', 'dend', 'speed']);
/** Where a resistance band is held or fixed, apart from the hands. `hands` runs from hand to hand, `knees` and `ankles` are short loops. */
export type Band = 'feet' | 'front' | 'high' | 'low' | 'side' | 'behind' | 'back' | 'hands' | 'knees' | 'ankles' | 'hips' | 'foot';
/** Who a move was made for: sitting, pregnancy, after birth, limb loss, one-sided weakness, and coming back from an injury. */
export type Own = 'all' | 'sit' | 'preg' | 'post' | 'amp' | 'weak' | 'rehab';
/** What a machine does. The first five are parts of a home gym too: chest press arms, fly pads, high pulley, low pulley and leg roller. */
export type Station = 'press' | 'fly' | 'lat' | 'low' | 'leg' | 'cable' | 'smith' | 'sled' | 'over' | 'row' | 'ham' | 'hip' | 'calf' | 'glute' | 'abs' | 'dip';

export interface Exercise {
  /** The move this is a version of, how it compares, and whether workouts may use it by themselves. */ of?: string; way?: Way; auto?: boolean;
  id: string; name: string; pattern: Pattern; muscles: Muscle[]; also: Muscle[]; tags: Tag[];
  level: 1 | 2 | 3; impact: boolean; db?: DbMode;
  /** Furniture that works for this move, best first. */
  seat?: Seat[];
  /** Works with kettlebells too, or needs one. */
  kb?: 'ok' | 'only';
  rig?: Rig; station?: Station;
  /** How a band is fixed, and how strong it should be: 1 light, 2 medium, 3 heavy. */ band?: Band; pull?: 1 | 2 | 3;
  /** Advanced calisthenics, only for people who turn it on. `top` is the most reps, or seconds held, in one set. */ skill?: boolean; top?: number;
  /** Made for one of these. Without `all`, other people meet it only in recovery workouts and the library. */ own?: Own[];
  /** Uses a barbell: held in both hands, or across the upper back. */
  bb?: 'hands' | 'back';
  /** Loaded with plates and no bar weight to count. */
  plates?: boolean;
  /** Where the straps, rings or cable are fixed, and what they hold if not the hands. */
  at?: V3; on?: 'feet' | 'hands' | 'L' | 'R'; back?: boolean;
  /** Starting load in pounds for an intermediate lifter: per dumbbell, or for the whole barbell. */
  load?: number;
  sides: 'both' | 'alternating' | 'each';
  hold?: boolean; repsPerCycle: number; frames: Frame[]; /** Where the camera stands, in degrees around the coach, and how high it looks from. */ cam: number; elv?: number; cues: [string, string, string];
  benchAt?: { x: number; z: number; rot: number };
}
interface Opt { lv?: 1 | 2 | 3; im?: 1; db?: DbMode; load?: number; bench?: [number, number, number]; seat?: string; cam?: number; each?: 1; hold?: 1; rpc?: number; kb?: 'only'; rig?: Rig; station?: Station; at?: V3; on?: 'feet' | 'hands' | 'L' | 'R'; back?: 1; bb?: 'hands' | 'back'; plates?: 1; band?: Band; pull?: 1 | 2 | 3; own?: string; skill?: 1; top?: number }

export const EXERCISES: Exercise[] = [];
const ms = (s: string) => (s ? s.split(' ') : []) as Muscle[];
function x(id: string, name: string, pattern: Pattern, muscles: string, also: string, tags: string, o: Opt, frames: Frame[], ...cues: [string, string, string]) {
  EXERCISES.push({
    kb: o.kb ?? (KB_OK.has(id) ? 'ok' : undefined), rig: o.rig, station: o.station, at: o.at, on: o.on, back: !!o.back, bb: o.bb, plates: !!o.plates, ...(o.band ? { band: o.band, pull: o.pull ?? 2 } : {}), ...(o.skill ? { skill: true, top: o.top } : {}), ...(o.own ? { own: o.own.split(' ') as Own[] } : {}),
    id, name, pattern, muscles: ms(muscles), also: ms(also), tags: tags.split(' ') as Tag[], level: o.lv ?? 1, impact: !!o.im,
    db: o.db, load: o.load, seat: o.bench && (o.seat ?? 'bench').split(' ') as Seat[], benchAt: o.bench && { x: o.bench[0], z: o.bench[1], rot: o.bench[2] },
    sides: o.each ? 'each' : (o.rpc ?? 1) > 1 ? 'alternating' : 'both', hold: !!o.hold, repsPerCycle: o.rpc ?? 1, frames, cam: o.cam ?? 38, cues,
  });
}
export type Add = typeof x;
/** Dumbbell moves that work just as well with kettlebells. */
const KB_OK = new Set('hip-thrust bench-press squeeze-press arnold-press front-raise high-pull renegade-row pullover shrug curl hammer-curl triceps-ext kickback skull-crusher curl-press man-maker russian-twist woodchop db-good-morning cross-curl incline-press incline-curl incline-row decline-press seated-press concentration-curl seated-calf upright-row rdl-row wt-punch wt-knee-curl wt-row-open wt-chest-hold wt-lat-hold wt-fold-hold alt-floor-press z-press wide-row underhand-row drag-curl alt-curl one-arm-ext wt-situp wt-dead-bug wt-crunch plank-drag seat-curl seat-hammer seat-row seat-ext seat-press-out seat-shrug seat-twist seat-chop kneel-press kneel-curl step-side-up step-squat step-split step-calf goblet-squat front-squat sumo-squat squat-press db-reverse-lunge split-squat bulgarian step-up rdl deadlift sl-rdl swing floor-press shoulder-press push-press row one-arm-row clean-press snatch sl-calf-raise sumo-calf-raise side-bend suitcase-march calf-raise goblet-lunge one-arm-press one-arm-thruster rack-squat rack-lunge suitcase-deadlift goblet-march overhead-march wt-march wt-twist wt-reach wt-bridge wt-lunge wt-step wt-squat-hold wt-hinge-hold wt-calf-hold wt-hip-hold wt-side-hold one-half-squat stagger-rdl walking-lunge split-pulse alt-row close-floor-press goblet-curl'.split(' '));
const OVER: Hand = ['c', -0.03, 0.54, 0.03];
const HIPS: Hand = ['c', 0.05, -0.35, 0.05];
const CLASP: Hand = ['c', -0.15, -0.12, 0.24];
/** Hands behind the head: the wrists sit beside the back of the head and the palms rest on it. */
const NAPE = { h: ['c', -0.05, 0.2, -0.09] as Hand, e: [1, 0.15, 0.1] as V3, a: [0, -1, 0] as V3 };
const GUARD: Hand = ['c', -0.09, 0.06, 0.2];
const EL_UP: V3 = [0.9, -0.5, 0.2];
const breathe = (f: Frame, dy = 0.006) => [pose(f, 1.6, {}, 'Hold'), pose(f, 1.6, { p: [f.p[0], f.p[1] + dy, f.p[2]], n: [f.n[0] + 2, f.n[1], f.n[2]] }, 'Breathe')];

/* ---------- Squat ---------- */
x('squat', 'Bodyweight squat', 'squat', 'quads glutes', 'hamstrings', 'hiit warm', {}, [pose(SQTOP, 0.9, {}, 'Drive up'), pose(SQUAT, 1.1, { h: ['s', -0.03, 0.0, 0.53], n: [-15, 0, 0] }, 'Lower')],
  'Sit back and down between your heels', 'Knees track over your toes', 'Drive the floor away to stand');
x('goblet-squat', 'Goblet squat', 'squat', 'quads glutes', 'abs hamstrings', 'str hiit', { db: 'goblet', load: 35 }, [pose(SQTOP, 1.2, GOBLET, 'Drive up'), pose(SQUAT, 1.8, { ...GOBLET, r: [30, 0, 0], p: [0, 0.45, -0.2] }, 'Lower')],
  'Hold the weight tight to your chest', 'Elbows travel inside your knees', 'Chest stays tall the whole way');
x('front-squat', 'Dumbbell front squat', 'squat', 'quads glutes', 'abs shoulders', 'str', { db: 'two', load: 30, lv: 2 }, [pose(SQTOP, 1.2, RACK, 'Drive up'), pose(SQUAT, 1.8, { ...RACK, r: [30, 0, 0], p: [0, 0.45, -0.2] }, 'Lower')],
  'Rest the dumbbells on your shoulders', 'Elbows high, ribs down', 'Push through your whole foot');
x('sumo-squat', 'Sumo squat', 'squat', 'glutes quads', 'hamstrings', 'str hiit', { db: 'swing', load: 40 }, [pose(STAND, 1.2, { f: [0.34, 0.07, 0, 0, 38], p: [0, 0.84, 0], h: ['s', -0.15, -0.52, 0.12] }, 'Squeeze up'), pose(STAND, 1.6, { f: [0.34, 0.07, 0, 0, 38], p: [0, 0.5, -0.06], r: [16, 0, 0], h: ['s', -0.15, -0.5, 0.1] }, 'Lower')],
  'Take a wide stance with toes out', 'Push your knees out as you sink', 'Squeeze your glutes at the top');
x('jump-squat', 'Jump squat', 'squat', 'quads glutes', 'calves', 'hiit pow cardio', { im: 1, lv: 2 }, [
  pose(SQUAT, 0.55, { p: [0, 0.55, -0.2], h: ['s', 0.06, -0.4, -0.3] }, 'Load'), pose(STAND, 0.28, { p: [0, 0.94, 0], f: [0.15, 0.13, 0, 35, 10], ease: 'in' }, 'Explode'),
  pose(STAND, 0.22, { p: [0, 1.14, 0], f: [0.14, 0.33, 0, 45, 6], h: ['s', 0.1, -0.5, 0.12], ease: 'out' }, 'Float'), pose(STAND, 0.22, { p: [0, 0.92, 0], f: [0.16, 0.1, 0, 20, 14], ease: 'in' }, 'Land soft')],
  'Swing your arms to drive the jump', 'Land quietly with soft knees', 'Reset your chest before each jump');
x('squat-pulse', 'Squat pulse', 'squat', 'quads glutes', '', 'hiit', {}, [pose(SQUAT, 0.5, { p: [0, 0.57, -0.2], r: [32, 0, 0], h: CLASP }, 'Up a little'), pose(SQUAT, 0.5, { p: [0, 0.47, -0.22], r: [34, 0, 0], h: CLASP }, 'Down')],
  'Stay low and move a few inches', 'Keep your weight in your heels', 'Keep your chest lifted');
x('squat-press', 'Dumbbell thruster', 'full', 'quads shoulders glutes', 'triceps abs', 'str hiit', { db: 'two', load: 20, lv: 2 }, [
  pose(SQTOP, 0.7, RACK, 'To shoulders'), pose(SQUAT, 1.1, { ...RACK, r: [30, 0, 0], p: [0, 0.46, -0.2] }, 'Lower'), pose(SQTOP, 0.6, { ...RACK, ease: 'in' }, 'Drive'), pose(SQTOP, 0.5, { h: OVER, e: EL_UP, a: [-1, 0, 0], ease: 'out' }, 'Press')],
  'Use your legs to launch the press', 'Finish with your arms by your ears', 'Lower the weights before you squat');
x('squat-calf', 'Squat to calf raise', 'squat', 'quads calves', 'glutes', 'hiit warm', {}, [pose(SQTOP, 0.6, { p: [0, 0.98, 0.03], f: [0.17, 0.145, 0, 38, 18], h: ['c', 0, 0.5, 0.15] }, 'Rise tall'), pose(SQUAT, 1.1, { h: ['s', 0.02, -0.4, 0.3] }, 'Lower')],
  'Sit into a full squat', 'Rise right up onto your toes', 'Pause at the top for balance');
x('wall-sit', 'Squat hold', 'squat', 'quads', 'glutes abs', 'hiit str', { hold: 1 }, breathe(pose(SQUAT, 1, { h: CLASP, p: [0, 0.48, -0.2], r: [28, 0, 0], n: [-14, 0, 0] })),
  'Sink until your thighs are nearly level', 'Press your knees out', 'Breathe and keep your chest up');
x('squat-jack', 'Squat jack', 'cardio', 'quads', 'calves glutes', 'cardio hiit', { im: 1, lv: 2, cam: 18 }, [
  pose(ATH, 0.22, { p: [0, 0.8, -0.1], f: [0.08, 0.07, 0, 0, 5], h: CLASP, ease: 'in' }, 'In'), pose(ATH, 0.2, { p: [0, 0.8, -0.1], f: [0.2, 0.14, 0, 20, 12], h: CLASP, ease: 'out' }, 'Hop'),
  pose(SQUAT, 0.26, { p: [0, 0.6, -0.2], f: [0.3, 0.07, 0, 0, 25], h: CLASP, ease: 'in' }, 'Out'), pose(ATH, 0.24, { p: [0, 0.8, -0.1], f: [0.2, 0.14, 0, 20, 12], h: CLASP, ease: 'out' }, 'Hop')],
  'Stay low the entire time', 'Jump your feet out and in', 'Land on the balls of your feet');

/* ---------- Lunge ---------- */
const stepBack = pose(STAND, 0.8, { h: HIPS, e: [1, -0.2, -0.6] }, 'Drive up');
x('reverse-lunge', 'Reverse lunge', 'lunge', 'quads glutes', 'hamstrings', 'hiit warm', { rpc: 2, cam: 55 }, alt(stepBack, pose(LUNGE, 1, { h: HIPS, e: [1, -0.2, -0.6] }, 'Step back')),
  'Step back and drop your knee', 'Keep your front heel planted', 'Push through the front foot');
x('db-reverse-lunge', 'Dumbbell reverse lunge', 'lunge', 'quads glutes', 'hamstrings', 'str hiit', { rpc: 2, db: 'two', load: 25, cam: 55 }, alt(pose(STAND, 1.1, HANG, 'Drive up'), pose(LUNGE, 1.4, HANG, 'Step back')),
  'Let the dumbbells hang by your sides', 'Lower until your back knee nearly touches', 'Stand up through the front heel');
x('forward-lunge', 'Forward lunge', 'lunge', 'quads glutes', 'hamstrings', 'hiit', { rpc: 2, cam: 55 }, alt(stepBack, pose(LUNGE, 1, { p: [0, 0.48, 0.3], fl: [0.1, 0.07, 0.7, 0, 4], fr: [-0.1, 0.16, -0.1, 62, -4], h: HIPS, e: [1, -0.2, -0.6] }, 'Step out')),
  'Take a long step forward', 'Front knee stays over your ankle', 'Push back to standing in one move');
x('split-squat', 'Split squat', 'lunge', 'quads glutes', 'hamstrings', 'str hiit', { each: 1, db: 'two', load: 25, cam: 60 }, [pose(SPLIT, 1.1, HANG, 'Drive up'), pose(LUNGE, 1.6, HANG, 'Lower')],
  'Keep your feet still throughout', 'Drop straight down, not forward', 'Most of your weight stays in front');
x('bulgarian', 'Bulgarian split squat', 'lunge', 'quads glutes', 'hamstrings', 'str', { each: 1, db: 'two', load: 20, lv: 3, seat: 'bench chair stool', bench: [-0.1, -0.66, 90], cam: 60 }, [
  pose(SPLIT, 1.2, { ...HANG, p: [0, 0.82, -0.02], r: [10, 0, 0], fl: [0.1, 0.07, 0.25, 0, 4], fr: [-0.1, 0.52, -0.62, 165, 0] }, 'Drive up'),
  pose(SPLIT, 1.8, { ...HANG, p: [0, 0.5, -0.06], r: [20, 0, 0], fl: [0.1, 0.07, 0.25, 0, 4], fr: [-0.1, 0.52, -0.62, 165, 0], kr: [0, -1, 0.3] }, 'Lower')],
  'Rest your back foot on the bench', 'Lean forward slightly to load the glute', 'Control the way down');
x('lateral-lunge', 'Lateral lunge', 'lunge', 'glutes quads', 'hamstrings', 'hiit warm str', { rpc: 2, cam: 14 }, alt(pose(STAND, 0.9, { h: CLASP }, 'Push back'), pose(STAND, 1.1, { p: [0.36, 0.52, -0.2], r: [36, 0, 0], n: [-15, 0, 0], h: CLASP, fl: [0.5, 0.07, 0.02, 0, 10], fr: [-0.1, 0.07, 0, 0, -5], kr: [0, 0.3, 1] }, 'Step wide')),
  'Step wide and sit into that hip', 'Keep the other leg straight', 'Push hard off the floor to return');
x('curtsy-lunge', 'Curtsy lunge', 'lunge', 'glutes quads', 'hamstrings', 'hiit str', { rpc: 2, cam: 20 }, alt(pose(STAND, 0.9, { h: CLASP }, 'Drive up'), pose(LUNGE, 1.1, { p: [0.05, 0.5, -0.06], h: CLASP, fl: [0.12, 0.07, 0.18, 0, 12], fr: [0.26, 0.15, -0.4, 60, -10], kr: [-0.3, -0.4, 1] }, 'Cross behind')),
  'Step behind and across', 'Keep your hips facing forward', 'Drive up through the front heel');
x('jump-lunge', 'Jump lunge', 'lunge', 'quads glutes', 'calves hamstrings', 'hiit pow cardio', { rpc: 2, im: 1, lv: 3, cam: 60 }, alt(
  pose(LUNGE, 0.45, { p: [0, 0.52, -0.08], hl: ['s', 0.06, -0.38, -0.22], hr: ['c', -0.02, -0.25, 0.28], e: [0.2, -0.6, -0.8] }, 'Land soft'),
  pose(SPLIT, 0.35, { p: [0, 1.02, -0.05], fl: [0.1, 0.26, 0, 35, 4], fr: [-0.1, 0.26, -0.1, 45, -4], ease: 'out' }, 'Switch')),
  'Explode up and switch legs in the air', 'Land with both knees bent', 'Swing the opposite arm forward');
x('step-up', 'Bench step-up', 'lunge', 'quads glutes', 'calves hamstrings', 'str hiit', { each: 1, seat: 'bench chair', bench: [0, 0.42, 90], db: 'two', load: 20, cam: 60 }, [
  pose(STAND, 1.2, { ...HANG, p: [0, 0.9, -0.05], fl: [0.1, 0.5, 0.38, 0, 4], fr: [-0.1, 0.07, -0.08, 0, -4], kl: [0, 0.4, 1] }, 'Lower'),
  pose(STAND, 0.6, { ...HANG, p: [0, 1.12, 0.26], r: [14, 0, 0], fl: [0.1, 0.5, 0.38, 0, 4], fr: [-0.1, 0.42, -0.02, 40, -4], ease: 'in' }, 'Step up'),
  pose(STAND, 0.6, { ...HANG, p: [0, 1.34, 0.38], fl: [0.1, 0.5, 0.38, 0, 4], fr: [-0.1, 0.5, 0.38, 0, -4], ease: 'out' }, 'Stand tall')],
  'Put your whole foot on the bench', 'Drive through the top leg only', 'Step down slowly');

/* ---------- Hinge ---------- */
x('rdl', 'Romanian deadlift', 'hinge', 'hamstrings glutes', 'lowerback back', 'str', { db: 'two', load: 40, cam: 118 }, [pose(STAND, 1.2, { h: ['s', -0.03, -0.52, 0.12], a: [-1, 0, 0] }, 'Hips through'), pose(HINGE, 2, { h: ['s', -0.03, -0.51, -0.1], a: [-1, 0, 0] }, 'Hinge')],
  'Push your hips straight back', 'Slide the weights down your legs', 'Stop when your hamstrings feel tight');
x('deadlift', 'Dumbbell deadlift', 'hinge', 'glutes hamstrings', 'back quads lowerback', 'str', { db: 'two', load: 45, cam: 60 }, [pose(STAND, 1.1, { h: ['s', 0.02, -0.53, 0.08], a: [-0.6, 0, 0.8] }, 'Stand up'), pose(HINGE, 1.7, { p: [0, 0.6, -0.27], r: [58, 0, 0], h: ['s', 0.02, -0.53, -0.02], a: [-0.6, 0, 0.8] }, 'Lower')],
  'Brace before you pull', 'Keep the weights close to your shins', 'Stand tall without leaning back');
x('sl-rdl', 'Single-leg deadlift', 'hinge', 'hamstrings glutes', 'lowerback abs', 'str hiit', { db: 'two', load: 20, lv: 2, each: 1, cam: 112 }, [pose(STAND, 1.2, { h: ['s', -0.02, -0.52, 0.1], a: [-1, 0, 0], fr: [-0.1, 0.12, -0.12, 30, 0] }, 'Stand tall'), pose(HINGE, 1.8, { p: [0.04, 0.88, -0.05], r: [78, 0, 0], h: ['s', -0.03, -0.53, -0.04], a: [-1, 0, 0], fr: [-0.1, 0.84, -0.88, 90, 0], kr: [0, -1, 0] }, 'Hinge')],
  'Reach your back heel to the wall', 'Keep your hips square to the floor', 'Soft bend in the standing knee');
const swingDown = pose(HINGE, 0.75, { p: [0, 0.76, -0.26], r: [66, 0, 0], n: [-20, 0, 0], f: [0.2, 0.07, 0, 0, 14], h: ['s', -0.15, -0.38, -0.32], a: [-1, 0, 0] }, 'Hike back');
x('swing', 'Dumbbell swing', 'hinge', 'glutes hamstrings', 'lowerback shoulders abs', 'hiit pow cardio', { db: 'swing', load: 30, lv: 2, cam: 112 }, [pose(STAND, 0.6, { f: [0.2, 0.07, 0, 0, 14], p: [0, 0.905, 0.02], h: ['s', -0.15, -0.04, 0.51], a: [0, 1, 0.1], ease: 'out' }, 'Snap hips'), { ...swingDown, ease: 'in' }],
  'Snap your hips to float the weight', 'Arms are just ropes', 'Hinge, do not squat');
x('glute-bridge', 'Glute bridge', 'hinge', 'glutes', 'hamstrings abs', 'hiit warm core', { cam: 100 }, [pose(SUP, 0.9, {}, 'Lower'), pose(SUP, 0.9, { p: [0, 0.37, -0.09], r: [-122, 0, 0], n: [26, 0, 0] }, 'Squeeze up')],
  'Press through your heels', 'Squeeze your glutes at the top', 'Keep your ribs down');
x('sl-bridge', 'Single-leg bridge', 'hinge', 'glutes', 'hamstrings abs', 'hiit core', { each: 1, lv: 2, cam: 100 }, [pose(SUP, 1, { fr: [-0.09, 0.62, 0.55, -50, 0], fl: [0.08, 0.07, 0.4] }, 'Lower'), pose(SUP, 1, { p: [0, 0.36, -0.09], r: [-122, 0, 0], n: [26, 0, 0], fl: [0.08, 0.07, 0.4], fr: [-0.09, 0.82, 0.58, -50, 0] }, 'Squeeze up')],
  'Keep both thighs level', 'Drive through the planted heel', 'Do not let your hips tip');
x('hip-thrust', 'Dumbbell hip thrust', 'hinge', 'glutes', 'hamstrings', 'str', { db: 'goblet', load: 50, lv: 2, bench: [0, -0.62, 90], cam: 96 }, [
  pose(SUP, 1.1, { p: [0, 0.17, -0.08], r: [-50, 0, 0], f: [0.15, 0.07, 0.36, 0, 8], h: ['w', 0.12, 0.41, 0.0], e: [1, 0.1, -0.2], a: [0, 0.3, -1] }, 'Lower'),
  pose(SUP, 1.3, { p: [0, 0.5, -0.05], r: [-90, 0, 0], n: [30, 0, 0], f: [0.15, 0.07, 0.36, 0, 8], h: ['w', 0.12, 0.72, -0.02], e: [1, 0.1, -0.2], a: [0, 0.1, -1] }, 'Drive hips')],
  'Rest your upper back on the bench', 'Hold the weight on your hips', 'Finish with your shins vertical');
x('good-morning', 'Good morning', 'hinge', 'hamstrings', 'lowerback glutes', 'warm mob', { cam: 115 }, [pose(STAND, 1, { ...NAPE }, 'Stand tall'), pose(HINGE, 1.4, { r: [70, 0, 0], ...NAPE }, 'Hinge')],
  'Hands lightly behind your head', 'Push your hips back', 'Keep a long, flat back');

/* ---------- Push ---------- */
x('pushup', 'Push-up', 'push', 'chest triceps', 'shoulders abs', 'str hiit', { lv: 2, cam: 62 }, [pose(PLANK, 0.8, {}, 'Press'), pose(PUSHLOW, 1.1, {}, 'Lower')],
  'Move your whole body as one piece', 'Elbows at about 45 degrees', 'Bring your chest close to the floor');
const kp = pose(PLANK, 1, { p: [0, 0.35, -0.06], r: [62, 0, 0], h: ['w', 0.2, 0.045, 0.42], f: [0.1, 0.27, -0.73, 125, 0], k: [0, -1, -0.1] });
x('knee-pushup', 'Knee push-up', 'push', 'chest triceps', 'shoulders', 'str hiit', { cam: 62 }, [pose(kp, 0.8, {}, 'Press'), pose(kp, 1.1, { p: [0, 0.19, 0.03], r: [84, 0, 0], e: [0.8, -0.6, -0.5] }, 'Lower')],
  'Make a straight line from knees to head', 'Lower your chest between your hands', 'Press the floor away');
x('incline-pushup', 'Incline push-up', 'push', 'chest triceps', 'shoulders', 'str hiit', { seat: 'bench chair', bench: [0, 0.5, 90], cam: 62 }, [
  pose(PLANK, 0.8, { p: [0, 0.68, 0.08], r: [47, 0, 0], h: ['w', 0.2, 0.475, 0.5], f: [0.09, 0.12, -0.55, 50, 0] }, 'Press'), pose(PLANK, 1.1, { p: [0, 0.5, 0.14], r: [62, 0, 0], h: ['w', 0.2, 0.475, 0.5], f: [0.09, 0.13, -0.61, 56, 0], e: [0.8, -0.6, -0.5] }, 'Lower')],
  'Hands on the edge of the bench', 'Keep your hips in line', 'Touch your chest to the edge');
x('diamond-pushup', 'Close-grip push-up', 'push', 'triceps chest', 'shoulders abs', 'str hiit', { lv: 3, cam: 62 }, [pose(PLANK, 0.9, { h: ['w', 0.08, 0.045, 0.52] }, 'Press'), pose(PUSHLOW, 1.2, { h: ['w', 0.08, 0.045, 0.5], e: [0.35, -1, -0.5] }, 'Lower')],
  'Hands together under your chest', 'Elbows brush your ribs', 'Keep your core tight');
x('pike-pushup', 'Pike push-up', 'press', 'shoulders triceps', 'chest', 'str hiit', { lv: 3, cam: 75 }, [
  pose(PLANK, 0.9, { p: [0, 0.86, -0.16], r: [128, 0, 0], f: [0.12, 0.13, -0.56, 45, 0], h: ['w', 0.22, 0.045, 0.42] }, 'Press'), pose(PLANK, 1.2, { p: [0, 0.8, -0.12], r: [146, 0, 0], f: [0.12, 0.13, -0.56, 45, 0], h: ['w', 0.24, 0.045, 0.42], e: [0.7, -0.2, 0.7] }, 'Lower')],
  'Lift your hips high', 'Lower your head between your hands', 'Press straight back up');
x('floor-press', 'Dumbbell floor press', 'push', 'chest triceps', 'shoulders', 'str', { db: 'two', load: 35, cam: 50 }, [pose(SUP, 1.1, { h: ['c', 0.02, -0.04, 0.53], e: [0.7, -0.5, -0.5], a: [-1, 0, 0] }, 'Press'), pose(SUP, 1.6, { h: ['c', 0.2, -0.17, 0.24], e: [0.6, -0.4, -1], a: [-1, 0, 0] }, 'Lower')],
  'Pull your shoulder blades together', 'Elbows touch down softly', 'Press up and slightly in');
x('bench-press', 'Dumbbell bench press', 'push', 'chest triceps', 'shoulders', 'str', { db: 'two', load: 40, bench: [0, -0.36, 0], cam: 50 }, [pose(BENCHSUP, 1.1, {}, 'Press'), pose(BENCHSUP, 1.8, { h: ['c', 0.2, -0.17, 0.12], e: [0.6, -0.5, -1] }, 'Lower')],
  'Plant your feet and squeeze your back', 'Lower to chest height', 'Press without banging the weights');
x('chest-fly', 'Dumbbell chest fly', 'push', 'chest', 'shoulders', 'str', { db: 'two', load: 20, lv: 2, bench: [0, -0.36, 0], cam: 40 }, [pose(BENCHSUP, 1.3, { h: ['c', -0.08, -0.02, 0.5], e: [1, 0, -0.3], a: [0, 0, -1] }, 'Hug'), pose(BENCHSUP, 1.9, { h: ['c', 0.46, -0.03, 0.08], e: [0.2, -0.1, -1], a: [0, 0, -1] }, 'Open')],
  'Keep a soft bend in your elbows', 'Open until you feel a stretch', 'Hug a big tree on the way up');
x('squeeze-press', 'Squeeze press', 'push', 'chest triceps', 'shoulders', 'str', { db: 'two', load: 25, lv: 2, cam: 50 }, [pose(SUP, 1.2, { h: ['c', -0.13, -0.05, 0.5], e: [0.8, -0.6, -0.3], a: [0, 0, -1] }, 'Press'), pose(SUP, 1.7, { h: ['c', -0.13, -0.12, 0.2], e: [1, -0.6, -0.5], a: [0, 0, -1] }, 'Lower')],
  'Press the dumbbells into each other', 'Keep squeezing the whole time', 'Move slowly and stay tight');
x('bench-dip', 'Bench dip', 'arms', 'triceps', 'chest shoulders', 'str hiit', { seat: 'bench chair', bench: [0, -0.34, 90], cam: 65 }, [
  pose(SIT, 0.9, { p: [0, 0.5, 0.0], r: [-4, 0, 0], s: [0, 0, 0], f: [0.12, 0.07, 0.5, 0, 0], h: ['w', 0.24, 0.475, -0.24], e: [0.2, 0, -1], flat: 1 }, 'Press up'),
  pose(SIT, 1.2, { p: [0, 0.28, 0.04], r: [-6, 0, 0], s: [0, 0, 0], f: [0.12, 0.07, 0.5, 0, 0], h: ['w', 0.24, 0.475, -0.24], e: [0.2, 0.2, -1], flat: 1 }, 'Lower')],
  'Hands beside your hips on the bench', 'Elbows point straight back', 'Keep your back close to the bench');

/* ---------- Overhead press and shoulders ---------- */
const PB: Hand = ['c', 0.1, 0.07, 0.07];
x('shoulder-press', 'Overhead press', 'press', 'shoulders triceps', 'abs', 'str', { db: 'two', load: 25, cam: 25 }, [pose(STAND, 1.1, { h: OVER, e: EL_UP, a: [-1, 0, 0] }, 'Press'), pose(STAND, 1.6, { h: PB, e: [0.6, -1, 0.1], a: [-1, 0, 0] }, 'Lower')],
  'Squeeze your glutes and brace', 'Press up until your arms are straight', 'Do not lean back');
x('push-press', 'Push press', 'press', 'shoulders triceps quads', 'glutes', 'str hiit pow', { db: 'two', load: 30, lv: 2, cam: 30 }, [
  pose(STAND, 0.9, { ...RACK }, 'Lower'), pose(STAND, 0.45, { ...RACK, p: [0, 0.78, -0.05], r: [6, 0, 0] }, 'Dip'), pose(STAND, 0.55, { h: OVER, e: EL_UP, a: [-1, 0, 0], ease: 'out' }, 'Drive')],
  'Dip a few inches with your knees', 'Drive up fast from the legs', 'Lock out overhead');
x('arnold-press', 'Arnold press', 'press', 'shoulders triceps', '', 'str', { db: 'two', load: 20, lv: 2, cam: 25 }, [pose(STAND, 1.6, { h: ['c', -0.07, -0.02, 0.2], e: [0.2, -1, 0.3], a: [1, 0, 0] }, 'Lower and turn'), pose(STAND, 0.7, { h: PB, e: [0.8, -0.8, 0.1], a: [0, 0, -1], ease: 'in' }, 'Open'), pose(STAND, 0.8, { h: OVER, e: EL_UP, a: [-1, 0, 0], ease: 'out' }, 'Press')],
  'Start with your palms facing you', 'Open wide, then press', 'Reverse the path on the way down');
x('lateral-raise', 'Lateral raise', 'press', 'shoulders', '', 'str', { db: 'two', load: 12, cam: 18 }, [pose(STAND, 1.5, { h: ['c', 0.08, -0.52, 0.06] }, 'Lower'), pose(STAND, 1.1, { h: ['c', 0.51, -0.02, 0.1], e: [0, 0.2, -1] }, 'Raise')],
  'Lead with your elbows', 'Stop at shoulder height', 'Lower slowly, no swinging');
x('front-raise', 'Front raise', 'press', 'shoulders', 'chest', 'str', { db: 'two', load: 12, cam: 50 }, [pose(STAND, 1.5, { h: ['c', -0.02, -0.52, 0.1], a: [-1, 0, 0] }, 'Lower'), pose(STAND, 1.1, { h: ['c', -0.02, 0.0, 0.53], a: [-1, 0, 0], e: [0.8, -0.6, 0] }, 'Raise')],
  'Raise the weights to eye level', 'Keep your ribs down', 'Control the way down');
x('high-pull', 'Dumbbell high pull', 'full', 'shoulders back', 'glutes hamstrings', 'hiit pow str', { db: 'two', load: 20, lv: 2, cam: 35 }, [
  pose(HINGE, 0.9, { p: [0, 0.74, -0.2], r: [48, 0, 0], h: ['s', -0.02, -0.52, 0.04], a: [-1, 0, 0] }, 'Lower'), pose(STAND, 0.7, { p: [0, 0.95, 0.02], f: [0.1, 0.115, 0, 24, 8], h: ['c', 0.12, -0.07, 0.16], e: [1, 0.5, -0.1], a: [-1, 0, 0], ease: 'out' }, 'Pull')],
  'Jump the weight up with your hips', 'Elbows finish higher than your hands', 'Guide the weights back down');

/* ---------- Pull ---------- */
const rowDown: Hand = ['s', 0.0, -0.52, 0.02];
x('row', 'Bent-over row', 'pull', 'back', 'biceps lowerback', 'str hiit', { db: 'two', load: 35, cam: 58 }, [pose(BENT, 1.5, { h: rowDown }, 'Lower'), pose(BENT, 1.1, { h: ['c', 0.05, -0.27, 0.1], e: [0.25, -0.4, -1] }, 'Row')],
  'Hinge until your chest faces the floor', 'Pull your elbows to your back pockets', 'Pause and squeeze at the top');
x('one-arm-row', 'One-arm row', 'pull', 'back', 'biceps abs', 'str', { db: 'one', load: 45, each: 1, seat: 'bench chair stool', bench: [-0.2, 0.42, 0], cam: 48 }, [
  pose(BENT, 1.5, { p: [0, 0.78, -0.3], r: [66, 0, 0], fl: [0.14, 0.07, 0.0, 0, 5], fr: [-0.12, 0.13, -0.5, 40, 0], hl: rowDown, hr: ['w', -0.2, 0.475, 0.2], er: [-0.4, -0.6, -0.4] }, 'Lower'),
  pose(BENT, 1.1, { p: [0, 0.78, -0.3], r: [66, 0, 0], s: [0, 8, 0], fl: [0.14, 0.07, 0.0, 0, 5], fr: [-0.12, 0.13, -0.5, 40, 0], hl: ['c', 0.03, -0.27, 0.1], hr: ['w', -0.2, 0.475, 0.2], el: [0.2, -0.4, -1], er: [-0.4, -0.6, -0.4] }, 'Row')],
  'Support yourself with your free hand', 'Pull the weight to your hip', 'Keep your shoulders level');
x('rear-fly', 'Rear delt fly', 'pull', 'back shoulders', '', 'str', { db: 'two', load: 12, lv: 2, cam: 28 }, [pose(BENT, 1.5, { r: [68, 0, 0], h: ['s', -0.05, -0.5, 0.02] }, 'Lower'), pose(BENT, 1.1, { r: [68, 0, 0], h: ['c', 0.5, 0.0, 0.05], e: [0.1, -0.1, -1] }, 'Open wide')],
  'Keep a soft bend in your elbows', 'Open your arms like wings', 'Squeeze between your shoulder blades');
x('renegade-row', 'Renegade row', 'pull', 'back abs', 'biceps shoulders obliques', 'str hiit', { rpc: 2, db: 'two', load: 20, lv: 3, cam: 48 }, alt(
  pose(PLANK, 0.8, { flat: 0, p: [0, 0.48, 0.03], r: [66, 0, 0], h: ['w', 0.17, 0.13, 0.52], f: [0.2, 0.13, -0.74, 60, 0] }, 'Down'),
  pose(PLANK, 0.9, { flat: 0, p: [0, 0.48, 0.03], r: [66, 0, 0], h: ['w', 0.17, 0.13, 0.52], hl: ['c', 0.03, -0.26, 0.12], el: [0.2, -0.4, -1], f: [0.2, 0.13, -0.74, 60, 0] }, 'Row')),
  'Set your feet wide for balance', 'Row without twisting your hips', 'Push the floor away with the other arm');
x('pullover', 'Dumbbell pullover', 'pull', 'back chest', 'triceps abs', 'str', { db: 'goblet', load: 30, lv: 2, cam: 70 }, [pose(SUP, 1.3, { h: ['c', -0.13, 0.02, 0.5], e: [1, -0.2, 0], a: [0, 0, -1] }, 'Pull over'), pose(SUP, 1.9, { h: ['c', -0.13, 0.49, 0.08], e: [1, 0, 0.3], a: [0, 1, 0] }, 'Reach back')],
  'Keep a slight bend in your elbows', 'Reach back until your lats stretch', 'Keep your ribs down');
x('shrug', 'Dumbbell shrug', 'pull', 'back', 'shoulders', 'str', { db: 'two', load: 45, cam: 20 }, [pose(STAND, 1, HANG, 'Lower'), pose(STAND, 0.9, { h: ['s', 0.09, -0.46, 0.02], a: [0, 0, 1], lift: 26, n: [-4, 0, 0] }, 'Shrug')],
  'Lift your shoulders to your ears', 'Pause for a beat at the top', 'Do not roll your shoulders');
const PRONE = pose(null, 1, { p: [0, 0.1, 0], r: [90, 0, 0], n: [-10, 0, 0], f: [0.08, 0.1, -0.85, 155, 0], h: ['c', 0.02, 0.53, 0.04], e: [1, 0, 0.2], k: [0, -1, 0], a: [0, 1, 0] });
x('superman', 'Superman', 'core', 'lowerback', 'glutes back', 'core hiit warm', { cam: 70 }, [pose(PRONE, 1, {}, 'Lower'), pose(PRONE, 1, { r: [84, 0, 0], s: [-26, 0, 0], h: ['c', 0.02, 0.52, 0.06], f: [0.1, 0.24, -0.83, 150, 0] }, 'Lift')],
  'Lift your arms and legs together', 'Look at the floor, not forward', 'Hold for a beat at the top');
x('snow-angel', 'Reverse snow angel', 'pull', 'back', 'lowerback shoulders', 'core hiit', { lv: 2, cam: 40 }, [pose(PRONE, 1.4, { s: [-16, 0, 0], h: ['c', 0.04, 0.52, 0.0] }, 'Reach'), pose(PRONE, 0.9, { s: [-16, 0, 0], h: ['c', 0.53, 0, -0.02], ease: 'in' }, 'Sweep'), pose(PRONE, 0.9, { s: [-16, 0, 0], h: ['c', 0.08, -0.52, -0.05], ease: 'out' }, 'To hips'), pose(PRONE, 0.9, { s: [-16, 0, 0], h: ['c', 0.53, 0, -0.02], ease: 'in' }, 'Sweep')],
  'Hover your hands off the floor', 'Sweep in a wide arc', 'Keep your neck long');

/* ---------- Arms ---------- */
const curlTop: Hand = ['c', 0.03, -0.08, 0.16];
x('curl', 'Biceps curl', 'arms', 'biceps', '', 'str', { db: 'two', load: 22, cam: 40 }, [pose(STAND, 1.6, { h: ['c', 0.05, -0.53, 0.05], a: [1, 0, 0] }, 'Lower'), pose(STAND, 1.1, { h: curlTop, e: [0.05, -1, -0.2], a: [1, 0, 0] }, 'Curl')],
  'Pin your elbows to your sides', 'Turn your palms up', 'Lower all the way down');
x('hammer-curl', 'Hammer curl', 'arms', 'biceps', '', 'str', { db: 'two', load: 25, cam: 45 }, [pose(STAND, 1.6, { h: ['c', 0.05, -0.53, 0.05] }, 'Lower'), pose(STAND, 1.1, { h: curlTop, e: [0.05, -1, -0.2], a: [0, 0.6, -1] }, 'Curl')],
  'Thumbs up the whole way', 'Keep your elbows still', 'Do not swing your hips');
x('triceps-ext', 'Overhead triceps extension', 'arms', 'triceps', '', 'str', { db: 'goblet', load: 25, cam: 95 }, [pose(STAND, 1, { h: ['c', -0.15, 0.5, 0.06], e: [0.5, 0.3, 1], a: [0, -1, 0.1] }, 'Extend'), pose(STAND, 1.6, { h: ['c', -0.15, 0.17, -0.12], e: [0.4, 1, 0.6], a: [0, -0.3, -1] }, 'Lower')],
  'Hold one weight with both hands', 'Keep your elbows by your ears', 'Only your forearms move');
x('kickback', 'Triceps kickback', 'arms', 'triceps', 'back', 'str', { db: 'two', load: 12, cam: 62 }, [pose(BENT, 1.2, { h: ['c', 0.02, -0.24, 0.17], e: [0.1, -0.6, -1] }, 'Bend'), pose(BENT, 1, { h: ['c', 0.04, -0.49, -0.17], e: [0.1, 0.2, -1] }, 'Extend')],
  'Lift your elbows high and fix them', 'Straighten your arms fully', 'Squeeze for a beat');
x('skull-crusher', 'Skull crusher', 'arms', 'triceps', '', 'str', { db: 'two', load: 18, lv: 2, cam: 65 }, [pose(SUP, 1, { h: ['c', -0.02, 0.03, 0.53], e: [0.2, 0.6, 0.6] }, 'Extend'), pose(SUP, 1.7, { h: ['c', -0.02, 0.24, 0.2], e: [0.15, -0.2, 1], a: [0, 1, 0] }, 'Lower')],
  'Upper arms stay still', 'Lower the weights beside your head', 'Press back up to straight arms');
x('curl-press', 'Curl to press', 'arms', 'biceps shoulders', 'triceps', 'str hiit', { db: 'two', load: 18, cam: 32 }, [pose(STAND, 1, { h: ['c', 0.05, -0.53, 0.05], a: [0.7, 0, 0.7] }, 'Lower'), pose(STAND, 0.8, { h: curlTop, e: [0.05, -1, -0.2], a: [1, 0, 0] }, 'Curl'), pose(STAND, 0.8, { h: OVER, e: EL_UP, a: [-1, 0, 0] }, 'Press'), pose(STAND, 0.8, { h: curlTop, e: [0.05, -1, -0.2], a: [1, 0, 0] }, 'To shoulders')],
  'Curl first, then press', 'Brace before the weights go up', 'Reverse it slowly');

/* ---------- Full body ---------- */
x('clean-press', 'Clean and press', 'full', 'glutes shoulders back', 'quads triceps', 'str hiit pow', { db: 'two', load: 25, lv: 2, cam: 40 }, [
  pose(HINGE, 1, { p: [0, 0.6, -0.26], r: [56, 0, 0], h: ['s', 0.03, -0.52, 0], a: [-0.5, 0, 0.8] }, 'Lower'), pose(STAND, 0.7, { ...RACK }, 'Clean'), pose(STAND, 0.7, { h: OVER, e: EL_UP, a: [-1, 0, 0] }, 'Press'), pose(STAND, 0.7, { ...RACK }, 'To shoulders')],
  'Drive with your legs to clean the weight', 'Pause at the shoulders, then press', 'Hinge to set the weights down');
x('snatch', 'One-arm snatch', 'full', 'glutes shoulders back', 'hamstrings', 'hiit pow str', { db: 'one', load: 25, lv: 3, each: 1, cam: 40 }, [
  pose(HINGE, 1, { p: [0, 0.58, -0.26], r: [58, 0, 0], f: [0.2, 0.07, 0, 0, 14], hl: ['s', -0.16, -0.52, 0.02], al: [-1, 0, 0], hr: ['s', -0.16, -0.46, -0.1] }, 'Lower'),
  pose(STAND, 0.45, { p: [0, 0.95, 0.02], f: [0.2, 0.12, 0, 24, 14], hl: ['c', 0.06, -0.05, 0.18], el: [1, 0.5, 0], al: [-1, 0, 0], ease: 'in' }, 'Pull'), pose(STAND, 0.4, { f: [0.2, 0.07, 0, 0, 14], p: [0, 0.88, -0.02], hl: OVER, el: EL_UP, al: [-1, 0, 0], ease: 'out' }, 'Punch up')],
  'Pull the weight straight up your body', 'Punch your hand to the ceiling', 'Lower under control');
const bPlank = pose(PLANK, 0.4, {}, 'Plank');
const crouch = pose(SQUAT, 0.4, { p: [0, 0.38, -0.2], r: [84, 0, 0], n: [-20, 0, 0], h: ['w', 0.19, 0.045, 0.4], f: [0.14, 0.12, 0, 30, 10], flat: 1 }, 'Hands down');
const airborne = pose(STAND, 0.32, { p: [0, 1.12, 0.02], f: [0.12, 0.3, 0, 45, 6], h: OVER, e: EL_UP, ease: 'out', flat: 0 }, 'Jump');
x('burpee', 'Burpee', 'full', 'quads chest', 'shoulders abs calves', 'hiit cardio', { im: 1, lv: 2, cam: 55 }, [airborne, pose(STAND, 0.25, { p: [0, 0.88, -0.02], ease: 'in' }, 'Land'), crouch, bPlank, pose(PUSHLOW, 0.45, {}, 'Chest down'), pose(PLANK, 0.45, {}, 'Press'), pose(crouch, 0.4, {}, 'Feet in')],
  'Jump or step your feet back', 'Lower your chest to the floor', 'Finish with a jump and reach');
x('squat-thrust', 'Squat thrust', 'full', 'quads abs', 'shoulders', 'hiit cardio', { lv: 1, cam: 55 }, [pose(STAND, 0.6, {}, 'Stand'), pose(crouch, 0.6, {}, 'Hands down'), pose(bPlank, 0.5, {}, 'Feet back'), pose(crouch, 0.5, {}, 'Feet in')],
  'Hands flat on the floor', 'Step or hop your feet back', 'Stand all the way up');
x('man-maker', 'Man maker', 'full', 'back shoulders chest', 'quads glutes triceps', 'hiit str', { db: 'two', load: 18, lv: 3, cam: 50 }, [
  pose(STAND, 0.8, { h: OVER, e: EL_UP, a: [-1, 0, 0] }, 'Press'), pose(STAND, 0.6, RACK, 'To shoulders'),
  pose(crouch, 0.8, { flat: 0, h: ['w', 0.17, 0.13, 0.42], a: [0, 0, 1] }, 'Weights down'), pose(PLANK, 0.5, { flat: 0, p: [0, 0.48, 0.03], r: [66, 0, 0], h: ['w', 0.17, 0.13, 0.52] }, 'Feet back'),
  pose(PLANK, 0.6, { flat: 0, p: [0, 0.48, 0.03], r: [66, 0, 0], h: ['w', 0.17, 0.13, 0.52], hl: ['c', 0.03, -0.26, 0.12], el: [0.2, -0.4, -1] }, 'Row left'), pose(PLANK, 0.5, { flat: 0, p: [0, 0.48, 0.03], r: [66, 0, 0], h: ['w', 0.17, 0.13, 0.52] }, 'Down'),
  pose(PLANK, 0.6, { flat: 0, p: [0, 0.48, 0.03], r: [66, 0, 0], h: ['w', 0.17, 0.13, 0.52], hr: ['c', -0.03, -0.26, 0.12], er: [-0.2, -0.4, -1] }, 'Row right'), pose(PLANK, 0.5, { flat: 0, p: [0, 0.48, 0.03], r: [66, 0, 0], h: ['w', 0.17, 0.13, 0.52] }, 'Down'),
  pose(crouch, 0.5, { flat: 0, h: ['w', 0.17, 0.13, 0.42], a: [0, 0, 1] }, 'Feet in'), pose(STAND, 0.8, RACK, 'Clean')],
  'Plank, row each side, stand, press', 'Keep your hips still in the row', 'Smooth beats fast');
x('inchworm', 'Inchworm', 'full', 'abs shoulders', 'hamstrings', 'warm hiit mob', { cam: 65 }, [pose(STAND, 1.1, {}, 'Stand'), pose(HINGE, 1.1, { p: [0, 0.88, -0.14], r: [125, 0, 0], s: [30, 0, 0], h: ['w', 0.15, 0.045, 0.2], flat: 1 }, 'Fold'), pose(PLANK, 1.4, { p: [0, 0.44, 0.79], h: ['w', 0.2, 0.045, 1.28], f: [0.1, 0.11, 0, 50, 4] }, 'Walk out'), pose(HINGE, 1.4, { p: [0, 0.88, -0.14], r: [125, 0, 0], s: [30, 0, 0], h: ['w', 0.15, 0.045, 0.2], flat: 1 }, 'Walk back')],
  'Fold and walk your hands out', 'Stop in a strong plank', 'Walk back and stand tall');

/* ---------- Cardio ---------- */
const side: Hand = ['c', 0.53, 0.02, 0.02], sideUp = pose(STAND, 0.24, { p: [0, 0.96, 0], f: [0.2, 0.12, 0, 22, 8], h: side, e: [0, -0.4, -1] });
x('jumping-jack', 'Jumping jack', 'cardio', 'calves shoulders', 'quads', 'cardio hiit warm', { im: 1, cam: 12 }, [
  pose(STAND, 0.24, { h: ['s', 0.12, -0.52, 0.03], ease: 'in' }, 'In'), { ...sideUp, label: 'Out', ease: 'out' }, pose(STAND, 0.24, { p: [0, 0.87, 0], f: [0.3, 0.07, 0, 0, 12], h: ['c', -0.06, 0.53, 0.03], e: [1, 0, 0], ease: 'in' }, 'Up'), { ...sideUp, label: 'In', ease: 'out' }],
  'Land on the balls of your feet', 'Reach all the way overhead', 'Keep a steady rhythm');
x('step-jack', 'Step jack', 'cardio', 'shoulders calves', 'quads', 'cardio warm hiit', { rpc: 2, cam: 12 }, alt(pose(STAND, 0.5, { h: ['s', 0.12, -0.52, 0.03] }, 'In'), pose(STAND, 0.5, { p: [0.12, 0.89, 0], fl: [0.38, 0.07, 0, 0, 12], h: ['c', 0.2, 0.48, 0.03], e: [1, 0, 0] }, 'Step out')),
  'Step wide instead of jumping', 'Reach up with each step', 'Pick up the pace as you warm up');
const run = (y: number, kneeZ: number, footY: number, footZ: number, pitch: number) => (label: string, d: number) => pose(STAND, d, {
  p: [0, 0.93, 0], r: [y, 0, 0], fl: [0.1, footY, footZ, pitch, 0], fr: [-0.1, 0.1, 0, 14, 0], kl: [0, kneeZ, 1],
  hl: ['c', 0.02, -0.34, -0.12], hr: ['c', -0.02, -0.1, 0.22], el: [0.2, -0.6, -1], er: [-0.2, -1, -0.4], ease: 'io' }, label);
x('high-knees', 'High knees', 'cardio', 'quads abs', 'calves', 'cardio hiit', { rpc: 2, im: 1, lv: 2, cam: 50 }, alt(run(2, 0.6, 0.62, 0.3, 10)('Drive', 0.26), pose(STAND, 0.1, { p: [0, 0.96, 0], f: [0.1, 0.2, 0.05, 25, 0], hl: ['c', 0.02, -0.28, 0.06], hr: ['c', -0.02, -0.28, 0.06], e: [0.2, -0.6, -1] }, 'Switch')),
  'Knees to hip height', 'Stay tall, do not lean back', 'Pump your arms');
x('butt-kicks', 'Butt kicks', 'cardio', 'hamstrings calves', 'quads', 'cardio hiit warm', { rpc: 2, im: 1, cam: 65 }, alt(run(4, -0.2, 0.62, -0.32, 110)('Kick', 0.26), pose(STAND, 0.1, { p: [0, 0.95, 0], f: [0.1, 0.18, -0.08, 40, 0], hl: ['c', 0.02, -0.28, 0.06], hr: ['c', -0.02, -0.28, 0.06], e: [0.2, -0.6, -1] }, 'Switch')),
  'Heel to glute each step', 'Keep your knees pointing down', 'Light and quick feet');
x('march', 'Power march', 'cardio', 'quads abs', 'glutes', 'cardio warm hiit', { rpc: 2, cam: 50 }, alt(pose(run(0, 0.6, 0.58, 0.3, 5)('March', 0.5), 0.5, { p: [0, 0.915, 0], fr: [-0.1, 0.07, 0, 0, -4] }, 'March'), pose(STAND, 0.3, { hl: ['c', 0.02, -0.4, 0.06], hr: ['c', -0.02, -0.4, 0.06] }, 'Step')),
  'Drive your knees up with purpose', 'Swing the opposite arm', 'Stand tall and brace');
const mc = pose(PLANK, 0.28, { fl: [0.09, 0.2, 0.0, 55, 0], kl: [0, 0.1, 1] }, 'Drive');
x('mountain-climber', 'Mountain climber', 'cardio', 'abs quads', 'shoulders', 'cardio hiit core', { rpc: 2, lv: 2, cam: 62 }, alt(mc, pose(PLANK, 0.12, { p: [0, 0.49, 0.03], r: [68, 0, 0], fl: [0.09, 0.2, -0.56, 60, 0], fr: [-0.09, 0.2, -0.56, 60, 0] }, 'Switch')),
  'Shoulders stay over your hands', 'Drive your knees to your chest', 'Keep your hips low');
x('slow-climber', 'Slow mountain climber', 'core', 'abs', 'shoulders obliques', 'core hiit', { rpc: 2, cam: 62 }, alt(pose(mc, 1, {}, 'Knee in'), pose(PLANK, 0.8, {}, 'Back')),
  'Pull your knee in with your abs', 'Pause for a beat', 'Keep your hips level');
x('skater', 'Skater hop', 'cardio', 'glutes quads', 'calves', 'cardio hiit pow', { rpc: 2, im: 1, lv: 2, cam: 15 }, alt(
  pose(STAND, 0.42, { p: [0.36, 0.66, -0.12], r: [38, 0, 0], s: [0, 18, 0], n: [-20, 0, 0], fl: [0.38, 0.07, 0, 0, 6], fr: [0.12, 0.2, -0.42, 60, 0], hl: ['s', 0.1, -0.35, -0.3], hr: ['s', 0.12, -0.48, 0.14], kr: [0, -0.4, 1] }, 'Land'),
  pose(STAND, 0.34, { p: [0, 0.94, -0.04], r: [20, 0, 0], fl: [0.24, 0.26, -0.1, 40, 0], fr: [-0.24, 0.26, -0.1, 40, 0] }, 'Leap')),
  'Push off sideways, not up', 'Stick each landing for a beat', 'Keep your chest over your knee');
x('fast-feet', 'Fast feet', 'cardio', 'quads calves', '', 'cardio hiit', { rpc: 2, im: 1, cam: 30 }, alt(pose(ATH, 0.16, { p: [0, 0.76, -0.1], r: [26, 0, 0], fl: [0.18, 0.2, 0, 10, 8], fr: [-0.18, 0.08, 0, 4, -8] }, 'Quick feet')),
  'Stay low in an athletic stance', 'Tiny, rapid steps', 'Relax your shoulders');
x('boxer', 'Shadow boxing', 'cardio', 'shoulders abs', 'chest obliques', 'cardio hiit warm', { rpc: 2, cam: 40 }, alt(
  pose(ATH, 0.32, { p: [0, 0.84, 0], r: [8, 0, 0], s: [0, -26, 0], n: [0, 20, 0], fl: [0.16, 0.07, 0.14, 0, 8], fr: [-0.16, 0.1, -0.16, 22, -22], hl: ['c', -0.08, 0.05, 0.53], hr: mirrorH(GUARD), al: [-1, 0, 0], ar: [0, 0, -1], el: [0.6, -1, 0], er: [-0.4, -1, 0], ease: 'out' }, 'Jab'),
  pose(ATH, 0.26, { p: [0, 0.82, -0.02], r: [8, 0, 0], fl: [0.16, 0.07, 0.14, 0, 8], fr: [-0.16, 0.1, -0.16, 22, -22], h: GUARD, e: [0.4, -1, 0], a: [0, 0, -1] }, 'Guard')).map(fixStance),
  'Turn your hips into each punch', 'Snap your hands back to your chin', 'Stay light on your feet');
x('jump-rope', 'Jump rope without a rope', 'cardio', 'calves', 'shoulders quads', 'cardio hiit warm', { im: 1, cam: 35 }, [
  pose(STAND, 0.2, { p: [0, 0.88, 0], f: [0.07, 0.085, 0, 10, 4], h: ['c', 0.12, -0.34, 0.16], e: [0.3, -0.8, -0.8], a: [1, 0, 0], ease: 'in' }, 'Bounce'), pose(STAND, 0.2, { p: [0, 0.99, 0], f: [0.07, 0.19, 0, 34, 4], h: ['c', 0.15, -0.32, 0.13], e: [0.3, -0.8, -0.8], a: [1, 0, 0], ease: 'out' }, 'Hop')],
  'Small hops, just off the floor', 'Turn your wrists as if you held a rope', 'Stay on the balls of your feet');
x('plank-jack', 'Plank jack', 'cardio', 'abs shoulders', 'glutes', 'cardio hiit core', { im: 1, lv: 2, cam: 45 }, [pose(PLANK, 0.3, {}, 'In'), pose(PLANK, 0.3, { f: [0.34, 0.13, -0.7, 62, 8] }, 'Out')],
  'Hop your feet wide, then together', 'Keep your hips still', 'Hands under your shoulders');
x('tuck-jump', 'Tuck jump', 'cardio', 'quads calves', 'abs glutes', 'hiit pow', { im: 1, lv: 3, cam: 50 }, [
  pose(SQUAT, 0.5, { p: [0, 0.6, -0.18], h: ['s', 0.06, -0.42, -0.24] }, 'Load'), pose(STAND, 0.26, { p: [0, 0.95, 0], f: [0.1, 0.14, 0, 35, 4], ease: 'in' }, 'Explode'),
  pose(STAND, 0.24, { p: [0, 1.2, 0], r: [12, 0, 0], f: [0.1, 0.8, 0.14, 25, 2], k: [0, 0.6, 1], h: ['s', 0, -0.26, 0.4], ease: 'out' }, 'Tuck'), pose(STAND, 0.26, { p: [0, 0.9, 0], f: [0.12, 0.09, 0, 15, 4], ease: 'in' }, 'Land soft')],
  'Jump up, then pull your knees in', 'Land softly and reset', 'Swap to jump squats if you need to');
x('star-jump', 'Star jump', 'cardio', 'quads shoulders', 'calves glutes', 'hiit pow cardio', { im: 1, lv: 3, cam: 12 }, [
  pose(SQUAT, 0.6, { p: [0, 0.52, -0.2], f: [0.1, 0.07, 0, 0, 10], h: ['s', -0.08, -0.45, 0.16] }, 'Load'), pose(STAND, 0.3, { p: [0, 1.12, 0], f: [0.42, 0.42, 0, 25, 15], h: ['c', 0.36, 0.38, 0.02], e: [0, -0.4, -1], ease: 'out' }, 'Star'), pose(STAND, 0.28, { p: [0, 0.88, -0.02], f: [0.12, 0.09, 0, 10, 8], h: ['s', 0.15, -0.45, 0.1], ease: 'in' }, 'Land soft')],
  'Explode into a star', 'Bring your feet back under you', 'Land softly and sink');
x('lateral-shuffle', 'Lateral shuffle', 'cardio', 'quads glutes', 'calves', 'cardio hiit', { rpc: 2, lv: 1, im: 1, cam: 10 }, alt(
  pose(SQUAT, 0.3, { p: [-0.35, 0.68, -0.16], r: [30, 0, 0], n: [-15, 0, 0], fl: [-0.05, 0.07, 0, 0, 5], fr: [-0.62, 0.07, 0, 0, -5], h: CLASP }, 'Push'), pose(SQUAT, 0.22, { p: [0, 0.72, -0.14], r: [28, 0, 0], n: [-14, 0, 0], fl: [0.1, 0.12, 0, 15, 5], fr: [-0.1, 0.12, 0, 15, -5], h: CLASP }, 'Glide')),
  'Stay low as you move', 'Do not let your feet cross', 'Touch down and change direction');
x('knee-drive', 'Standing knee drive', 'cardio', 'abs quads', 'glutes', 'cardio hiit warm core', { each: 1, cam: 55 }, [
  pose(SPLIT, 0.5, { p: [0, 0.8, -0.02], r: [16, 0, 0], fl: [0.1, 0.07, 0.12, 0, 4], fr: [-0.1, 0.13, -0.52, 45, 0], h: ['c', -0.08, 0.48, 0.2], e: [1, 0, 0] }, 'Reach'), pose(STAND, 0.45, { p: [0, 0.91, 0.08], s: [14, 0, 0], fl: [0.1, 0.07, 0.12, 0, 4], fr: [-0.1, 0.66, 0.4, 10, 0], kr: [0, 0.6, 1], h: ['c', -0.02, -0.38, 0.32], e: [0.6, -0.8, 0] }, 'Knee up')],
  'Pull your hands down as your knee rises', 'Crunch at the top', 'Tap your foot back lightly');
x('standing-crunch', 'Standing cross crunch', 'core', 'obliques abs', 'quads', 'cardio hiit core warm', { rpc: 2, cam: 25 }, alt(pose(STAND, 0.5, { ...NAPE }, 'Tall'), pose(STAND, 0.55, { s: [32, 34, 0], fl: [0.06, 0.62, 0.3, 10, -4], kl: [-0.2, 0.7, 1], ...NAPE }, 'Crunch')),
  'Elbow to the opposite knee', 'Twist from your ribs', 'Stand tall between reps');

/* ---------- Core ---------- */
x('plank', 'Forearm plank', 'core', 'abs', 'shoulders glutes', 'core str', { hold: 1, cam: 68 }, breathe(FPLANK),
  'Squeeze your glutes and thighs', 'Pull your elbows toward your toes', 'Keep breathing');
x('high-plank', 'High plank', 'core', 'abs shoulders', 'glutes', 'core warm', { hold: 1, cam: 66 }, breathe(PLANK),
  'Hands under your shoulders', 'Make one long line', 'Push the floor away');
const SPL = pose(null, 1, { p: [0.0, 0.36, 0], r: [0, 0, 74], hr: ['w', -0.53, 0.045, 0.26], er: [-1, 0, -0.1], hl: ['c', 0.5, 0.05, 0.02], el: [0, 0, -1], al: [-1, 0, 0], fl: [0.8, 0.185, 0.03, 0, 0, 74], fr: [0.81, 0.08, -0.03, 0, 0, 74] });
x('side-plank', 'Side plank', 'core', 'obliques', 'abs shoulders glutes', 'core str', { hold: 1, each: 1, lv: 2, cam: 12 }, breathe(SPL),
  'Elbow under your shoulder', 'Lift your hips high', 'Stack your shoulders');
x('side-plank-dip', 'Side plank dip', 'core', 'obliques', 'abs', 'core hiit', { each: 1, lv: 2, cam: 12 }, [pose(SPL, 0.8, {}, 'Lift'), pose(SPL, 0.9, { p: [-0.05, 0.23, 0], r: [0, 0, 60] }, 'Dip')],
  'Drop your hip toward the floor', 'Lift higher than you started', 'Keep your chest open');
x('crunch', 'Crunch', 'core', 'abs', '', 'core hiit', { cam: 70 }, [pose(SUP, 0.9, { ...NAPE }, 'Lower'), pose(SUP, 0.8, { s: [46, 0, 0], n: [8, 0, 0], ...NAPE }, 'Curl up')],
  'Curl your ribs toward your hips', 'Do not pull on your neck', 'Breathe out at the top');
const BIC = NAPE;
x('bicycle', 'Bicycle crunch', 'core', 'abs obliques', '', 'core hiit', { rpc: 2, cam: 65 }, alt(pose(SUP, 0.75, { ...BIC, s: [40, -26, 0], fl: [0.08, 0.42, 0.3, -30, 0], fr: [-0.08, 0.22, 0.82, -60, 0], kl: [0, 1, -0.5], kr: [0, 1, 0] }, 'Twist')),
  'Opposite elbow to opposite knee', 'Reach the other leg long', 'Slow and controlled beats fast');
x('leg-raise', 'Leg raise', 'core', 'abs', '', 'core str', { lv: 2, cam: 74 }, [pose(SUPL, 1.4, { f: [0.05, 0.16, 0.84, -70, 0], h: ['w', 0.17, 0.05, 0.02], arc: true }, 'Lower'), pose(SUPL, 1, { f: [0.05, 0.95, 0.12, -150, 0], h: ['w', 0.17, 0.05, 0.02], k: [0, 0.3, -1], arc: true }, 'Raise')],
  'Press your lower back into the floor', 'Lower only as far as your back stays flat', 'Move slowly');
const fl = (a: number, b: number) => pose(SUPL, 0.28, { s: [22, 0, 0], fl: [0.05, a, 0.82, -45, 0], fr: [-0.05, b, 0.82, -45, 0], h: ['w', 0.2, 0.05, 0.02] }, 'Kick');
x('flutter', 'Flutter kick', 'core', 'abs', 'quads', 'core hiit', { rpc: 2, cam: 74 }, [fl(0.36, 0.14), fl(0.14, 0.36)],
  'Small, fast kicks', 'Lower back stays down', 'Lift your legs higher to make it easier');
const DB = pose(SUP, 1, { f: [0.1, 0.52, 0.4, -10, 0], k: [0, 1, 0], h: ['c', 0, 0, 0.53], e: [1, 0, 0], a: [0, 0, -1] });
x('dead-bug', 'Dead bug', 'core', 'abs', '', 'core warm', { rpc: 2, cam: 66 }, alt(pose(DB, 0.9, {}, 'Return'), pose(DB, 1.2, { hl: ['c', 0.02, 0.51, 0.1], fr: [-0.08, 0.16, 0.84, -40, 0] }, 'Reach')),
  'Reach the opposite arm and leg', 'Lower back glued to the floor', 'Breathe out as you reach');
x('bird-dog', 'Bird dog', 'core', 'lowerback abs', 'glutes shoulders', 'core warm mob', { rpc: 2, cam: 62 }, alt(pose(QUAD, 0.9, {}, 'Return'), pose(QUAD, 1.1, { hl: ['s', 0.02, 0.08, 0.53], fr: [-0.1, 0.5, -1.03, 95, 0], kr: [0, -1, 0], flat: 0.4 }, 'Reach')),
  'Reach long, not high', 'Keep your hips level', 'Pause at full reach');
x('hollow-hold', 'Hollow hold', 'core', 'abs', 'quads', 'core str', { hold: 1, lv: 3, cam: 74 }, breathe(pose(SUPL, 1, { s: [34, 0, 0], f: [0.05, 0.3, 0.82, -45, 0], h: ['c', -0.02, 0.52, 0.1], e: [1, 0, 0] })),
  'Lower back pressed to the floor', 'Shoulders and legs hover', 'Bend your knees to make it easier');
x('russian-twist', 'Russian twist', 'core', 'obliques abs', '', 'core hiit str', { rpc: 2, db: 'goblet', load: 15, lv: 2, cam: 52 }, alt(pose(SIT, 0.75, { r: [-36, 0, 0], s: [16, 42, 0], n: [0, -20, 0], f: [0.09, 0.16, 0.5, -10, 0], h: ['c', -0.16, -0.3, 0.26], a: [0, 1, 0] }, 'Twist')),
  'Lean back with a long spine', 'Turn your ribs, not just your arms', 'Heels down to make it easier');
x('situp', 'Sit-up', 'core', 'abs', '', 'core hiit', { cam: 70 }, [pose(SUP, 1.1, { h: ['c', -0.13, -0.08, 0.17], e: [1, -0.5, 0.1] }, 'Lower'), pose(SUP, 1, { p: [0, 0.12, 0], r: [-24, 0, 0], s: [30, 0, 0], h: ['c', -0.13, -0.08, 0.17], e: [1, -0.5, 0.1] }, 'Sit up')],
  'Roll up one bone at a time', 'Arms crossed on your chest', 'Lower with control');
x('v-up', 'V-up', 'core', 'abs', 'quads', 'core hiit', { lv: 3, cam: 74 }, [pose(SUPL, 1, { f: [0.05, 0.14, 0.84, -60, 0], h: ['c', 0, 0.53, 0.06], e: [1, 0, 0], arc: true }, 'Lower'), pose(SUPL, 0.8, { r: [-52, 0, 0], s: [30, 0, 0], f: [0.05, 0.72, 0.58, -100, 0], h: ['s', -0.06, 0.16, 0.5], e: [1, 0, 0], arc: true }, 'Fold')],
  'Lift your arms and legs together', 'Reach for your toes', 'Lower slowly with control');
x('reverse-crunch', 'Reverse crunch', 'core', 'abs', '', 'core hiit', { cam: 74 }, [pose(SUP, 1, { f: [0.08, 0.36, 0.44, -10, 0], k: [0, 1, 0], h: ['w', 0.24, 0.05, 0.02] }, 'Lower'), pose(SUP, 0.9, { p: [0, 0.2, -0.05], r: [-120, 0, 0], s: [30, 0, 0], n: [0, 0, 0], f: [0.08, 0.62, -0.02, -60, 0], k: [0, 0.8, -1], h: ['w', 0.24, 0.05, 0.02] }, 'Curl hips')],
  'Curl your hips off the floor', 'Do not swing your legs', 'Lower one inch at a time');
x('toe-touch', 'Toe touch', 'core', 'abs', '', 'core hiit', { lv: 1, cam: 74 }, [pose(SUPL, 0.8, { f: [0.05, 0.95, 0.05, -170, 0], k: [0, 0, -1], h: ['c', 0, 0.02, 0.52], e: [1, 0, 0] }, 'Lower'), pose(SUPL, 0.7, { s: [48, 0, 0], f: [0.05, 0.95, 0.05, -170, 0], k: [0, 0, -1], h: ['s', -0.08, 0.46, 0.27], e: [1, 0, 0] }, 'Reach')],
  'Keep your legs tall', 'Reach for your toes', 'Lift your shoulder blades each rep');
x('shoulder-tap', 'Plank shoulder tap', 'core', 'abs shoulders', 'obliques', 'core hiit', { rpc: 2, lv: 2, cam: 45 }, alt(pose(PLANK, 0.35, { f: [0.2, 0.13, -0.74, 62, 0] }, 'Down'), pose(PLANK, 0.45, { f: [0.2, 0.13, -0.74, 62, 0], hl: ['c', -0.3, -0.02, 0.12], el: [0.3, -0.7, 0.6] }, 'Tap')),
  'Tap the opposite shoulder', 'Do not let your hips rock', 'Feet wide for balance');
x('plank-hip-dip', 'Plank hip dip', 'core', 'obliques abs', 'shoulders', 'core hiit', { rpc: 2, lv: 2, cam: 50 }, alt(pose(FPLANK, 0.8, { p: [0, 0.23, 0.03], r: [84, 0, 0], s: [0, 0, 0] }, 'Centre'), pose(FPLANK, 0.8, { p: [0.05, 0.25, 0.03], r: [82, 0, 18], s: [0, 12, -14] }, 'Dip')).map((f, i) => (i % 2 ? f : { ...f, p: [0, 0.31, 0.03], r: [80, 0, 0] as V3 })),
  'Rotate your hips side to side', 'Stop just above the floor', 'Keep your shoulders still');
x('heel-tap', 'Heel tap', 'core', 'obliques', 'abs', 'core hiit', { rpc: 2, cam: 62 }, alt(pose(SUP, 0.7, { s: [26, 0, 22], hl: ['s', 0.05, -0.12, 0.5], hr: ['s', -0.08, -0.12, 0.44], e: [1, 0, 0] }, 'Tap')),
  'Shoulders stay off the floor', 'Crunch sideways to reach your heel', 'Keep your chin off your chest');
x('woodchop', 'Dumbbell woodchop', 'core', 'obliques abs', 'shoulders glutes', 'core hiit str', { db: 'goblet', load: 18, lv: 2, each: 1, cam: 22 }, [
  pose(STAND, 0.9, { f: [0.2, 0.07, 0, 0, 12], p: [0.02, 0.89, 0], s: [-4, 30, 0], hl: ['c', 0, 0.36, 0.36], hr: ['c', 0.33, 0.36, 0.3], e: [0.7, -0.4, 0] }, 'Reach up'), pose(SQUAT, 1, { f: [0.2, 0.07, 0, 0, 14], p: [-0.04, 0.6, -0.18], r: [34, -16, 0], s: [8, -36, 0], hl: ['c', -0.34, -0.36, 0.26], hr: ['c', -0.02, -0.4, 0.32], e: [0.7, -0.4, 0] }, 'Chop')],
  'Turn from your hips and ribs', 'Arms stay long', 'Control the weight both ways');
x('side-bend', 'Dumbbell side bend', 'core', 'obliques', '', 'core str', { db: 'one', load: 35, each: 1, cam: 8 }, [pose(STAND, 1, { hl: ['s', 0.09, -0.53, 0.02], hr: ['c', 0.05, 0.2, -0.09], er: [-1, 0.2, 0.1], ar: [0, -1, 0] }, 'Pull up'), pose(STAND, 1.4, { s: [0, 0, -28], hl: ['s', 0.04, -0.53, 0.02], hr: ['c', 0.05, 0.2, -0.09], er: [-1, 0.2, 0.1], ar: [0, -1, 0] }, 'Bend')],
  'Slide the weight down your leg', 'Bend sideways only, no twist', 'Pull back up with your waist');
x('suitcase-march', 'Suitcase march', 'core', 'obliques abs', 'quads', 'core str hiit', { db: 'two', load: 35, rpc: 2, cam: 35 }, alt(pose(STAND, 0.6, HANG, 'Tall'), pose(STAND, 0.7, { ...HANG, fl: [0.1, 0.56, 0.28, 5, 0], kl: [0, 0.6, 1] }, 'March')),
  'Stand tall with heavy weights', 'Lift one knee without leaning', 'Move slowly');
x('bear-hold', 'Bear hold', 'core', 'abs', 'quads shoulders', 'core str', { hold: 1, lv: 2, cam: 62 }, breathe(pose(QUAD, 1, { p: [0, 0.55, -0.22], r: [84, 0, 0], f: [0.11, 0.13, -0.56, 60, 0], h: ['w', 0.19, 0.045, 0.28] })),
  'Hover your knees an inch off the floor', 'Flat back, eyes down', 'Take short, steady breaths');

/* ---------- Warm-up, mobility and cool-down ---------- */
x('arm-circle', 'Arm circle', 'mobility', 'shoulders', '', 'warm mob', { cam: 30 }, [
  pose(STAND, 0.5, { h: ['c', 0.1, -0.5, 0.05], ease: 'lin' }, 'Circle'), pose(STAND, 0.5, { h: ['c', 0.05, 0.02, 0.52], e: [1, 0, 0], ease: 'lin' }, 'Circle'), pose(STAND, 0.5, { h: ['c', 0.06, 0.53, 0.02], e: [1, 0, 0], ease: 'lin' }, 'Circle'), pose(STAND, 0.5, { h: ['c', 0.5, 0.0, -0.14], e: [0, -1, -0.3], ease: 'lin' }, 'Circle')],
  'Make big, smooth circles', 'Keep your ribs down', 'Change direction halfway');
x('torso-twist', 'Standing twist', 'mobility', 'obliques', 'back', 'warm mob', { rpc: 2, cam: 20 }, alt(pose(STAND, 0.9, { r: [0, 12, 0], s: [0, 46, 0], f: [0.17, 0.07, 0, 0, 10], h: ['c', 0.2, -0.1, 0.4], e: [0.8, -0.6, 0] }, 'Twist')),
  'Turn from your upper back', 'Let your arms float', 'Easy, relaxed rhythm');
x('leg-swing', 'Leg swing', 'mobility', 'hamstrings', 'glutes', 'warm mob', { each: 1, cam: 70 }, [pose(STAND, 0.7, { fr: [-0.1, 0.22, -0.48, 40, 0], hr: ['s', -0.1, -0.4, 0.3], hl: ['c', 0.4, -0.25, 0], arc: true }, 'Back'), pose(STAND, 0.7, { fr: [-0.1, 0.38, 0.65, -30, 0], hr: ['s', -0.1, -0.42, -0.25], hl: ['c', 0.4, -0.25, 0], arc: true }, 'Forward')],
  'Swing from the hip', 'Stay tall on the standing leg', 'Hold a wall if you need to');
x('cat-cow', 'Cat cow', 'mobility', 'lowerback', 'abs', 'warm mob', { cam: 70 }, [pose(QUAD, 1.7, { r: [58, 0, 0], s: [48, 0, 0], n: [30, 0, 0], p: [0, 0.48, -0.16] }, 'Round'), pose(QUAD, 1.7, { r: [92, 0, 0], s: [-34, 0, 0], n: [-30, 0, 0], p: [0, 0.47, -0.2] }, 'Arch')],
  'Round your back to the ceiling', 'Drop your belly and lift your chest', 'Move with your breath');
x('worlds-greatest', 'World’s greatest stretch', 'mobility', 'glutes quads', 'back hamstrings', 'warm mob', { each: 1, cam: 40 }, [
  pose(LUNGE, 1.6, { p: [0, 0.4, 0], r: [62, 0, 0], fl: [0.17, 0.07, 0.42, 0, 4], fr: [-0.1, 0.14, -0.78, 60, 0], h: ['w', 0.1, 0.045, 0.46], hr: ['w', -0.2, 0.045, 0.44], hl: ['w', 0.02, 0.05, 0.46], flat: 1 }, 'Hands down'),
  pose(LUNGE, 1.8, { p: [0, 0.4, 0], r: [62, 0, 0], s: [0, 50, 0], n: [0, 25, 0], fl: [0.17, 0.07, 0.42, 0, 4], fr: [-0.1, 0.14, -0.78, 60, 0], hr: ['w', -0.2, 0.045, 0.44], hl: ['c', 0.46, 0.05, -0.18], el: [0, -0.5, 1], flat: 0.5 }, 'Open up')],
  'Long lunge with your hands down', 'Rotate and reach for the ceiling', 'Follow your hand with your eyes');
const DOG = pose(PLANK, 1, { p: [0, 0.86, -0.2], r: [130, 0, 0], n: [12, 0, 0], f: [0.12, 0.09, -0.6, 18, 0], h: ['w', 0.2, 0.045, 0.52] });
x('down-dog', 'Downward dog', 'mobility', 'hamstrings calves', 'shoulders back', 'mob', { hold: 1, cam: 74 }, breathe(DOG),
  'Push your hips up and back', 'Bend your knees if you feel tight', 'Reach your heels to the floor');
x('dog-cobra', 'Dog to cobra flow', 'mobility', 'shoulders lowerback', 'hamstrings abs', 'warm mob', { cam: 72 }, [pose(DOG, 1.8, {}, 'Hips up'), pose(PLANK, 1.8, { p: [0, 0.15, -0.02], r: [56, 0, 0], s: [-44, 0, 0], n: [-14, 0, 0], h: ['w', 0.2, 0.045, 0.34], f: [0.09, 0.1, -0.84, 130, 0] }, 'Chest open')],
  'Flow from hips high to hips low', 'Open your chest in the cobra', 'One breath per move');
x('childs-pose', 'Child’s pose', 'mobility', 'back lowerback', 'shoulders', 'mob', { hold: 1, cam: 74 }, breathe(pose(QUAD, 1, { p: [0, 0.25, -0.42], r: [88, 0, 0], s: [10, 0, 0], n: [10, 0, 0], f: [0.12, 0.05, -0.56, 170, 0], h: ['c', 0.0, 0.52, 0.02], e: [1, 0, -0.4], k: [0.35, 0.25, 1] })),
  'Sit back toward your heels', 'Reach your arms long', 'Breathe into your lower back');
x('cobra', 'Cobra stretch', 'mobility', 'abs', 'lowerback', 'mob', { hold: 1, cam: 72 }, breathe(pose(PLANK, 1, { p: [0, 0.12, -0.04], r: [62, 0, 0], s: [-48, 0, 0], n: [-10, 0, 0], h: ['w', 0.2, 0.045, 0.32], f: [0.09, 0.08, -0.87, 150, 0] })),
  'Hips stay on the floor', 'Lift through your chest', 'Shoulders away from your ears');
x('quad-stretch', 'Standing quad stretch', 'mobility', 'quads', '', 'mob', { hold: 1, each: 1, cam: 62 }, breathe(pose(STAND, 1, { fr: [-0.11, 0.82, -0.25, 165, 0], kr: [0, -1, 0.3], hr: ['w', -0.15, 0.92, -0.26], er: [-0.6, 0, -1], hl: ['c', 0.4, -0.2, 0.15] })),
  'Pull your heel to your glute', 'Knees close together', 'Tuck your hips under');
x('hamstring-stretch', 'Hamstring stretch', 'mobility', 'hamstrings', 'calves', 'mob', { hold: 1, each: 1, cam: 66 }, breathe(pose(HINGE, 1, { p: [0, 0.76, -0.24], r: [58, 0, 0], fl: [0.1, 0.07, 0.34, -22, 0], fr: [-0.12, 0.07, -0.16, 0, -8], hl: ['c', 0.02, -0.34, 0.33], hr: ['c', -0.02, -0.34, 0.33], e: [1, 0, -0.4] })),
  'Front leg straight, toes up', 'Push your hips back', 'Keep your back long');
x('hip-flexor', 'Hip flexor stretch', 'mobility', 'quads', 'glutes', 'mob', { hold: 1, each: 1, cam: 64 }, breathe(pose(LUNGE, 1, { p: [0, 0.45, 0.02], r: [-4, 0, 0], fl: [0.1, 0.07, 0.42, 0, 4], fr: [-0.1, 0.06, -0.52, 165, 0], kr: [0, -1, 0.5], hl: HIPS, el: [1, -0.2, -0.6], hr: ['c', 0.02, 0.52, 0], er: [-1, 0, 0] })),
  'Kneel with your hips tucked under', 'Shift forward slightly', 'Reach up on the kneeling side');
x('figure-four', 'Figure-four stretch', 'mobility', 'glutes', '', 'mob', { hold: 1, each: 1, cam: 55 }, breathe(pose(SUP, 1, { fl: [0.02, 0.5, 0.26, -30, 0], fr: [0.16, 0.44, 0.2, -30, -60], kl: [0.1, 1, -0.4], kr: [-1, 0.6, 0.2], hl: ['w', 0.2, 0.38, -0.02], hr: ['w', -0.09, 0.38, -0.02], e: [0.8, 0, -0.4] })),
  'Cross your ankle over your knee', 'Pull your leg toward you', 'Relax your shoulders');
x('chest-opener', 'Chest opener', 'mobility', 'chest shoulders', '', 'mob', { hold: 1, cam: 35 }, breathe(pose(STAND, 1, { s: [-10, 0, 0], n: [-8, 0, 0], h: ['c', -0.02, -0.44, -0.27], e: [0.8, 0, -0.6] })),
  'Clasp your hands behind you', 'Lift your chest and squeeze your back', 'Keep breathing');
x('shoulder-stretch', 'Cross-body shoulder stretch', 'mobility', 'shoulders', 'back', 'mob', { hold: 1, each: 1, cam: 25 }, breathe(pose(STAND, 1, { hl: ['c', -0.42, -0.04, 0.24], el: [0.4, -1, 0.4], hr: ['c', 0.2, -0.08, 0.28], er: [-0.4, -1, 0.5] })),
  'Bring one arm across your chest', 'Pull gently with the other', 'Keep your shoulder down');
x('butterfly', 'Butterfly stretch', 'mobility', 'glutes', 'lowerback', 'mob', { hold: 1, cam: 25 }, breathe(pose(SIT, 1, { p: [0, 0.11, 0], r: [4, 0, 0], s: [10, 0, 0], f: [0.05, 0.07, 0.34, 0, -40], k: [1, 0.35, 0.1], h: ['w', 0.06, 0.12, 0.38], e: [0.8, -0.4, 0] })),
  'Soles of your feet together', 'Sit tall and let your knees drop', 'Lean forward a little');
x('side-reach', 'Standing side reach', 'mobility', 'obliques', 'back', 'mob warm', { rpc: 2, cam: 10 }, alt(pose(STAND, 0.9, { h: ['c', -0.08, 0.52, 0], e: [1, 0, 0] }, 'Tall'), pose(STAND, 1.4, { s: [0, 0, 30], h: ['c', -0.08, 0.52, 0], e: [1, 0, 0] }, 'Reach')),
  'Reach up, then over', 'Keep both feet grounded', 'Breathe into your ribs');

/* ---------- Kettlebells and one-weight moves ---------- */
const FREE_R: Hand = ['s', -0.3, -0.42, 0.1], RACK1: Partial<Frame> = { hl: ['c', -0.03, 0.0, 0.14], el: [0.15, -1, 0.3], al: [0, 0.2, -1] }, UP1: Partial<Frame> = { hl: OVER, el: EL_UP, al: [-1, 0, 0] };
const W14: Partial<Frame> = { fl: [0.2, 0.07, 0, 0, 14], fr: [-0.2, 0.07, 0, 0, -14] };
x('one-arm-swing', 'One-arm kettlebell swing', 'hinge', 'glutes hamstrings', 'abs shoulders lowerback', 'hiit pow cardio str', { db: 'one', kb: 'only', load: 30, lv: 2, each: 1, cam: 112 }, [
  pose(STAND, 0.6, { ...W14, p: [0, 0.905, 0.02], hl: ['s', -0.12, -0.04, 0.52], al: [-1, 0, 0], hr: ['s', -0.25, -0.35, 0.1], ease: 'out' }, 'Snap hips'),
  pose(swingDown, 0.75, { hl: ['s', -0.16, -0.38, -0.32], al: [-1, 0, 0], hr: ['s', -0.25, -0.2, -0.35], ease: 'in' }, 'Hike back')],
  'Hike the kettlebell high between your legs', 'Keep your shoulders square', 'Your hips do the lifting');
x('kb-deadlift', 'Kettlebell deadlift', 'hinge', 'glutes hamstrings', 'quads back lowerback', 'str hiit', { db: 'swing', kb: 'only', load: 53, cam: 55 }, [
  pose(STAND, 1.1, { f: [0.2, 0.07, 0, 0, 14], h: ['s', -0.15, -0.52, 0.06] }, 'Stand up'), pose(HINGE, 1.6, { p: [0, 0.6, -0.24], r: [54, 0, 0], f: [0.2, 0.07, 0, 0, 14], h: ['s', -0.15, -0.53, -0.04] }, 'Lower')],
  'Keep the weight between your ankles', 'Push the floor away', 'Lock out with your glutes');
x('kb-high-pull', 'Sumo high pull', 'full', 'shoulders glutes', 'back quads hamstrings', 'hiit pow str', { db: 'swing', kb: 'only', load: 35, lv: 2, cam: 32 }, [
  pose(STAND, 1, { f: [0.32, 0.07, 0, 0, 34], p: [0, 0.6, -0.14], r: [36, 0, 0], n: [-16, 0, 0], h: ['s', -0.15, -0.52, 0.04] }, 'Lower'), pose(STAND, 0.7, { f: [0.32, 0.07, 0, 0, 34], p: [0, 0.86, 0], h: ['c', -0.13, -0.12, 0.2], e: [1, 0.55, 0], a: [-0.2, 0, 1], ease: 'out' }, 'Pull')],
  'Drive up with your legs first', 'Lead with high elbows', 'Keep the weight close to you');
x('kb-clean', 'Kettlebell clean', 'full', 'glutes back', 'hamstrings biceps abs', 'hiit pow str', { db: 'one', kb: 'only', load: 30, lv: 2, each: 1, cam: 42 }, [
  pose(HINGE, 0.9, { ...W14, p: [0, 0.76, -0.24], r: [58, 0, 0], n: [-18, 0, 0], hl: ['s', -0.16, -0.42, -0.24], al: [-1, 0, 0], hr: ['s', -0.25, -0.3, -0.2] }, 'Hike back'), pose(STAND, 0.6, { ...W14, ...RACK1, hr: FREE_R, ease: 'out' }, 'Clean')],
  'Keep your elbow close to your ribs', 'Let the weight roll around your wrist', 'Catch it softly at your shoulder');
x('kb-clean-press', 'Kettlebell clean and press', 'full', 'shoulders glutes', 'back triceps hamstrings', 'str hiit pow', { db: 'one', kb: 'only', load: 26, lv: 2, each: 1, cam: 42 }, [
  pose(HINGE, 0.9, { ...W14, p: [0, 0.76, -0.24], r: [58, 0, 0], n: [-18, 0, 0], hl: ['s', -0.16, -0.42, -0.24], al: [-1, 0, 0], hr: ['s', -0.25, -0.3, -0.2] }, 'Hike back'), pose(STAND, 0.6, { ...W14, ...RACK1, hr: FREE_R, ease: 'out' }, 'Clean'),
  pose(STAND, 0.9, { ...W14, ...UP1, hr: FREE_R }, 'Press'), pose(STAND, 0.8, { ...W14, ...RACK1, hr: FREE_R }, 'To shoulder')],
  'Clean it, pause, then press', 'Squeeze your glutes as you press', 'Lower to your shoulder first');
x('halo', 'Kettlebell halo', 'press', 'shoulders', 'abs triceps', 'str hiit', { db: 'goblet', kb: 'only', load: 15, cam: 24 }, [
  pose(STAND, 0.8, { hl: ['c', -0.13, 0.12, 0.24], hr: ['c', 0.13, 0.12, 0.24], e: [1, -0.5, 0.2], a: [0, -1, 0] }, 'Front'), pose(STAND, 0.7, { hl: ['c', 0.06, 0.26, 0.08], hr: ['c', 0.26, 0.27, 0.17], el: [1, 0.1, 0], er: [-0.6, 0.6, 0.8], a: [0, -1, 0] }, 'Around'),
  pose(STAND, 0.7, { hl: ['c', -0.14, 0.26, -0.17], hr: ['c', 0.14, 0.26, -0.17], e: [0.8, 0.9, 0.3], a: [0, -1, 0] }, 'Behind'), pose(STAND, 0.7, { hr: ['c', -0.06, 0.26, 0.08], hl: ['c', -0.26, 0.27, 0.17], er: [-1, 0.1, 0], el: [0.6, 0.6, 0.8], a: [0, -1, 0] }, 'Around')],
  'Hold the handle upside down', 'Circle close around your head', 'Keep your ribs and hips still');
x('windmill', 'Kettlebell windmill', 'core', 'obliques shoulders', 'hamstrings glutes', 'core str', { db: 'one', kb: 'only', load: 18, lv: 3, each: 1, cam: 12 }, [
  pose(STAND, 1.5, { ...UP1, fl: [0.22, 0.07, 0, 0, -20], fr: [-0.22, 0.07, 0, 0, -40], hr: ['s', -0.1, -0.52, 0.05] }, 'Stand tall'),
  pose(STAND, 2.2, { p: [0.12, 0.84, -0.06], r: [20, 14, 34], s: [14, 26, 24], n: [0, 40, -20], fl: [0.22, 0.07, 0, 0, -20], fr: [-0.22, 0.07, 0, 0, -40], hl: ['s', 0.03, 0.53, 0.02], el: [1, 0, 0], al: [-1, 0, 0], hr: ['s', 0.0, -0.53, 0.06] }, 'Fold')],
  'Keep your eyes on the weight', 'Push your hip out to the side', 'Slide your free hand down your leg');
x('gorilla-row', 'Gorilla row', 'pull', 'back', 'biceps abs hamstrings', 'str hiit', { rpc: 2, db: 'two', kb: 'only', load: 35, lv: 2, cam: 40 }, alt(
  pose(HINGE, 0.7, { p: [0, 0.62, -0.3], r: [72, 0, 0], n: [-20, 0, 0], f: [0.3, 0.07, 0, 0, 24], k: [1, 0.2, 1], h: ['w', 0.11, 0.31, 0.16] }, 'Down'),
  pose(HINGE, 0.8, { p: [0, 0.62, -0.3], r: [72, 0, 0], n: [-20, 0, 0], f: [0.3, 0.07, 0, 0, 24], k: [1, 0.2, 1], h: ['w', 0.11, 0.31, 0.16], hl: ['c', -0.01, -0.2, 0.14], el: [0.4, 0, -1] }, 'Row')),
  'Start with both weights on the floor', 'Push down on one as you row the other', 'Keep your back flat');
const GU: Partial<Frame> = { al: [0, 1, 0] };
x('get-up', 'Turkish get-up', 'full', 'shoulders abs', 'glutes quads obliques', 'str core', { db: 'one', kb: 'only', load: 18, lv: 3, each: 1, cam: 52 }, (() => {
  const lie = pose(SUP, 1.6, { ...GU, hl: ['s', 0.02, 0.53, 0.0], el: [1, 0, 0], fl: [0.16, 0.07, 0.42, 0, 6], fr: [-0.16, 0.09, 0.82, -75, -8], hr: ['w', -0.62, 0.05, -0.34], er: [0, 0, -1] }, 'Lie back'),
    elbow = pose(SUP, 1.4, { ...GU, p: [0, 0.12, 0], r: [-48, -8, -14], s: [10, 0, 0], n: [0, 20, 0], hl: ['s', 0.02, 0.53, 0.0], el: [1, 0, 0], fl: [0.16, 0.07, 0.44, 0, 6], fr: [-0.16, 0.09, 0.84, -75, -8], hr: ['w', -0.5, 0.05, -0.12], er: [0, -0.3, -1] }, 'To elbow'),
    hand = pose(SUP, 1.2, { ...GU, p: [0, 0.13, 0], r: [-26, -8, -12], s: [8, 0, 0], n: [0, 20, 0], hl: ['s', 0.02, 0.53, 0.0], el: [1, 0, 0], fl: [0.16, 0.07, 0.46, 0, 6], fr: [-0.16, 0.09, 0.84, -75, -8], hr: ['w', -0.42, 0.05, -0.34], er: [-0.4, 0, -1] }, 'To hand'),
    kneel = pose(LUNGE, 1.6, { p: [0, 0.48, 0.02], r: [4, 0, 0], fl: [0.13, 0.07, 0.42, 0, 4], fr: [-0.12, 0.12, -0.4, 80, 0], hl: OVER, el: EL_UP, al: [-1, 0, 0], hr: FREE_R }, 'To knee'),
    up = pose(STAND, 1.4, { p: [0, 0.915, 0.36], fl: [0.13, 0.07, 0.42, 0, 4], fr: [-0.12, 0.07, 0.36, 0, -4], ...UP1, hr: FREE_R }, 'Stand up');
  return [lie, elbow, hand, kneel, up, pose(kneel, 1.6, {}, 'Knee down'), pose(hand, 1.6, {}, 'Sit'), pose(elbow, 1.2, {}, 'To elbow')]; })(),
  'Keep your arm straight up the whole time', 'Watch the weight until you stand', 'Take each step slowly');
x('goblet-lunge', 'Goblet lateral lunge', 'lunge', 'glutes quads', 'hamstrings abs', 'str hiit', { rpc: 2, db: 'goblet', load: 25, lv: 2, cam: 14 }, alt(pose(STAND, 1, GOBLET, 'Push back'), pose(STAND, 1.3, { p: [0.36, 0.52, -0.2], r: [32, 0, 0], n: [-15, 0, 0], ...GOBLET, fl: [0.5, 0.07, 0.02, 0, 10], fr: [-0.1, 0.07, 0, 0, -5], kr: [0, 0.3, 1] }, 'Step wide')),
  'Hold the weight at your chest', 'Sit back into the bent leg', 'Push off hard to stand');
x('goblet-march', 'Goblet march', 'core', 'abs quads', 'shoulders glutes', 'core str hiit', { rpc: 2, db: 'goblet', load: 30, cam: 35 }, alt(pose(STAND, 0.6, GOBLET, 'Tall'), pose(STAND, 0.8, { ...GOBLET, fl: [0.1, 0.6, 0.32, 5, 0], kl: [0, 0.4, 1] }, 'March')),
  'Hold the weight at your chest', 'Lift each knee to hip height', 'Do not lean back');
x('rack-squat', 'Single-rack squat', 'squat', 'quads glutes', 'abs obliques', 'str hiit', { db: 'one', load: 30, lv: 2, each: 1, cam: 38 }, [pose(SQTOP, 1.2, { ...RACK1, hr: ['c', -0.1, -0.1, 0.26] }, 'Drive up'), pose(SQUAT, 1.7, { ...RACK1, r: [30, 0, 0], p: [0, 0.46, -0.2], hr: ['c', -0.1, 0, 0.46] }, 'Lower')],
  'Hold the weight at one shoulder', 'Do not lean to the side', 'Push through both feet evenly');
x('rack-lunge', 'Racked reverse lunge', 'lunge', 'quads glutes', 'abs hamstrings', 'str hiit', { db: 'one', load: 25, lv: 2, each: 1, cam: 52 }, [pose(STAND, 1.1, { ...RACK1, hr: FREE_R }, 'Drive up'), pose(mirrorFrame(LUNGE), 1.4, { ...RACK1, hr: FREE_R }, 'Step back')],
  'Weight stays at your shoulder', 'Step back with the loaded side', 'Stand up without tipping');
x('suitcase-deadlift', 'Suitcase deadlift', 'hinge', 'glutes obliques', 'hamstrings back', 'str', { db: 'one', load: 45, each: 1, cam: 30 }, [pose(STAND, 1.1, { hl: ['s', 0.09, -0.53, 0.02], hr: ['s', -0.09, -0.52, 0.02] }, 'Stand up'), pose(HINGE, 1.6, { p: [0, 0.6, -0.24], r: [48, 0, 0], hl: ['s', 0.12, -0.52, -0.06], hr: ['s', -0.12, -0.45, 0.05] }, 'Lower')],
  'Weight starts beside your foot', 'Keep your shoulders level', 'Squeeze the free fist to brace');
x('one-arm-press', 'One-arm overhead press', 'press', 'shoulders triceps', 'abs obliques', 'str hiit', { db: 'one', load: 25, each: 1, cam: 25 }, [pose(STAND, 1.1, { ...UP1, hr: FREE_R }, 'Press'), pose(STAND, 1.6, { ...RACK1, hr: FREE_R }, 'Lower')],
  'Grip the floor with your feet', 'Press without leaning', 'Finish with your arm by your ear');
x('one-arm-thruster', 'One-arm thruster', 'full', 'quads shoulders glutes', 'triceps abs', 'str hiit pow', { db: 'one', load: 22, lv: 2, each: 1, cam: 38 }, [pose(SQUAT, 1.1, { ...RACK1, r: [30, 0, 0], p: [0, 0.46, -0.2], hr: ['c', -0.1, 0, 0.46] }, 'Lower'), pose(SQTOP, 0.6, { ...RACK1, hr: FREE_R, ease: 'in' }, 'Drive'), pose(SQTOP, 0.5, { ...UP1, hr: FREE_R, ease: 'out' }, 'Press'), pose(SQTOP, 0.6, { ...RACK1, hr: FREE_R }, 'To shoulder')],
  'Use your legs to start the press', 'Reach your free arm out for balance', 'Bring it to your shoulder before you squat');
x('overhead-march', 'Overhead march', 'core', 'shoulders abs', 'obliques quads', 'core str', { db: 'one', load: 20, lv: 2, each: 1, cam: 30 }, [pose(STAND, 0.6, { ...UP1, hr: FREE_R }, 'Tall'), pose(STAND, 0.7, { ...UP1, hr: FREE_R, fl: [0.1, 0.6, 0.32, 5, 0], kl: [0, 0.4, 1] }, 'March'), pose(STAND, 0.6, { ...UP1, hr: FREE_R }, 'Tall'), pose(STAND, 0.7, { ...UP1, hr: FREE_R, fr: [-0.1, 0.6, 0.32, 5, 0], kr: [0, 0.4, 1] }, 'March')],
  'Lock your arm straight overhead', 'Keep your ribs down', 'March slowly');
x('calf-raise', 'Standing calf raise', 'squat', 'calves', '', 'str hiit warm', { db: 'two', load: 40, cam: 62 }, [pose(STAND, 1.2, HANG, 'Lower'), pose(STAND, 1, { ...HANG, p: [0, 0.99, 0.03], f: [0.1, 0.15, 0, 40, 6] }, 'Rise')],
  'Press through your big toes', 'Pause at the top', 'Lower slowly all the way down');

/* ---------- Calisthenics ---------- */
const HANGB = pose(null, 1, { p: [0, 1.17, -0.03], n: [-6, 0, 0], h: ['w', 0.3, 2.2, 0], e: [1, 0, 0.2], a: [-1, 0, 0], f: [0.07, 0.36, -0.2, 40, 0] });
const PULLED = pose(HANGB, 1, { p: [0, 1.58, -0.13], r: [8, 0, 0], s: [-10, 0, 0], e: [0.8, -1, 0.1], f: [0.07, 0.78, -0.34, 45, 0] });
x('pull-up', 'Pull-up', 'pull', 'back biceps', 'abs shoulders', 'str hiit', { rig: 'bar', lv: 3, cam: 150 }, [pose(HANGB, 1.6, {}, 'Lower'), pose(PULLED, 1.1, {}, 'Pull')],
  'Start from a straight-arm hang', 'Drive your elbows to your ribs', 'Get your chin over the bar');
x('chin-up', 'Chin-up', 'pull', 'back biceps', 'abs', 'str hiit', { rig: 'bar', lv: 2, cam: 40 }, [pose(HANGB, 1.6, { h: ['w', 0.2, 2.2, 0], a: [1, 0, 0], e: [0.4, 0, 1] }, 'Lower'), pose(PULLED, 1.1, { h: ['w', 0.2, 2.2, 0], a: [1, 0, 0], e: [0.2, -1, 0.5] }, 'Pull')],
  'Palms face you, hands shoulder-width', 'Pull your chest toward the bar', 'Lower all the way each time');
x('scap-pull', 'Scapular pull-up', 'pull', 'back', 'shoulders', 'str warm', { rig: 'bar', cam: 150 }, [pose(HANGB, 1.1, {}, 'Relax'), pose(HANGB, 0.9, { p: [0, 1.225, -0.05], f: [0.07, 0.415, -0.24, 40, 0], e: [1, -0.6, 0.2] }, 'Shoulders down')],
  'Keep your arms straight', 'Pull your shoulders away from your ears', 'Small move, slow control');
x('dead-hang', 'Dead hang', 'pull', 'back', 'shoulders abs', 'str mob', { rig: 'bar', hold: 1, cam: 150 }, breathe(HANGB),
  'Grip the bar with your whole hand', 'Let your spine get long', 'Breathe and keep your ribs down');
x('hanging-knee-raise', 'Hanging knee raise', 'core', 'abs', 'quads obliques', 'core str hiit', { rig: 'bar', lv: 2, cam: 60 }, [pose(HANGB, 1.3, { f: [0.07, 0.33, 0.02, 40, 0] }, 'Lower'), pose(HANGB, 1, { r: [-34, 0, 0], s: [26, 0, 0], p: [0, 1.19, 0.05], f: [0.08, 1.02, 0.34, 20, 0], k: [0, 1, 0.4] }, 'Knees up')],
  'Curl your knees to your chest', 'Do not swing', 'Lower slowly to stay still');
x('hanging-leg-raise', 'Hanging leg raise', 'core', 'abs', 'quads', 'core str', { rig: 'bar', lv: 3, cam: 72 }, [pose(HANGB, 1.5, { f: [0.06, 0.33, 0.04, 40, 0] }, 'Lower'), pose(HANGB, 1.1, { r: [-30, 0, 0], s: [22, 0, 0], p: [0, 1.18, 0.02], f: [0.06, 1.3, 0.84, -60, 0], arc: true, k: [0, 1, 0] }, 'Legs up')],
  'Keep your legs nearly straight', 'Lift with your stomach, not a swing', 'Take three seconds to lower');
const DIPTOP = pose(null, 1, { p: [0, 1.16, -0.02], r: [6, 0, 0], h: ['w', 0.29, 1.1, 0], e: [0.3, 0, -1], f: [0.07, 0.46, -0.36, 80, 0], k: [0, -0.3, 1] });
x('dip', 'Parallel bar dip', 'push', 'chest triceps', 'shoulders', 'str hiit', { rig: 'dips', lv: 3, cam: 52 }, [pose(DIPTOP, 1, {}, 'Press'), pose(DIPTOP, 1.5, { p: [0, 0.89, -0.09], r: [22, 0, 0], n: [-10, 0, 0], f: [0.07, 0.24, -0.5, 85, 0], e: [0.35, 0.2, -1] }, 'Lower')],
  'Lean forward slightly', 'Lower until your elbows are square', 'Press until your arms are straight');
x('dip-support', 'Dip bar support hold', 'press', 'triceps shoulders', 'abs', 'str core', { rig: 'dips', hold: 1, cam: 45 }, breathe(DIPTOP, 0.004),
  'Lock your elbows', 'Push your shoulders down', 'Squeeze your legs together');
x('bar-knee-raise', 'Support knee raise', 'core', 'abs', 'triceps quads', 'core hiit str', { rig: 'dips', lv: 2, cam: 58 }, [pose(DIPTOP, 1.2, { r: [0, 0, 0], f: [0.07, 0.34, 0.06, 40, 0] }, 'Lower'), pose(DIPTOP, 0.9, { r: [-14, 0, 0], s: [16, 0, 0], f: [0.08, 0.98, 0.36, 15, 0], k: [0, 1, 0.4] }, 'Knees up')],
  'Hold yourself tall on straight arms', 'Bring your knees to your chest', 'Lower without swinging');
x('l-sit', 'L-sit', 'core', 'abs quads', 'triceps', 'core str', { rig: 'dips', hold: 1, lv: 3, cam: 64 }, breathe(pose(DIPTOP, 1, { r: [-8, 0, 0], s: [10, 0, 0], f: [0.06, 1.12, 0.84, -65, 0], k: [0, 1, 0] }), 0.004),
  'Push down hard into the bars', 'Lift your legs level with your hips', 'Point your toes and breathe');
x('wide-pushup', 'Wide push-up', 'push', 'chest', 'shoulders triceps', 'str hiit', { lv: 2, cam: 40 }, [pose(PLANK, 0.8, { p: [0, 0.42, 0.03], h: ['w', 0.36, 0.045, 0.5] }, 'Press'), pose(PUSHLOW, 1.1, { h: ['w', 0.38, 0.045, 0.48], e: [1, 0, -0.5] }, 'Lower')],
  'Set your hands wider than your shoulders', 'Keep your body straight', 'Lower with control');
x('archer-pushup', 'Archer push-up', 'push', 'chest triceps', 'shoulders abs', 'str', { rpc: 2, lv: 3, cam: 30 }, alt(pose(PLANK, 1, { p: [0, 0.38, 0.03], h: ['w', 0.44, 0.045, 0.5], f: [0.2, 0.13, -0.74, 62, 0] }, 'Press'), pose(PUSHLOW, 1.4, { p: [0.14, 0.22, 0.05], h: ['w', 0.44, 0.045, 0.5], f: [0.2, 0.13, -0.74, 62, 0], er: [-0.6, 0, -1] }, 'Shift')),
  'Set your hands very wide', 'Slide toward one hand as you lower', 'Keep the other arm straight');
x('decline-pushup', 'Decline push-up', 'push', 'chest shoulders', 'triceps abs', 'str hiit', { seat: 'bench chair', bench: [0, -0.86, 90], lv: 2, cam: 66 }, [pose(PLANK, 0.8, { p: [0, 0.6, 0.0], r: [84, 0, 0], h: ['w', 0.2, 0.045, 0.44], f: [0.09, 0.54, -0.82, 75, 0] }, 'Press'), pose(PLANK, 1.2, { p: [0, 0.4, 0.04], r: [98, 0, 0], h: ['w', 0.2, 0.045, 0.42], f: [0.09, 0.53, -0.8, 75, 0], e: [0.8, -0.6, -0.5] }, 'Lower')],
  'Rest your toes on the bench', 'Keep your hips in line', 'Lower your chest, not your head');
x('hindu-pushup', 'Hindu push-up', 'push', 'chest shoulders', 'triceps lowerback', 'str hiit', { lv: 2, cam: 70 }, [
  pose(PLANK, 1, { p: [0, 0.76, -0.22], r: [122, 0, 0], f: [0.16, 0.13, -0.72, 45, 0], h: ['w', 0.2, 0.045, 0.52] }, 'Hips up'), pose(PUSHLOW, 0.9, { p: [0, 0.27, -0.02], r: [96, 0, 0], f: [0.16, 0.13, -0.72, 62, 0], h: ['w', 0.2, 0.045, 0.5] }, 'Dive'),
  pose(PLANK, 0.9, { p: [0, 0.2, 0.1], r: [62, 0, 0], s: [-34, 0, 0], n: [-14, 0, 0], f: [0.16, 0.13, -0.7, 70, 0], h: ['w', 0.2, 0.045, 0.5] }, 'Chest up')],
  'Start with your hips high', 'Scoop your chest between your hands', 'Finish looking forward');
x('floor-dip', 'Floor dip', 'arms', 'triceps', 'shoulders glutes', 'str hiit', { cam: 65 }, [pose(SIT, 0.8, { p: [0, 0.32, 0], r: [-30, 0, 0], s: [0, 0, 0], f: [0.12, 0.07, 0.42, 0, 0], h: ['w', 0.22, 0.045, -0.34], e: [0.2, 0, -1], flat: 1 }, 'Press up'), pose(SIT, 1.1, { p: [0, 0.2, -0.04], r: [-34, 0, 0], s: [0, 0, 0], f: [0.12, 0.07, 0.42, 0, 0], h: ['w', 0.22, 0.045, -0.34], e: [0.2, 0.1, -1], flat: 1 }, 'Lower')],
  'Hands behind you, fingers forward', 'Bend your elbows straight back', 'Keep your hips off the floor');
x('pistol-squat', 'Pistol squat', 'squat', 'quads glutes', 'hamstrings abs', 'str', { each: 1, lv: 3, cam: 62 }, [pose(STAND, 1.2, { h: ['s', -0.05, -0.1, 0.5], fl: [0.03, 0.07, 0, 0, 4], fr: [-0.09, 0.3, 0.5, -20, 0] }, 'Stand up'), pose(STAND, 1.9, { p: [0.02, 0.33, -0.2], r: [36, 0, 0], s: [14, 0, 0], n: [-20, 0, 0], h: ['s', -0.05, 0.0, 0.53], fl: [0.03, 0.07, 0, 0, 4], fr: [-0.09, 0.32, 0.6, -40, 0], kr: [0, 1, 0.2] }, 'Lower')],
  'Hold a doorframe if you need to', 'Keep your heel down', 'Reach forward for balance');
x('cossack-squat', 'Cossack squat', 'lunge', 'glutes quads', 'hamstrings', 'str hiit mob', { rpc: 2, lv: 2, cam: 12 }, alt(pose(STAND, 0.9, { p: [0, 0.8, -0.04], f: [0.44, 0.07, 0, 0, 20], h: CLASP }, 'Centre'), pose(STAND, 1.4, { p: [0.32, 0.4, -0.18], r: [34, 0, 0], n: [-16, 0, 0], h: CLASP, fl: [0.44, 0.07, 0, 0, 24], fr: [-0.44, 0.09, 0, -30, -14], kr: [0, 1, 0.3] }, 'Sit to side')),
  'Take a very wide stance', 'Sit deep over one leg', 'Keep the other leg straight, toes up');
x('bear-crawl', 'Bear crawl steps', 'full', 'shoulders quads abs', 'triceps glutes', 'hiit cardio core', { rpc: 2, lv: 2, cam: 50 }, (() => { const b = pose(QUAD, 0.45, { p: [0, 0.52, -0.2], r: [80, 0, 0], f: [0.12, 0.13, -0.56, 62, 0], k: [0, -0.4, 1] }); return alt(pose(b, 0.4, {}, 'Set'), pose(b, 0.45, { hl: ['w', 0.19, 0.12, 0.46], fr: [-0.12, 0.2, -0.36, 55, 0] }, 'Step')); })(),
  'Hover your knees just off the floor', 'Move opposite hand and foot', 'Keep your back flat like a table');
x('prone-pulldown', 'Prone pulldown', 'pull', 'back', 'lowerback shoulders', 'str core hiit warm', { cam: 48 }, [pose(PRONE, 1.1, { s: [-16, 0, 0], h: ['c', 0.06, 0.52, 0.0] }, 'Reach'), pose(PRONE, 1.1, { s: [-20, 0, 0], h: ['c', 0.2, -0.02, -0.02], e: [0.6, -1, -0.3] }, 'Pull')],
  'Lift your chest slightly', 'Pull your elbows down to your ribs', 'Squeeze your back, then reach');


/* ---------- Calves, lower back and arms ---------- */
x('sl-calf-raise', 'Single-leg calf raise', 'squat', 'calves', '', 'str hiit', { db: 'one', load: 25, each: 1, cam: 62 }, [pose(STAND, 1.2, { p: [0.05, 0.91, 0], hl: ['s', 0.09, -0.53, 0.02], fl: [0.06, 0.07, 0, 0, 4], fr: [-0.08, 0.26, -0.26, 60, 0] }, 'Lower'), pose(STAND, 1, { p: [0.05, 0.985, 0.03], hl: ['s', 0.09, -0.53, 0.02], fl: [0.06, 0.15, 0, 40, 4], fr: [-0.08, 0.34, -0.26, 60, 0] }, 'Rise')],
  'Touch a wall for balance', 'Rise onto your big toe', 'Lower until your heel is down');
x('sumo-calf-raise', 'Sumo calf raise', 'squat', 'calves glutes', 'quads', 'str hiit', { db: 'swing', load: 40, cam: 24 }, [pose(STAND, 1.1, { f: [0.34, 0.07, 0, 0, 38], p: [0, 0.52, -0.05], r: [12, 0, 0], h: ['s', -0.15, -0.5, 0.1] }, 'Heels down'), pose(STAND, 0.9, { f: [0.34, 0.14, 0, 36, 38], p: [0, 0.59, -0.02], r: [12, 0, 0], h: ['s', -0.15, -0.5, 0.1] }, 'Heels up')],
  'Stay low in a wide squat', 'Lift your heels as high as you can', 'Keep your knees pressed out');
x('calf-pulse', 'Calf raise pulse', 'squat', 'calves', '', 'hiit warm', { cam: 62 }, [pose(STAND, 0.45, { p: [0, 0.955, 0.03], f: [0.1, 0.115, 0, 24, 6], h: HIPS, e: [1, -0.2, -0.6] }, 'Down a little'), pose(STAND, 0.45, { p: [0, 0.995, 0.03], f: [0.1, 0.155, 0, 42, 6], h: HIPS, e: [1, -0.2, -0.6] }, 'Up')],
  'Stay high on your toes', 'Small, quick pulses', 'Keep your ankles straight');
x('db-good-morning', 'Goblet good morning', 'hinge', 'lowerback hamstrings', 'glutes', 'str', { db: 'goblet', load: 25, cam: 115 }, [pose(STAND, 1.1, GOBLET, 'Stand tall'), pose(HINGE, 1.8, { ...GOBLET, r: [66, 0, 0] }, 'Hinge')],
  'Hug the weight to your chest', 'Push your hips straight back', 'Keep your back long and flat');
x('superman-hold', 'Superman hold', 'core', 'lowerback', 'glutes back', 'core str', { hold: 1, cam: 70 }, breathe(pose(PRONE, 1, { r: [84, 0, 0], s: [-26, 0, 0], h: ['c', 0.02, 0.52, 0.06], f: [0.1, 0.24, -0.83, 150, 0] }), 0.003),
  'Lift your chest and legs', 'Reach long, not high', 'Keep breathing');
x('swimmer', 'Swimmer', 'core', 'lowerback back', 'glutes shoulders', 'core hiit str', { rpc: 2, cam: 66 }, alt(pose(PRONE, 0.6, { s: [-16, 0, 0], hl: ['c', 0.02, 0.51, 0.1], hr: ['c', -0.02, 0.53, -0.06], fl: [0.09, 0.12, -0.85, 155, 0], fr: [-0.09, 0.27, -0.82, 150, 0] }, 'Switch')),
  'Lift opposite arm and leg', 'Keep your chest off the floor', 'Move in a steady rhythm');
x('cross-curl', 'Cross-body curl', 'arms', 'biceps', '', 'str hiit', { rpc: 2, db: 'two', load: 22, cam: 30 }, alt(pose(STAND, 0.9, { h: ['c', 0.05, -0.53, 0.05] }, 'Lower'), pose(STAND, 0.9, { h: ['c', 0.05, -0.53, 0.05], hl: ['c', -0.18, -0.1, 0.2], el: [0.1, -1, -0.1], al: [-0.2, 0.7, -0.6] }, 'Curl')),
  'Curl toward the opposite shoulder', 'Keep your elbow at your side', 'Lower slowly before you switch');

/* ---------- Beginner chest ---------- */
x('wide-knee-pushup', 'Wide knee push-up', 'push', 'chest', 'shoulders triceps', 'str hiit', { cam: 44 }, [pose(kp, 0.8, { h: ['w', 0.34, 0.045, 0.5] }, 'Press'), pose(kp, 1.2, { p: [0, 0.19, 0.03], r: [84, 0, 0], h: ['w', 0.36, 0.045, 0.48], e: [1, 0, -0.5] }, 'Lower')],
  'Set your hands wider than your shoulders', 'Lower your chest between your hands', 'Squeeze your chest as you press');
x('release-pushup', 'Knee release push-up', 'push', 'chest', 'triceps back', 'str hiit', { cam: 62 }, [
  pose(kp, 0.9, {}, 'Press'), pose(kp, 1.3, { p: [0, 0.14, 0.03], r: [88, 0, 0], e: [0.8, -0.6, -0.5] }, 'Lower'), pose(kp, 0.5, { p: [0, 0.14, 0.03], r: [88, 0, 0], hl: ['w', 0.22, 0.11, 0.38], hr: ['w', -0.22, 0.11, 0.38], e: [0.6, 0.2, -1] }, 'Lift hands'), pose(kp, 0.5, { p: [0, 0.14, 0.03], r: [88, 0, 0], e: [0.8, -0.6, -0.5] }, 'Hands down')],
  'Lower all the way to the floor', 'Lift both hands for a moment', 'Press up in one piece');

/* ---------- Suspension trainer and rings ---------- */
// The straps hang from `at` and run to the hands or feet. The body leans, so the hips sit off the line of the feet.
const LEANB = pose(null, 1, { p: [0, 0.76, -0.27], r: [-34, 0, 0], n: [10, 0, 0], f: [0.09, 0.07, 0.24, -14, 4], h: ['s', 0.0, 0.16, 0.52], e: [0.4, -1, 0], a: [-0.2, 1, 0] });
const LEANF = pose(null, 1, { p: [0, 0.76, 0.17], r: [32, 0, 0], n: [-10, 0, 0], f: [0.09, 0.13, -0.32, 36, 0], h: ['c', 0.02, -0.02, 0.54], e: [0.9, -0.4, -0.2], a: [-1, 0, 0] });
const FEET = { ...PLANK, fl: [0.07, 0.32, -0.8, 80, 0], fr: [-0.07, 0.32, -0.8, 80, 0] } as Frame;
const st = (o: Opt, z: number, y = 2.3): Opt => ({ rig: 'straps', at: [0, y, z], ...o });
x('sus-row', 'Suspension row', 'pull', 'back', 'biceps shoulders', 'str hiit', st({ cam: 62 }, 0.75), [pose(LEANB, 1.3, {}, 'Lower'), pose(LEANB, 1, { p: [0, 0.83, -0.1], r: [-18, 0, 0], h: ['c', 0.06, -0.24, 0.12], e: [0.2, -0.5, -1] }, 'Pull')],
  'Keep your body in one straight line', 'Pull the strap handles to your ribs', 'Walk your feet forward to make it harder');
x('sus-press', 'Suspension chest press', 'push', 'chest triceps', 'shoulders abs', 'str hiit', st({ cam: 56 }, -0.75), [pose(LEANF, 1, {}, 'Press'), pose(LEANF, 1.4, { p: [0, 0.7, 0.25], r: [44, 0, 0], h: ['c', 0.12, -0.1, 0.16], e: [1, -0.2, -0.6] }, 'Lower')],
  'Hold the strap handles at chest height', 'Lower your chest between your hands', 'Stand taller to make it easier');
x('sus-fly', 'Suspension chest fly', 'push', 'chest', 'shoulders abs', 'str', st({ lv: 2, cam: 36 }, -0.75), [pose(LEANF, 1.1, { h: ['c', -0.1, -0.02, 0.53], a: [0, 1, 0] }, 'Squeeze'), pose(LEANF, 1.6, { p: [0, 0.72, 0.23], r: [40, 0, 0], h: ['c', 0.42, -0.06, 0.22], e: [0.5, -0.6, -0.8], a: [0, 1, 0] }, 'Open')],
  'Keep a small bend in your elbows', 'Open your arms until you feel a stretch', 'Hug the strap handles back together');
x('sus-curl', 'Suspension curl', 'arms', 'biceps', 'back', 'str hiit', st({ cam: 62 }, 0.75), [pose(LEANB, 1.3, { a: [1, 0.2, 0] }, 'Lower'), pose(LEANB, 1, { p: [0, 0.82, -0.12], r: [-20, 0, 0], h: ['c', -0.08, 0.1, 0.18], e: [0.1, 0.1, 1], a: [1, 0, 0] }, 'Curl')],
  'Turn your palms up', 'Curl the strap handles to your forehead', 'Keep your elbows high and still');
x('sus-triceps', 'Suspension triceps press', 'arms', 'triceps', 'abs shoulders', 'str hiit', st({ cam: 62 }, -0.75), [pose(LEANF, 1, { h: ['c', -0.02, 0.18, 0.5] }, 'Press'), pose(LEANF, 1.4, { p: [0, 0.7, 0.25], r: [44, 0, 0], h: ['c', -0.04, 0.2, 0.06], e: [0.1, 0.3, 1] }, 'Lower')],
  'Bend only at your elbows', 'Bring your forehead to your hands', 'Press until your arms are straight');
x('sus-y', 'Suspension Y raise', 'press', 'shoulders back', 'triceps', 'str', st({ lv: 2, cam: 58 }, 0.75), [pose(LEANB, 1.4, { h: ['s', -0.05, 0.16, 0.52], a: [0, 1, 0] }, 'Lower'), pose(LEANB, 1.1, { p: [0, 0.86, -0.07], r: [-12, 0, 0], h: ['c', 0.24, 0.48, 0.02], e: [0.8, 0, -0.6], a: [0, 0, -1] }, 'Raise')],
  'Keep your arms straight', 'Lift your hands up and out into a Y', 'Do not let your hips sag');
x('sus-squat', 'Suspension squat', 'squat', 'quads glutes', 'back', 'str hiit warm', st({ cam: 62 }, 0.8), [pose(SQTOP, 1, { p: [0, 0.905, -0.03], h: ['s', -0.05, -0.18, 0.44], a: [-0.2, 1, 0] }, 'Drive up'), pose(SQUAT, 1.4, { p: [0, 0.36, -0.3], r: [26, 0, 0], h: ['s', -0.05, 0.12, 0.5], a: [-0.2, 1, 0] }, 'Lower')],
  'Hold the strap handles for balance', 'Sit back as deep as you can', 'Push with your legs, not your arms');
x('sus-lunge', 'Suspension split squat', 'lunge', 'quads glutes', 'hamstrings abs', 'str hiit', st({ each: 1, lv: 2, cam: 62, on: 'R' }, -0.5), [
  pose(SPLIT, 1.1, { h: HIPS, e: [1, -0.2, -0.6], p: [0, 0.86, -0.02], fl: [0.08, 0.07, 0.12, 0, 4], fr: [-0.08, 0.42, -0.5, 95, 0] }, 'Drive up'),
  pose(SPLIT, 1.6, { h: HIPS, e: [1, -0.2, -0.6], p: [0, 0.52, -0.12], r: [16, 0, 0], fl: [0.08, 0.07, 0.12, 0, 4], fr: [-0.08, 0.38, -0.76, 95, 0], kr: [0, -1, 0.3] }, 'Lower')],
  'Hook your back foot in the strap', 'Bend your front knee and reach back', 'Keep your weight in the front heel');
x('sus-tuck', 'Suspension knee tuck', 'core', 'abs', 'quads shoulders', 'core hiit str', st({ lv: 2, cam: 66, on: 'feet' }, -0.75), [pose(FEET, 1, { p: [0, 0.46, 0.03], r: [80, 0, 0] }, 'Reach back'), pose(FEET, 0.8, { p: [0, 0.6, 0.03], r: [92, 0, 0], s: [22, 0, 0], f: [0.07, 0.32, -0.28, 80, 0], k: [0, -0.4, 1] }, 'Tuck')],
  'Hang your toes in the straps', 'Pull your knees to your chest', 'Reach back without sagging');
x('sus-pike', 'Suspension pike', 'core', 'abs shoulders', 'quads', 'core str', st({ lv: 3, cam: 68, on: 'feet' }, -0.6), [pose(FEET, 1.2, { p: [0, 0.46, 0.03], r: [80, 0, 0] }, 'Lower'), pose(FEET, 1, { p: [0, 0.88, 0.12], r: [140, 0, 0], h: ['w', 0.2, 0.045, 0.5], f: [0.07, 0.32, -0.42, 70, 0], k: [0, 0, 1] }, 'Pike up')],
  'Hang your toes in the straps', 'Lift your hips and keep your legs straight', 'Look back at your feet');
x('sus-plank', 'Suspension plank', 'core', 'abs', 'shoulders glutes', 'core str', st({ hold: 1, cam: 66, on: 'feet' }, -0.75), breathe(pose(FPLANK, 1, { p: [0, 0.32, 0.02], r: [88, 0, 0], f: [0.07, 0.3, -0.82, 80, 0] }), 0.004),
  'Hang your toes in the straps', 'Squeeze your glutes', 'Keep your hips level');
x('sus-curl-legs', 'Suspension hamstring curl', 'hinge', 'hamstrings glutes', 'lowerback calves', 'str hiit', st({ lv: 2, cam: 66, on: 'feet' }, 0.65), [pose(SUPL, 1.3, { p: [0, 0.22, 0], r: [-100, 0, 0], f: [0.07, 0.3, 0.8, -80, 0] }, 'Reach out'), pose(SUP, 1, { p: [0, 0.32, 0], r: [-108, 0, 0], f: [0.07, 0.3, 0.42, -50, 0], k: [0, 1, 0] }, 'Curl')],
  'Rest your heels in the straps', 'Lift your hips and keep them up', 'Pull your heels toward you');
x('ring-support', 'Ring support hold', 'press', 'triceps shoulders', 'abs chest', 'str core', { rig: 'rings', at: [0, 2.3, 0], lv: 2, hold: 1, cam: 40 }, breathe(pose(DIPTOP, 1, { h: ['w', 0.25, 1.1, 0.02] }), 0.004),
  'Lock your elbows', 'Turn the rings slightly out', 'Hold the rings close to your sides');
x('ring-dip', 'Ring dip', 'push', 'chest triceps', 'shoulders abs', 'str', { rig: 'rings', at: [0, 2.3, 0], lv: 3, cam: 50 }, [pose(DIPTOP, 1.1, { h: ['w', 0.25, 1.1, 0.02] }, 'Press'), pose(DIPTOP, 1.6, { p: [0, 0.89, -0.09], r: [20, 0, 0], n: [-10, 0, 0], h: ['w', 0.27, 1.1, 0.03], f: [0.07, 0.24, -0.5, 85, 0], e: [0.35, 0.2, -1] }, 'Lower')],
  'Keep the rings close to your body', 'Lower until your elbows are square', 'Press and turn the rings out');
const RHANG = pose(HANGB, 1, { p: [0, 0.97, -0.03], h: ['w', 0.24, 2.0, 0], f: [0.07, 0.34, -0.42, 85, 0], k: [0, -0.2, 1] });
x('ring-pull-up', 'Ring pull-up', 'pull', 'back biceps', 'abs shoulders', 'str hiit', { rig: 'rings', at: [0, 2.6, 0], lv: 3, cam: 32 }, [pose(RHANG, 1.6, {}, 'Lower'), pose(RHANG, 1.1, { p: [0, 1.37, -0.11], r: [6, 0, 0], s: [-8, 0, 0], h: ['w', 0.22, 2.0, 0], f: [0.07, 0.74, -0.5, 85, 0], e: [0.4, -1, 0.3], a: [0, 0, -1] }, 'Pull')],
  'Start with straight arms', 'Let the rings turn as you pull', 'Bring your chest up to the rings');
x('ring-tuck', 'Ring knee raise', 'core', 'abs', 'shoulders quads', 'core str hiit', { rig: 'rings', at: [0, 2.6, 0], cam: 58, lv: 2 }, [pose(RHANG, 1.3, { f: [0.07, 0.17, 0.02, 40, 0], k: undefined }, 'Lower'), pose(RHANG, 1, { r: [-34, 0, 0], s: [26, 0, 0], p: [0, 0.99, 0.05], f: [0.08, 0.82, 0.34, 20, 0], k: [0, 1, 0.4] }, 'Knees up')],
  'Hang still before each rep', 'Curl your knees to your chest', 'Lower slowly so you do not swing');

/* ---------- Home gym machine ---------- */
// One stack, five stations. The seat is at 0.46 m and the tower stands behind it, or in front for the pulleys.
const SEAT = pose(null, 1, { p: [0, 0.555, 0], r: [-4, 0, 0], f: [0.15, 0.07, 0.5, 0, 6], h: ['c', 0.06, -0.12, 0.16], e: [1, -0.3, -0.4], a: [-1, 0, 0] });
const FACE = pose(STAND, 1, { f: [0.13, 0.07, 0, 0, 8], p: [0, 0.89, -0.03], r: [6, 0, 0] });
const gym = (station: Station, load: number, o: Opt = {}): Opt => ({ rig: 'gym', station, load, ...o });
x('gym-press', 'Machine chest press', 'push', 'chest triceps', 'shoulders', 'str hiit', gym('press', 70, { cam: 48 }), [pose(SEAT, 1.5, { h: ['c', 0.1, -0.14, 0.17] }, 'Return'), pose(SEAT, 1.1, { h: ['c', 0.0, -0.1, 0.52] }, 'Press')],
  'Set your back flat on the pad', 'Press until your arms are nearly straight', 'Return without letting the stack touch');
x('gym-fly', 'Machine chest fly', 'push', 'chest', 'shoulders', 'str hiit', gym('fly', 50, { cam: 32 }), [pose(SEAT, 1.5, { h: ['c', 0.36, 0.14, 0.14], e: [1, -0.5, 0], a: [0, 0, -1] }, 'Open'), pose(SEAT, 1.1, { h: ['c', -0.12, 0.14, 0.34], e: [0.7, -0.7, 0.7], a: [-1, 0.2, 0] }, 'Squeeze')],
  'Rest your forearms on the pads', 'Bring your elbows together', 'Open slowly until you feel a stretch');
x('gym-pulldown', 'Lat pulldown', 'pull', 'back', 'biceps shoulders', 'str hiit', gym('lat', 75, { cam: 140 }), [pose(SEAT, 1.5, { r: [2, 0, 0], h: ['c', 0.17, 0.48, 0.1], e: [1, -0.3, 0], n: [-8, 0, 0] }, 'Reach'), pose(SEAT, 1.1, { r: [-14, 0, 0], n: [-6, 0, 0], h: ['c', 0.19, 0.0, 0.2], e: [0.6, -1, -0.2] }, 'Pull')],
  'Grip wider than your shoulders', 'Pull the bar to your upper chest', 'Let your arms go long at the top');
x('gym-close-pulldown', 'Close-grip pulldown', 'pull', 'back biceps', 'shoulders', 'str hiit', gym('lat', 75, { cam: 44 }), [pose(SEAT, 1.5, { r: [2, 0, 0], h: ['c', -0.04, 0.5, 0.12], a: [1, 0, 0], e: [0.3, 0, 1], n: [-8, 0, 0] }, 'Reach'), pose(SEAT, 1.1, { r: [-14, 0, 0], n: [-6, 0, 0], h: ['c', -0.04, -0.06, 0.24], a: [1, 0, 0], e: [0.2, -1, 0] }, 'Pull')],
  'Turn your palms toward you', 'Drive your elbows to your hips', 'Keep your chest lifted');
x('gym-pushdown', 'Cable pushdown', 'arms', 'triceps', 'shoulders', 'str hiit', gym('lat', 40, { cam: 62 }), [pose(FACE, 1.3, { h: ['c', -0.05, -0.16, 0.3], e: [0.1, -1, -0.2], a: [-1, 0, 0] }, 'Return'), pose(FACE, 0.9, { h: ['c', -0.05, -0.5, 0.18], e: [0.1, -0.6, -1], a: [-1, 0, 0] }, 'Press')],
  'Pin your elbows to your sides', 'Press the bar down until your arms lock', 'Return only to chest height');
x('gym-straight-pull', 'Straight-arm pulldown', 'pull', 'back', 'triceps abs', 'str', gym('lat', 40, { lv: 2, cam: 62 }), [pose(FACE, 1.5, { r: [18, 0, 0], p: [0, 0.88, -0.1], h: ['s', 0.0, 0.2, 0.5], a: [-1, 0, 0] }, 'Reach'), pose(FACE, 1.1, { r: [12, 0, 0], p: [0, 0.88, -0.08], h: ['s', -0.02, -0.49, 0.2], a: [-1, 0, 0] }, 'Pull')],
  'Keep your arms long', 'Sweep the bar down to your thighs', 'Squeeze under your armpits');
x('gym-crunch', 'Kneeling cable crunch', 'core', 'abs', 'obliques', 'core str', gym('lat', 50, { cam: 66 }), [pose(KNEEL, 1.4, { r: [6, 0, 0], h: ['c', -0.06, 0.16, 0.14], e: [0.4, -1, 0.4], a: [0, 0, -1] }, 'Rise'), pose(KNEEL, 1.1, { p: [0, 0.43, -0.12], r: [26, 0, 0], s: [58, 0, 0], h: ['c', -0.06, 0.16, 0.14], e: [0.4, -1, 0.4], a: [0, 0, -1] }, 'Crunch')],
  'Hold the bar beside your head', 'Curl your ribs toward your hips', 'Keep your hips still');
x('gym-row', 'Seated cable row', 'pull', 'back', 'biceps', 'str hiit', gym('low', 70, { cam: 62 }), [pose(SIT, 1.5, { r: [8, 0, 0], s: [8, 0, 0], h: ['c', -0.1, -0.12, 0.51], f: [0.1, 0.16, 0.66, -30, 0], k: [0, 1, 0], a: [-0.2, 1, 0] }, 'Reach'), pose(SIT, 1.1, { r: [-10, 0, 0], s: [0, 0, 0], h: ['c', -0.08, -0.26, 0.2], e: [0.2, -0.4, -1], f: [0.1, 0.16, 0.66, -30, 0], k: [0, 1, 0], a: [-0.2, 1, 0] }, 'Pull')],
  'Press your feet into the frame', 'Pull the bar to your stomach', 'Sit tall and squeeze your back');
x('gym-curl', 'Cable curl', 'arms', 'biceps', '', 'str hiit', gym('low', 40, { cam: 58 }), [pose(FACE, 1.4, { h: ['c', 0.0, -0.52, 0.12], a: [1, 0, 0] }, 'Lower'), pose(FACE, 1, { h: ['c', 0.0, -0.08, 0.24], e: [0.1, -1, -0.1], a: [1, 0, 0] }, 'Curl')],
  'Palms up, elbows at your sides', 'Curl the bar to your chest', 'Lower until your arms are straight');
x('gym-upright', 'Cable upright row', 'press', 'shoulders', 'biceps back', 'str', gym('low', 40, { lv: 2, cam: 40 }), [pose(FACE, 1.4, { h: ['c', -0.08, -0.51, 0.14], a: [-1, 0, 0] }, 'Lower'), pose(FACE, 1.1, { h: ['c', -0.06, -0.1, 0.2], e: [1, 0.4, 0.2], a: [-1, 0, 0] }, 'Pull')],
  'Start with the bar at your thighs', 'Lift your elbows out to the sides', 'Stop when your elbows reach your shoulders');
x('gym-pullthrough', 'Cable pull-through', 'hinge', 'glutes hamstrings', 'lowerback', 'str', gym('low', 60, { cam: 72, back: 1 }), [pose(STAND, 1, { f: [0.2, 0.07, 0, 0, 14], h: ['s', -0.12, -0.52, 0.1] }, 'Hips through'), pose(HINGE, 1.7, { f: [0.2, 0.07, 0, 0, 14], p: [0, 0.8, -0.22], r: [68, 0, 0], k: [0.5, 0, 1], h: ['s', -0.13, -0.5, -0.16] }, 'Hinge')],
  'Face away with the bar between your legs', 'Push your hips back', 'Drive your hips forward to stand');
x('gym-kickback', 'Cable glute kickback', 'hinge', 'glutes', 'hamstrings lowerback', 'str hiit', gym('low', 20, { each: 1, cam: 66, on: 'L' }), [pose(STAND, 1.2, { r: [14, 0, 0], p: [-0.03, 0.9, -0.05], h: HIPS, e: [1, -0.2, -0.6], fr: [-0.07, 0.07, 0, 0, -4], fl: [0.09, 0.12, 0.08, 0, 0] }, 'Return'), pose(STAND, 1, { r: [24, 0, 0], p: [-0.03, 0.9, -0.06], h: HIPS, e: [1, -0.2, -0.6], fr: [-0.07, 0.07, 0, 0, -4], fl: [0.09, 0.3, -0.62, 40, 0] }, 'Kick back')],
  'Clip the strap around your ankle', 'Sweep your leg straight back', 'Squeeze your glute, not your lower back');
x('gym-extension', 'Leg extension', 'squat', 'quads', '', 'str hiit', gym('leg', 60, { cam: 62 }), [pose(SEAT, 1.5, { f: [0.1, 0.13, 0.42, 0, 0], h: ['w', 0.23, 0.5, 0.02], e: [0.3, 0, -1], flat: 1 }, 'Lower'), pose(SEAT, 1.1, { f: [0.1, 0.5, 0.86, -60, 0], h: ['w', 0.23, 0.5, 0.02], e: [0.3, 0, -1], flat: 1, k: [0, 1, 0.2], arc: true }, 'Extend')],
  'Hook your ankles behind the roller', 'Straighten your knees all the way', 'Lower for two full seconds');
x('gym-leg-curl', 'Standing leg curl', 'hinge', 'hamstrings', 'calves', 'str', gym('leg', 30, { each: 1, cam: 68, on: 'L' }), [pose(STAND, 1.4, { r: [10, 0, 0], h: ['w', 0.25, 1.1, 0.56], e: [0.6, -0.8, -0.4], a: [0, 1, 0], fr: [-0.09, 0.07, 0, 0, -4], fl: [0.1, 0.1, -0.06, 10, 0] }, 'Lower'), pose(STAND, 1.1, { r: [14, 0, 0], h: ['w', 0.25, 1.1, 0.56], e: [0.6, -0.8, -0.4], a: [0, 1, 0], fr: [-0.09, 0.07, 0, 0, -4], fl: [0.1, 0.52, -0.42, 85, 0], kl: [0, -0.3, 1] }, 'Curl')],
  'Put your heel behind the roller', 'Keep your knees side by side', 'Curl your heel toward your glutes');

/* ---------- Tilted bench and seated ---------- */
const INC = pose(BENCHSUP, 1, { p: [0, 0.55, 0.03], r: [-48, 0, 0], n: [8, 0, 0], h: ['s', 0.02, 0.5, 0.12], e: [0.8, -0.4, -0.3], f: [0.22, 0.07, 0.46, 0, 10] });
const DEC = pose(BENCHSUP, 1, { p: [0, 0.64, 0.02], r: [-107, 0, 0], h: ['s', 0.02, 0.53, 0.02], f: [0.12, 0.44, 0.55, 0, 0], k: [0, 1, 0.3] });
const TALL = pose(null, 1, { p: [0, 0.56, 0], r: [-2, 0, 0], f: [0.17, 0.07, 0.42, 0, 10] });
x('incline-press', 'Incline dumbbell press', 'push', 'chest shoulders', 'triceps', 'str', { db: 'two', load: 35, seat: 'incline', bench: [0, 0, 0], cam: 56 }, [pose(INC, 1.1, {}, 'Press'), pose(INC, 1.8, { h: ['c', 0.18, -0.08, 0.14], e: [0.7, -0.6, -0.8] }, 'Lower')],
  'Set the bench at about 30 to 45 degrees', 'Lower to the top of your chest', 'Press straight up, not forward');
x('incline-fly', 'Incline dumbbell fly', 'push', 'chest', 'shoulders', 'str', { db: 'two', load: 17, lv: 2, seat: 'incline', bench: [0, 0, 0], cam: 44 }, [pose(INC, 1.3, { h: ['s', -0.08, 0.5, 0.1], a: [0, 0, -1] }, 'Hug'), pose(INC, 1.9, { h: ['c', 0.44, 0.0, 0.12], e: [0.4, -0.6, -0.9], a: [0, 0.6, -0.6] }, 'Open')],
  'Keep a small bend in your elbows', 'Open until your chest stretches', 'Hug the weights back together');
x('incline-curl', 'Incline dumbbell curl', 'arms', 'biceps', '', 'str', { db: 'two', load: 20, lv: 2, seat: 'incline', bench: [0, 0, 0], cam: 58 }, [pose(INC, 1.6, { h: ['s', 0.1, -0.53, -0.02], a: [1, 0, 0], e: [0.2, 0, -1] }, 'Lower'), pose(INC, 1.1, { h: ['s', 0.08, -0.08, 0.2], a: [1, 0.3, 0], e: [0.1, -1, 0] }, 'Curl')],
  'Lean back and let your arms hang', 'Curl without moving your elbows', 'Lower until your arms are straight');
x('incline-row', 'Chest-supported row', 'pull', 'back', 'biceps shoulders', 'str', { db: 'two', load: 30, seat: 'incline', bench: [0, -0.02, 180], cam: 62 }, [pose(null, 1.4, { p: [0, 0.71, -0.13], r: [46, 0, 0], n: [-8, 0, 0], f: [0.2, 0.13, -0.55, 45, 4], h: ['s', 0.04, -0.52, 0.03], e: [0.4, 0, -1] }, 'Lower'), pose(null, 1.1, { p: [0, 0.71, -0.13], r: [46, 0, 0], n: [-8, 0, 0], f: [0.2, 0.13, -0.55, 45, 4], h: ['c', 0.12, -0.22, 0.12], e: [0.4, -0.4, -1] }, 'Row')],
  'Rest your chest on the tilted bench', 'Pull your elbows past your ribs', 'Keep your chest down on the pad');
x('decline-press', 'Decline dumbbell press', 'push', 'chest triceps', 'shoulders', 'str', { db: 'two', load: 40, lv: 2, seat: 'decline', bench: [0, 0, 0], cam: 56 }, [pose(DEC, 1.1, {}, 'Press'), pose(DEC, 1.8, { h: ['c', 0.2, -0.17, 0.12], e: [0.6, -0.5, -1] }, 'Lower')],
  'Hook your feet before you lie back', 'Lower to the bottom of your chest', 'Press straight up');
x('decline-situp', 'Decline sit-up', 'core', 'abs', 'quads', 'core str hiit', { lv: 2, seat: 'decline', bench: [0, 0, 0], cam: 66 }, [pose(DEC, 1.5, { h: ['c', -0.1, -0.05, 0.2], e: [0.6, -1, 0.2] }, 'Lower'), pose(DEC, 1.1, { r: [-30, 0, 0], s: [36, 0, 0], h: ['c', -0.1, -0.05, 0.2], e: [0.6, -1, 0.2] }, 'Sit up')],
  'Hook your feet under the pads', 'Curl up one bone at a time', 'Lower slowly and do not flop back');
x('seated-press', 'Seated shoulder press', 'press', 'shoulders', 'triceps', 'str hiit', { db: 'two', load: 25, seat: 'bench chair stool', bench: [0, -0.02, 90], cam: 36 }, [pose(TALL, 1.1, { h: OVER, e: EL_UP, a: [-1, 0, 0] }, 'Press'), pose(TALL, 1.6, { h: ['c', 0.12, 0.08, 0.1], e: [0.8, -1, 0], a: [-1, 0, 0] }, 'Lower')],
  'Sit tall with both feet flat', 'Press without arching your back', 'Lower to ear height');
x('concentration-curl', 'Concentration curl', 'arms', 'biceps', '', 'str', { db: 'one', load: 22, each: 1, seat: 'bench chair stool', bench: [0, -0.02, 90], cam: 24 }, [pose(TALL, 1.6, { f: [0.3, 0.07, 0.36, 0, 24], r: [40, 0, 0], hl: ['w', 0.13, 0.34, 0.42], el: [0.3, 0, -1], al: [0.4, 0.2, 1], hr: ['w', -0.24, 0.6, 0.3] }, 'Lower'), pose(TALL, 1.1, { f: [0.3, 0.07, 0.36, 0, 24], r: [40, 0, 0], hl: ['w', 0.1, 0.74, 0.44], el: [0.5, -1, 0], al: [1, 0.2, 0], hr: ['w', -0.24, 0.6, 0.3] }, 'Curl')],
  'Rest your elbow inside your thigh', 'Curl without swinging', 'Squeeze at the top, then lower slowly');
x('seated-calf', 'Seated calf raise', 'squat', 'calves', '', 'str hiit', { db: 'two', load: 35, seat: 'bench chair stool', bench: [0, -0.02, 90], cam: 62 }, [pose(TALL, 1.2, { f: [0.12, 0.07, 0.36, 0, 4], h: ['w', 0.12, 0.66, 0.28], e: [1, 0, -0.4], a: [-1, 0, 0] }, 'Lower'), pose(TALL, 1, { f: [0.12, 0.15, 0.34, 38, 4], h: ['w', 0.12, 0.735, 0.28], e: [1, 0, -0.4], a: [-1, 0, 0] }, 'Rise')],
  'Rest the weights just above your knees', 'Lift your heels as high as you can', 'Lower slowly for a full stretch');

/* ---------- Stationary bike ---------- */
const CRANK = { y: 0.33, z: 0.27, r: 0.165 };
/** One turn of the pedals in eight steps. */
const ride = (turn: number, o: { up?: number; lean?: number; hands?: Hand } = {}) => Array.from({ length: 8 }, (_, i): Frame => {
  const foot = (a: number): Foot => { const s = Math.sin(a), c = Math.cos(a); return [0.115, CRANK.y - CRANK.r * c + 0.075, CRANK.z + CRANK.r * s - 0.05, 8 + 10 * (1 - s) * 0.5, 0]; }, a = (i / 8) * Math.PI * 2, l = foot(a), r = foot(a + Math.PI), sway = o.up ? Math.sin(a) * 0.03 : 0;
  return pose(null, turn / 8, { p: [sway, 1.0 + (o.up ?? 0), (o.up ? 0.1 : -0.1)], r: [o.lean ?? 30, 0, o.up ? sway * 90 : 0], n: [-(o.lean ?? 30) * 0.5, 0, 0], h: o.hands ?? ['w', 0.2, 1.13, 0.56], e: [0.6, -1, -0.3], a: [-0.6, 0.5, 0.6], fl: l, fr: [-r[0], r[1], r[2], r[3] ?? 0, 0], k: [0, 0.5, 1], ease: 'lin' }, 'Pedal');
});
x('bike-easy', 'Easy spin', 'cardio', 'quads', 'calves glutes', 'cardio warm', { rig: 'bike', cam: 62 }, ride(0.95, { lean: 24 }), 'Set light resistance', 'Relax your shoulders and hands', 'Keep your knees over your feet');
x('bike-steady', 'Steady ride', 'cardio', 'quads', 'hamstrings glutes', 'cardio', { rig: 'bike', cam: 62 }, ride(0.76), 'Add resistance until talking takes effort', 'Push and pull through the whole circle', 'Keep your hips still on the seat');
x('bike-sprint', 'Bike sprint', 'cardio', 'quads', 'hamstrings glutes calves', 'cardio hiit pow', { rig: 'bike', cam: 62 }, ride(0.5, { lean: 40 }), 'Turn the pedals as fast as you can', 'Keep some resistance so you do not bounce', 'Grip lightly and breathe');
x('bike-climb', 'Standing climb', 'cardio', 'quads glutes', 'hamstrings calves', 'cardio hiit', { rig: 'bike', lv: 2, cam: 62 }, ride(1.0, { up: 0.09, lean: 34, hands: ['w', 0.2, 1.13, 0.6] }), 'Add heavy resistance, then stand', 'Keep your hips over the pedals', 'Push each pedal all the way down');
x('bike-seated-climb', 'Seated climb', 'cardio', 'glutes', 'quads hamstrings', 'cardio hiit', { rig: 'bike', cam: 62 }, ride(1.1, { lean: 34 }), 'Add heavy resistance and stay seated', 'Drive through your heels', 'Hold a slow, even rhythm');

/* ---------- Skipping rope ---------- */
const ROPE: Spec = { h: ['c', 0.2, -0.36, 0.16], e: [0.4, -0.8, -0.8], a: [1, 0, 0] };
x('rope-bounce', 'Rope jumps', 'cardio', 'calves', 'shoulders quads', 'cardio hiit', { rig: 'rope', im: 1, cam: 35 }, [pose(STAND, 0.22, { ...ROPE, p: [0, 0.88, 0], f: [0.07, 0.085, 0, 10, 4], ease: 'in' }, 'Bounce'), pose(STAND, 0.22, { ...ROPE, p: [0, 1.0, 0], f: [0.07, 0.2, 0, 34, 4], ease: 'out' }, 'Hop')],
  'Turn the rope from your wrists', 'Small hops, just off the floor', 'Stay on the balls of your feet');
x('rope-step', 'Boxer rope step', 'cardio', 'calves', 'quads shoulders', 'cardio hiit', { rig: 'rope', im: 1, rpc: 2, cam: 35 }, alt(pose(STAND, 0.22, { ...ROPE, p: [0.03, 0.89, 0], fl: [0.08, 0.085, 0, 10, 4], fr: [-0.1, 0.13, 0.1, 10, -4], ease: 'in' }, 'Shift'), pose(STAND, 0.22, { ...ROPE, p: [0, 0.99, 0], fl: [0.08, 0.19, 0, 34, 4], fr: [-0.09, 0.2, 0.05, 24, -4], ease: 'out' }, 'Hop')),
  'Shift your weight from foot to foot', 'Keep each hop low', 'Relax your shoulders');
x('rope-knees', 'Rope high knees', 'cardio', 'calves quads', 'abs shoulders', 'cardio hiit pow', { rig: 'rope', im: 1, rpc: 2, lv: 2, cam: 50 }, alt(pose(STAND, 0.2, { ...ROPE, p: [0, 0.9, 0], fl: [0.08, 0.09, 0, 14, 0], fr: [-0.1, 0.56, 0.24, 18, 0], kr: [0, 0.4, 1], ease: 'in' }, 'Drive'), pose(STAND, 0.16, { ...ROPE, p: [0, 1.0, 0], fl: [0.08, 0.28, 0.06, 34, 0], fr: [-0.1, 0.32, 0.12, 28, 0], ease: 'out' }, 'Switch')),
  'Run in place through the rope', 'Lift your knees to hip height', 'Land softly under your hips');
x('rope-side', 'Side to side rope jumps', 'cardio', 'calves', 'quads shoulders glutes', 'cardio hiit', { rig: 'rope', im: 1, rpc: 2, lv: 2, cam: 18 }, alt(pose(STAND, 0.22, { ...ROPE, p: [0.09, 0.87, 0], f: [0.16, 0.085, 0, 10, 4], fr: [0.03, 0.085, 0, 10, 0], ease: 'in' }, 'Land'), pose(STAND, 0.22, { ...ROPE, p: [0, 1.0, 0], f: [0.07, 0.2, 0, 34, 4], ease: 'out' }, 'Hop')),
  'Keep your feet together', 'Hop a few inches to each side', 'Keep the rope turning evenly');

/* ---------- Ab roller wheel ---------- */
const WK = pose(KNEEL, 1, { p: [0, 0.48, -0.12], r: [74, 0, 0], s: [14, 0, 0], h: ['w', 0.12, 0.1, 0.36], e: [0.5, 0, -1], a: [-1, 0, 0], f: [0.11, 0.06, -0.62, 165, 0], k: [0, -1, 0.4] });
const WOUT = pose(WK, 1, { p: [0, 0.335, 0.05], r: [88, 0, 0], s: [2, 0, 0], h: ['w', 0.12, 0.1, 1.02] });
x('wheel-short', 'Short wheel rollout', 'core', 'abs', 'lowerback shoulders', 'core str', { rig: 'wheel', cam: 66 }, [pose(WK, 1.2, {}, 'Roll in'), pose(WK, 1.5, { p: [0, 0.41, -0.04], r: [79, 0, 0], s: [8, 0, 0], h: ['w', 0.12, 0.1, 0.72] }, 'Roll out')],
  'Kneel on something soft', 'Roll only as far as your back stays flat', 'Pull back with your stomach');
x('wheel-rollout', 'Kneeling wheel rollout', 'core', 'abs', 'lowerback shoulders back', 'core str', { rig: 'wheel', lv: 2, cam: 66 }, [pose(WK, 1.4, {}, 'Roll in'), pose(WOUT, 1.8, {}, 'Roll out')],
  'Tuck your hips before you move', 'Reach the wheel out in front', 'Stop before your lower back sags');
x('wheel-side', 'Angled wheel rollout', 'core', 'obliques abs', 'shoulders lowerback', 'core str', { rig: 'wheel', lv: 3, rpc: 2, cam: 36 }, alt(pose(WK, 1.3, {}, 'Roll in'), pose(WOUT, 1.6, { p: [0.05, 0.38, 0.0], r: [84, 18, 0], hl: ['w', 0.42, 0.1, 0.84], hr: ['w', 0.18, 0.1, 0.9] }, 'Roll out')),
  'Roll out toward one corner', 'Keep both hips facing the floor', 'Return to centre, then switch');
x('wheel-standing', 'Standing wheel rollout', 'core', 'abs', 'shoulders back lowerback', 'core str', { rig: 'wheel', lv: 3, cam: 68 }, [pose(PLANK, 1.8, { flat: 0, p: [0, 0.8, -0.14], r: [128, 0, 0], h: ['w', 0.12, 0.1, 0.42], a: [-1, 0, 0], f: [0.14, 0.1, -0.5, 25, 0] }, 'Roll in'), pose(PLANK, 2, { flat: 0, p: [0, 0.36, 0.16], r: [82, 0, 0], h: ['w', 0.12, 0.1, 1.1], a: [-1, 0, 0], f: [0.14, 0.13, -0.62, 62, 0] }, 'Roll out')],
  'Start with soft knees and hands low', 'Roll out slowly and stay braced', 'Use a wall as a stop while you learn');

/* ---------- Exercise ball ---------- */
const ON = pose(BENCHSUP, 1, { p: [0, 0.49, 0.06], r: [-82, 0, 0], f: [0.17, 0.07, 0.5, 0, 6] });
const TOES = pose(PLANK, 1, { p: [0, 0.57, 0.03], r: [90, 0, 0], h: ['w', 0.2, 0.045, 0.5], f: [0.08, 0.63, -0.8, 85, 0] });
x('ball-crunch', 'Ball crunch', 'core', 'abs', 'obliques', 'core str hiit', { rig: 'ball', at: [0, 0.3, -0.12], cam: 62 }, [pose(ON, 1.3, { p: [0, 0.56, 0.1], r: [-88, 0, 0], s: [-8, 0, 0], ...BIC }, 'Lower'), pose(ON, 1, { p: [0, 0.56, 0.1], r: [-78, 0, 0], s: [34, 0, 0], ...BIC }, 'Crunch')],
  'Rest your lower back on the ball', 'Curl your ribs toward your hips', 'Lower until your stomach stretches');
x('ball-press', 'Ball dumbbell press', 'push', 'chest triceps', 'glutes abs', 'str', { rig: 'ball', at: [0, 0.3, -0.42], db: 'two', load: 30, lv: 2, cam: 54 }, [pose(ON, 1.1, { p: [0, 0.52, 0.02], r: [-93, 0, 0] }, 'Press'), pose(ON, 1.7, { p: [0, 0.52, 0.02], r: [-93, 0, 0], h: ['c', 0.2, -0.13, 0.12], e: [0.6, -0.5, -1] }, 'Lower')],
  'Rest your upper back and head on the ball', 'Keep your hips up level with your chest', 'Press slowly so the ball stays still');
x('ball-extension', 'Ball back extension', 'hinge', 'lowerback', 'glutes back', 'str core hiit', { rig: 'ball', at: [0, 0.3, 0.05], cam: 68 }, [pose(PLANK, 1.2, { flat: 0, p: [0, 0.6, -0.12], r: [100, 0, 0], s: [24, 0, 0], f: [0.18, 0.13, -0.86, 62, 0], ...BIC }, 'Lower'), pose(PLANK, 1.2, { flat: 0, p: [0, 0.6, -0.12], r: [76, 0, 0], s: [-14, 0, 0], f: [0.18, 0.13, -0.86, 62, 0], ...BIC }, 'Lift')],
  'Lie with your hips on the ball', 'Lift until your body is straight', 'Do not lean back past straight');
x('ball-ham-curl', 'Ball hamstring curl', 'hinge', 'hamstrings glutes', 'lowerback calves', 'str hiit core', { rig: 'ball', on: 'feet', at: [0, 0.3, 0], lv: 2, cam: 66 }, [pose(SUPL, 1.3, { p: [0, 0.33, 0], r: [-116, 0, 0], f: [0.08, 0.62, 0.72, -70, 0] }, 'Reach out'), pose(SUP, 1, { p: [0, 0.42, 0.0], r: [-124, 0, 0], f: [0.08, 0.62, 0.34, -30, 0], k: [0, 1, 0] }, 'Curl')],
  'Rest your heels on the ball', 'Lift your hips and keep them up', 'Roll the ball toward you');
x('ball-tuck', 'Ball knee tuck', 'core', 'abs', 'shoulders quads', 'core hiit str', { rig: 'ball', on: 'feet', at: [0, 0.3, 0], lv: 2, cam: 66 }, [pose(TOES, 1, {}, 'Reach back'), pose(TOES, 0.9, { p: [0, 0.72, 0.03], r: [102, 0, 0], s: [18, 0, 0], f: [0.08, 0.64, -0.36, 80, 0], k: [0, -0.4, 1] }, 'Tuck')],
  'Put your shins on the ball', 'Roll your knees to your chest', 'Reach back without sagging');
x('ball-pike', 'Ball pike', 'core', 'abs shoulders', 'quads', 'core str', { rig: 'ball', on: 'feet', at: [0, 0.3, 0], lv: 3, cam: 68 }, [pose(TOES, 1.3, {}, 'Lower'), pose(TOES, 1.1, { p: [0, 1.0, 0.18], r: [148, 0, 0], f: [0.08, 0.64, -0.46, 60, 0], k: [0, 0, 1] }, 'Pike up')],
  'Keep your legs straight', 'Lift your hips over your shoulders', 'Lower with control');
x('ball-pushup', 'Feet on ball push-up', 'push', 'chest shoulders', 'triceps abs', 'str hiit', { rig: 'ball', on: 'feet', at: [0, 0.3, 0], lv: 3, cam: 62 }, [pose(TOES, 1, {}, 'Press'), pose(TOES, 1.3, { p: [0, 0.42, 0.05], r: [103, 0, 0], h: ['w', 0.2, 0.045, 0.46], e: [0.8, -0.6, -0.5] }, 'Lower')],
  'Put your shins on the ball', 'Squeeze your glutes to stay steady', 'Lower your chest between your hands');
const BPL = pose(PLANK, 1, { flat: 0, p: [0, 0.6, -0.16], r: [58, 0, 0], f: [0.16, 0.13, -0.86, 50, 0], h: ['w', 0.07, 0.66, 0.5], e: [0.4, -1, 0], a: [0, 1, 0] });
x('ball-plank', 'Ball plank', 'core', 'abs', 'shoulders glutes', 'core str', { rig: 'ball', on: 'hands', at: [0, 0.3, 0], hold: 1, lv: 2, cam: 66 }, breathe(BPL, 0.004),
  'Rest your forearms on the ball', 'Push the ball away from your chest', 'Keep your body in one line');
x('ball-stir', 'Stir the pot', 'core', 'abs obliques', 'shoulders', 'core str', { rig: 'ball', on: 'hands', at: [0, 0.3, 0], lv: 3, cam: 60 }, [pose(BPL, 0.7, { h: ['w', 0.07, 0.66, 0.57] }, 'Forward'), pose(BPL, 0.7, { hl: ['w', 0.14, 0.66, 0.5], hr: ['w', 0, 0.66, 0.5] }, 'Left'), pose(BPL, 0.7, { h: ['w', 0.07, 0.66, 0.43] }, 'Back'), pose(BPL, 0.7, { hl: ['w', 0, 0.66, 0.5], hr: ['w', -0.14, 0.66, 0.5] }, 'Right')],
  'Rest your forearms on the ball', 'Draw slow circles with your elbows', 'Keep your hips still');
x('ball-rollout', 'Ball rollout', 'core', 'abs', 'shoulders lowerback', 'core str', { rig: 'ball', on: 'hands', at: [0, 0.3, 0], cam: 66 }, [pose(KNEEL, 1.3, { p: [0, 0.48, -0.12], r: [24, 0, 0], h: ['w', 0.08, 0.66, 0.42], e: [0.6, -1, 0], a: [0, 1, 0] }, 'Roll in'), pose(KNEEL, 1.6, { p: [0, 0.43, 0.05], r: [58, 0, 0], h: ['w', 0.08, 0.66, 0.86], e: [0.6, -1, 0], a: [0, 1, 0], f: [0.12, 0.06, -0.38, 165, 0] }, 'Roll out')],
  'Kneel with your hands on the ball', 'Roll forward onto your forearms', 'Pull back without bending your hips');
x('ball-squat', 'Ball reach squat', 'squat', 'quads glutes', 'shoulders abs', 'hiit warm str', { rig: 'ball', on: 'hands', back: 1, at: [0, 0.3, 0], cam: 44 }, [pose(SQTOP, 1, { h: ['c', 0.11, 0.48, 0.14], a: [0, 0, -1] }, 'Drive up'), pose(SQUAT, 1.3, { h: ['s', 0.11, 0.02, 0.44], a: [0, 1, 0] }, 'Lower')],
  'Hold the ball between your palms', 'Sit back as you reach forward', 'Stand and lift the ball overhead');

/* ---------- More bodyweight and dumbbell moves ---------- */
const pumpH = pose(QUAD, 1, {});
x('fire-hydrant', 'Fire hydrant', 'hinge', 'glutes', 'obliques', 'hiit warm str', { each: 1, cam: 150 }, [pose(pumpH, 1, {}, 'Lower'), pose(pumpH, 0.9, { r: [75, 0, -8], fl: [0.52, 0.42, -0.42, 150, 0], kl: [1, 0.1, 0.4] }, 'Lift')],
  'Keep your knee bent', 'Lift your leg out to the side', 'Do not roll your hips open');
x('donkey-kick', 'Donkey kick', 'hinge', 'glutes', 'hamstrings lowerback', 'hiit warm str', { each: 1, cam: 70 }, [pose(pumpH, 1, {}, 'Lower'), pose(pumpH, 0.9, { fl: [0.11, 0.98, -0.58, 90, 0], kl: [0, -1, -0.6] }, 'Kick up')],
  'Keep your knee bent', 'Push your heel to the ceiling', 'Squeeze your glute, not your back');
x('plank-walkup', 'Plank up-down', 'core', 'abs triceps', 'shoulders chest', 'core hiit str', { rpc: 1, lv: 2, cam: 52 }, [pose(PLANK, 0.7, {}, 'Up'), pose(PLANK, 0.6, { p: [0, 0.37, 0.03], r: [75, 0, 0], hl: ['w', 0.14, 0.045, 0.74], el: [0.1, 0, 1] }, 'Left down'), pose(FPLANK, 0.6, {}, 'Right down'), pose(PLANK, 0.6, { p: [0, 0.37, 0.03], r: [75, 0, 0], hr: ['w', -0.14, 0.045, 0.74], er: [-0.1, 0, 1] }, 'Left up')],
  'Lower one forearm at a time', 'Set your feet wide', 'Keep your hips from rocking');
x('cross-climber', 'Cross-body climber', 'core', 'obliques abs', 'shoulders quads', 'core cardio hiit', { rpc: 2, cam: 44 }, alt(pose(PLANK, 0.45, {}, 'Back'), pose(PLANK, 0.5, { p: [0, 0.48, 0.03], r: [74, 0, 10], fl: [-0.12, 0.22, 0.04, 60, 0], kl: [-0.7, 0, 1] }, 'Knee across')),
  'Drive your knee to the opposite elbow', 'Twist from your waist', 'Keep your shoulders over your hands');
x('seated-tuck', 'Seated in and out', 'core', 'abs', 'quads', 'core hiit str', { cam: 62 }, [pose(SIT, 0.9, { r: [-38, 0, 0], h: ['w', 0.2, 0.05, -0.32], e: [0.2, 0, -1], f: [0.08, 0.26, 0.72, -40, 0] }, 'Reach out'), pose(SIT, 0.8, { r: [-22, 0, 0], s: [24, 0, 0], h: ['w', 0.2, 0.05, -0.3], e: [0.2, 0, -1], f: [0.08, 0.28, 0.32, -10, 0], k: [0, 1, 0.2] }, 'Tuck')],
  'Lean back on your hands', 'Pull your knees to your chest', 'Reach out without touching the floor');
x('wipers', 'Windshield wipers', 'core', 'obliques abs', 'lowerback', 'core str', { rpc: 2, lv: 2, cam: 28 }, alt(pose(DB, 1, { h: ['w', 0.55, 0.05, -0.42], a: [0, 0, -1], f: [0.07, 0.9, 0.2, -60, 0] }, 'Centre'), pose(DB, 1.2, { h: ['w', 0.55, 0.05, -0.42], a: [0, 0, -1], r: [-90, 0, 26], fl: [0.62, 0.52, 0.24, -60, 0], fr: [0.52, 0.42, 0.24, -60, 0] }, 'Side')),
  'Spread your arms on the floor', 'Lower your legs to one side', 'Stop before your shoulder lifts');
x('reverse-plank', 'Reverse plank', 'core', 'glutes lowerback', 'triceps hamstrings shoulders', 'core str', { hold: 1, cam: 66 }, breathe(pose(SIT, 1, { p: [0, 0.4, 0], r: [-66, 0, 0], s: [0, 0, 0], n: [10, 0, 0], h: ['w', 0.2, 0.045, -0.48], e: [0.3, 0, -1], flat: 1, f: [0.08, 0.09, 0.78, -40, 0] }), 0.004),
  'Press your hands into the floor', 'Lift your hips into a straight line', 'Keep your chest open');
x('squat-punch', 'Squat and punch', 'cardio', 'quads shoulders', 'abs glutes', 'cardio hiit', { rpc: 2, cam: 36 }, alt(pose(SQUAT, 0.6, { p: [0, 0.58, -0.18], r: [28, 0, 0], h: GUARD, e: [0.4, -1, 0] }, 'Squat'), pose(ATH, 0.4, { p: [0, 0.88, -0.02], r: [6, 26, 0], h: GUARD, hl: ['c', -0.18, 0.02, 0.52], e: [0.5, -1, 0] }, 'Punch')),
  'Sit back with your hands up', 'Stand and punch across your body', 'Turn your hips into the punch');
x('uppercut', 'Uppercuts', 'cardio', 'shoulders abs', 'biceps obliques', 'cardio hiit', { rpc: 2, cam: 34 }, alt(pose(ATH, 0.28, { r: [16, -16, 0], h: GUARD, hl: ['c', -0.02, -0.28, 0.14], e: [0.3, -1, -0.1] }, 'Load'), pose(ATH, 0.26, { p: [0, 0.89, 0], r: [4, 24, 0], h: GUARD, hl: ['c', -0.14, 0.12, 0.36], e: [0.2, -1, 0.2], al: [1, 0, 0], ease: 'out' }, 'Punch')),
  'Dip slightly before each punch', 'Drive up from your legs', 'Bring your other hand to your chin');
x('front-kick', 'Front kicks', 'cardio', 'quads abs', 'glutes calves', 'cardio hiit', { rpc: 2, cam: 60 }, alt(pose(ATH, 0.45, { h: GUARD, e: [0.4, -1, 0] }, 'Set'), pose(STAND, 0.4, { r: [-8, 0, 0], h: GUARD, e: [0.4, -1, 0], fl: [0.08, 0.98, 0.78, -20, 0], kl: [0, 1, 0.4], fr: [-0.12, 0.07, 0, 0, -14], ease: 'out' }, 'Kick')),
  'Lift your knee first, then kick', 'Kick no higher than your hip', 'Bring your foot back under control');
x('cross-jack', 'Cross jacks', 'cardio', 'calves shoulders', 'quads', 'cardio hiit', { im: 1, cam: 12 }, [pose(STAND, 0.3, { p: [0, 0.9, 0], fl: [-0.05, 0.08, 0.08, 6, 0], fr: [0.05, 0.08, -0.06, 6, 0], h: ['c', -0.3, -0.06, 0.34], e: [0.6, -0.8, 0] }, 'Cross'), pose(STAND, 0.3, { p: [0, 0.86, 0], f: [0.3, 0.1, 0, 14, 12], h: ['c', 0.5, 0.02, 0.06], e: [0.4, -1, -0.4] }, 'Open')],
  'Cross your arms and feet in front', 'Open wide on every other jump', 'Land softly');
x('lunge-twist', 'Lunge with twist', 'lunge', 'quads glutes', 'obliques abs', 'hiit warm', { rpc: 2, cam: 42 }, alt(pose(STAND, 0.9, { h: CLASP }, 'Drive up'), pose(LUNGE, 1.1, { h: CLASP, s: [0, 42, 0] }, 'Lunge and turn')),
  'Step back into a lunge', 'Turn your chest over your front leg', 'Keep your front knee still');
x('zottman-curl', 'Zottman curl', 'arms', 'biceps', '', 'str', { db: 'two', load: 20, lv: 2, cam: 32 }, [pose(STAND, 1.6, { h: ['c', 0.05, -0.53, 0.06], a: [-1, 0, 0] }, 'Lower'), pose(STAND, 1, { h: ['c', 0.05, -0.12, 0.27], e: [0.1, -1, -0.1], a: [1, 0, 0] }, 'Curl'), pose(STAND, 0.6, { h: ['c', 0.05, -0.12, 0.27], e: [0.1, -1, -0.1], a: [-1, 0, 0] }, 'Turn')],
  'Curl up with your palms up', 'Turn your palms down at the top', 'Lower slowly with palms down');
x('reverse-curl', 'Reverse curl', 'arms', 'biceps', '', 'str hiit', { db: 'two', load: 18, cam: 32 }, [pose(STAND, 1.4, { h: ['c', 0.03, -0.53, 0.06], a: [-1, 0, 0] }, 'Lower'), pose(STAND, 1, { h: ['c', 0.04, -0.1, 0.26], e: [0.1, -1, -0.1], a: [-1, 0, 0] }, 'Curl')],
  'Keep your palms facing down', 'Hold your elbows at your sides', 'Keep your wrists straight');
x('upright-row', 'Dumbbell upright row', 'press', 'shoulders', 'back biceps', 'str', { db: 'two', load: 22, lv: 2, cam: 30 }, [pose(STAND, 1.4, { h: ['c', -0.06, -0.52, 0.12], a: [-1, 0, 0] }, 'Lower'), pose(STAND, 1, { h: ['c', 0.0, -0.12, 0.17], e: [1, 0.3, 0], a: [-1, 0, 0] }, 'Pull')],
  'Lead with your elbows', 'Stop when your elbows reach your shoulders', 'Keep the weights close to you');
x('l-raise', 'Front and side raise', 'press', 'shoulders', 'abs', 'str', { rpc: 2, db: 'two', load: 12, lv: 2, cam: 34 }, [pose(STAND, 1.1, { h: ['c', 0.07, -0.53, 0.05] }, 'Lower'), pose(STAND, 1.1, { hl: ['c', 0.52, 0.0, 0.06], hr: ['c', 0.02, 0.0, 0.53], al: [0, 0, 1], ar: [1, 0, 0], el: [0, 0, -1], er: [-1, 0, 0] }, 'Raise'), pose(STAND, 1.1, { h: ['c', 0.07, -0.53, 0.05] }, 'Lower'), pose(STAND, 1.1, { hr: ['c', -0.52, 0.0, 0.06], hl: ['c', -0.02, 0.0, 0.53], ar: [0, 0, 1], al: [-1, 0, 0], er: [0, 0, -1], el: [1, 0, 0] }, 'Raise')],
  'Lift one arm in front and one to the side', 'Stop at shoulder height', 'Swap directions on every rep');
x('rdl-row', 'Deadlift to row', 'full', 'back hamstrings', 'glutes biceps lowerback', 'str hiit', { db: 'two', load: 30, lv: 2, cam: 60 }, [pose(STAND, 1.1, { h: ['s', 0.0, -0.52, 0.1], a: [-0.4, 0, 1] }, 'Stand up'), pose(BENT, 1.4, { h: ['s', 0.02, -0.52, 0.02], a: [-0.4, 0, 1] }, 'Hinge'), pose(BENT, 0.8, { h: ['c', 0.06, -0.26, 0.1], e: [0.25, -0.4, -1] }, 'Row'), pose(BENT, 0.8, { h: ['s', 0.02, -0.52, 0.02], a: [-0.4, 0, 1] }, 'Reach')],
  'Hinge until your back is nearly flat', 'Row while you hold the hinge', 'Straighten your arms, then stand');
x('calf-stretch', 'Calf stretch', 'mobility', 'calves', 'hamstrings', 'mob', { hold: 1, each: 1, cam: 66 }, breathe(pose(SPLIT, 1, { p: [0, 0.82, 0.08], r: [16, 0, 0], h: HIPS, e: [1, -0.2, -0.6], fl: [0.1, 0.07, 0.34, 0, 0], fr: [-0.1, 0.07, -0.36, 0, 0] })),
  'Step one foot back and press the heel down', 'Keep your back leg straight', 'Lean forward until your calf stretches');
x('seated-twist', 'Seated twist', 'mobility', 'obliques', 'lowerback glutes', 'mob', { hold: 1, each: 1, cam: 30 }, breathe(pose(SIT, 1, { r: [0, 0, 0], s: [0, 44, 0], n: [0, 30, 0], fl: [-0.12, 0.09, 0.36, 0, 0], kl: [0, 1, 0.1], fr: [-0.1, 0.09, 0.76, -60, 0], kr: [0, 1, 0], hl: ['w', 0.24, 0.06, -0.38], el: [0.4, 0, -1], hr: ['w', 0.1, 0.5, 0.2], er: [-0.6, -0.8, 0] })),
  'Cross one foot over the other leg', 'Turn toward your bent knee', 'Sit taller as you breathe in');

/* ---------- Barbell ---------- */
const GRIPDOWN: V3 = [-1, 0, 0];
const BARHANG: Spec = { h: ['s', 0.05, -0.525, 0.11], e: [0.6, -0.2, -0.8], a: GRIPDOWN };
const ONBACK: Spec = { h: ['c', 0.17, -0.08, -0.1], e: [0.25, -1, -0.45], a: GRIPDOWN };
const ONFRONT: Spec = { h: ['c', 0.05, -0.04, 0.12], e: [0.15, -0.35, 1], a: GRIPDOWN };
const BAROVER: Spec = { h: ['c', 0.04, 0.53, 0.02], e: [0.9, -0.5, 0.2], a: GRIPDOWN };
const DEADLOW: Spec = { p: [0, 0.6, -0.27], r: [58, 0, 0], h: ['s', 0.05, -0.525, 0.03], e: [0.6, 0, -0.8], a: GRIPDOWN };
const bar = (load: number, o: Opt = {}): Opt => ({ bb: 'hands', load, cam: 52, ...o });
const racked = (load: number, hook: number, z: number, o: Opt = {}): Opt => bar(load, { rig: 'rack', at: [0, hook, z], ...o });
x('bb-deadlift', 'Barbell deadlift', 'hinge', 'glutes hamstrings', 'back lowerback quads', 'str', bar(155, { cam: 58, lv: 2 }), [pose(STAND, 1.1, BARHANG, 'Stand up'), pose(HINGE, 1.7, DEADLOW, 'Lower')],
  'Start with the bar over the middle of your feet', 'Brace, then push the floor away', 'Keep the bar against your legs');
x('bb-sumo', 'Sumo barbell deadlift', 'hinge', 'glutes quads', 'hamstrings back lowerback', 'str', bar(155, { cam: 40, lv: 2 }), [pose(STAND, 1.1, { f: [0.36, 0.07, 0, 0, 38], p: [0, 0.83, 0], h: ['s', -0.06, -0.525, 0.1], e: [0.6, -0.2, -0.8], a: GRIPDOWN }, 'Stand up'), pose(STAND, 1.7, { f: [0.36, 0.07, 0, 0, 38], p: [0, 0.53, -0.15], r: [44, 0, 0], h: ['s', -0.06, -0.525, 0.03], e: [0.6, 0, -0.8], a: GRIPDOWN }, 'Lower')],
  'Take a wide stance with your toes out', 'Grip the bar inside your knees', 'Push your knees out as you stand');
x('bb-rdl', 'Barbell Romanian deadlift', 'hinge', 'hamstrings glutes', 'lowerback back', 'str', bar(115, { cam: 112 }), [pose(STAND, 1.2, BARHANG, 'Hips through'), pose(HINGE, 2, { h: ['s', 0.05, -0.51, -0.06], e: [0.6, 0, -0.8], a: GRIPDOWN }, 'Hinge')],
  'Push your hips straight back', 'Slide the bar down your thighs', 'Stop when your hamstrings feel tight');
const ROWB = pose(BENT, 1, { h: ['s', 0.07, -0.525, 0.04], e: [0.6, 0, -0.8], a: GRIPDOWN });
x('bb-row', 'Barbell row', 'pull', 'back', 'biceps lowerback', 'str', bar(95, { cam: 56 }), [pose(ROWB, 1.5, {}, 'Lower'), pose(ROWB, 1.1, { h: ['c', 0.09, -0.27, 0.12], e: [0.45, -0.4, -1] }, 'Row')],
  'Hinge until your back is nearly flat', 'Pull the bar to your lower ribs', 'Keep your torso still');
x('bb-curl', 'Barbell curl', 'arms', 'biceps', '', 'str', bar(55, { cam: 42 }), [pose(STAND, 1.6, { h: ['c', 0.03, -0.53, 0.06], a: [1, 0, 0] }, 'Lower'), pose(STAND, 1.1, { h: ['c', 0.03, -0.08, 0.21], e: [0.05, -1, -0.2], a: [1, 0, 0] }, 'Curl')],
  'Keep your elbows by your sides', 'Curl without leaning back', 'Take two seconds on the way down');
x('bb-upright-row', 'Barbell high pull', 'press', 'shoulders', 'back biceps', 'str', bar(55, { lv: 2, cam: 34 }), [pose(STAND, 1.4, BARHANG, 'Lower'), pose(STAND, 1.0, { h: ['c', 0.1, -0.12, 0.15], e: [1, 0.35, -0.1], a: GRIPDOWN }, 'Pull')],
  'Take a grip just wider than your shoulders', 'Lead with your elbows', 'Stop at the middle of your chest');
x('bb-clean', 'Hang clean', 'full', 'glutes hamstrings', 'back shoulders quads', 'str pow', bar(75, { lv: 3, cam: 48 }), [pose(HINGE, 1.0, { p: [0, 0.8, -0.18], r: [44, 0, 0], h: ['s', 0.05, -0.52, 0.02], e: [0.6, 0, -0.8], a: GRIPDOWN }, 'Hinge'), pose(STAND, 0.35, { p: [0, 0.97, 0.02], f: [0.12, 0.14, 0, 36, 8], h: ['c', 0.1, -0.2, 0.14], e: [1, 0.3, -0.1], a: GRIPDOWN, ease: 'in' }, 'Explode'), pose(SQTOP, 0.4, { p: [0, 0.8, -0.08], r: [12, 0, 0], ...ONFRONT, ease: 'out' }, 'Catch'), pose(STAND, 0.6, ONFRONT, 'Stand'), pose(STAND, 0.8, BARHANG, 'Lower')],
  'Hinge with the bar at your thighs', 'Jump the bar up with your hips', 'Whip your elbows through to catch it');
x('bb-push-press', 'Barbell push press', 'press', 'shoulders triceps', 'quads glutes', 'str pow', bar(85, { lv: 2, cam: 36 }), [pose(STAND, 0.7, { ...ONFRONT, p: [0, 0.83, -0.02] }, 'Dip'), pose(STAND, 0.45, { ...BAROVER, ease: 'in' }, 'Drive'), pose(STAND, 0.6, BAROVER, 'Hold'), pose(STAND, 1.1, ONFRONT, 'Lower')],
  'Rest the bar on your shoulders', 'Dip a few inches, then drive up', 'Finish with the bar over your ears');
const HTB: Hand = ['w', 0.34, 0.33, -0.02];
x('bb-hip-thrust', 'Barbell hip thrust', 'hinge', 'glutes', 'hamstrings', 'str', bar(135, { lv: 2, bench: [0, -0.62, 90], cam: 84 }), [
  pose(SUP, 1.1, { p: [0, 0.17, -0.08], r: [-50, 0, 0], f: [0.15, 0.07, 0.36, 0, 8], h: HTB, e: [0.8, -0.6, -0.2], a: GRIPDOWN }, 'Lower'), pose(SUP, 1.3, { p: [0, 0.5, -0.05], r: [-90, 0, 0], n: [30, 0, 0], f: [0.15, 0.07, 0.36, 0, 8], h: ['w', 0.34, 0.67, -0.03], e: [0.8, -0.6, -0.2], a: GRIPDOWN }, 'Drive hips')],
  'Rest your upper back on the bench', 'Pad the bar and hold it on your hips', 'Finish with your shins vertical');
x('bb-bridge', 'Barbell glute bridge', 'hinge', 'glutes', 'hamstrings', 'str', bar(115, { cam: 84 }), [pose(SUP, 1.1, { h: ['w', 0.34, 0.235, -0.03], e: [0.8, 0, -0.6], a: GRIPDOWN }, 'Lower'), pose(SUP, 1.2, { p: [0, 0.37, -0.09], r: [-122, 0, 0], n: [26, 0, 0], h: ['w', 0.3, 0.46, -0.06], e: [0.8, 0, -0.6], a: GRIPDOWN }, 'Squeeze up')],
  'Pad the bar and rest it on your hips', 'Press through your heels', 'Squeeze your glutes at the top');
x('bb-skull', 'Lying barbell extension', 'arms', 'triceps', '', 'str', bar(45, { lv: 2, bench: [0, -0.36, 0], cam: 56 }), [pose(BENCHSUP, 1.1, { h: ['c', 0.0, 0.08, 0.52] }, 'Extend'), pose(BENCHSUP, 1.7, { h: ['c', 0.0, 0.33, 0.24], e: [0.1, 0.3, 1] }, 'Lower')],
  'Keep your elbows pointing up', 'Lower the bar just behind your head', 'Straighten your arms without swinging');

/* ---------- Rack ---------- */
x('bb-squat', 'Barbell back squat', 'squat', 'quads glutes', 'hamstrings lowerback abs', 'str', racked(135, 1.42, 0.36, { bb: 'back', cam: 28 }), [pose(SQTOP, 1.2, ONBACK, 'Drive up'), pose(SQUAT, 1.9, { ...ONBACK, r: [38, 0, 0] }, 'Lower')],
  'Rest the bar on your upper back, not your neck', 'Set the safeties just below your lowest point', 'Brace, sit down, then drive up');
x('bb-front-squat', 'Barbell front squat', 'squat', 'quads glutes', 'abs back', 'str', racked(105, 1.42, 0.42, { lv: 2, cam: 26 }), [pose(SQTOP, 1.2, ONFRONT, 'Drive up'), pose(SQUAT, 1.9, { ...ONFRONT, r: [26, 0, 0], p: [0, 0.45, -0.18] }, 'Lower')],
  'Rest the bar on the front of your shoulders', 'Keep your elbows high', 'Sit straight down between your heels');
x('bb-box-squat', 'Barbell box squat', 'squat', 'glutes quads', 'hamstrings lowerback', 'str', racked(125, 1.42, 0.42, { bb: 'back', bench: [0, -0.28, 90], cam: 28 }), [pose(SQTOP, 1.2, ONBACK, 'Drive up'), pose(SQUAT, 2, { ...ONBACK, p: [0, 0.56, -0.26], r: [36, 0, 0] }, 'Sit back')],
  'Stand just in front of the bench', 'Sit back until you touch it lightly', 'Stay tight, then drive up');
x('bb-lunge', 'Barbell split squat', 'lunge', 'quads glutes', 'hamstrings abs', 'str', racked(75, 1.42, 0.62, { bb: 'back', each: 1, lv: 2, cam: 76 }), [pose(SPLIT, 1.1, ONBACK, 'Drive up'), pose(LUNGE, 1.7, ONBACK, 'Lower')],
  'Set your feet in a long stance', 'Drop straight down', 'Push through your front heel');
x('bb-good-morning', 'Barbell good morning', 'hinge', 'hamstrings lowerback', 'glutes', 'str', racked(65, 1.42, 0.7, { bb: 'back', lv: 2, cam: 100 }), [pose(STAND, 1.3, ONBACK, 'Stand tall'), pose(HINGE, 2, { ...ONBACK, r: [66, 0, 0] }, 'Hinge')],
  'Rest the bar on your upper back', 'Push your hips back with soft knees', 'Start light and keep your back flat');
x('bb-calf', 'Barbell calf raise', 'squat', 'calves', '', 'str', racked(135, 1.42, 0.36, { bb: 'back', cam: 28 }), [pose(STAND, 1.2, ONBACK, 'Lower'), pose(STAND, 1, { ...ONBACK, p: [0, 0.985, 0.03], f: [0.1, 0.145, 0, 38, 8] }, 'Rise')],
  'Rest the bar on your upper back', 'Rise straight up onto your toes', 'Pause, then lower slowly');
x('bb-bench', 'Barbell bench press', 'push', 'chest triceps', 'shoulders', 'str', racked(135, 0.98, -0.84, { bench: [0, -0.36, 0], cam: 46 }), [pose(BENCHSUP, 1.1, { h: ['c', 0.12, -0.05, 0.5] }, 'Press'), pose(BENCHSUP, 1.8, { h: ['c', 0.2, -0.14, 0.12], e: [0.7, -0.6, -0.9] }, 'Lower')],
  'Set the safeties just below chest height', 'Lower the bar to the middle of your chest', 'Press up and slightly back');
x('bb-close-bench', 'Close-grip bench press', 'push', 'triceps chest', 'shoulders', 'str', racked(105, 0.98, -0.84, { bench: [0, -0.36, 0], lv: 2, cam: 46 }), [pose(BENCHSUP, 1.1, { h: ['c', -0.02, -0.05, 0.53] }, 'Press'), pose(BENCHSUP, 1.8, { h: ['c', 0.0, -0.17, 0.12], e: [0.25, -0.7, -0.9] }, 'Lower')],
  'Grip the bar at shoulder width', 'Keep your elbows close to your sides', 'Press until your arms are straight');
x('bb-incline', 'Barbell incline press', 'push', 'chest shoulders', 'triceps', 'str', racked(105, 1.2, -0.86, { seat: 'incline', bench: [0, 0, 0], cam: 50 }), [pose(INC, 1.1, { h: ['s', 0.12, 0.48, 0.1] }, 'Press'), pose(INC, 1.8, { h: ['c', 0.2, -0.05, 0.12], e: [0.7, -0.7, -0.8] }, 'Lower')],
  'Set the bench at about 30 to 45 degrees', 'Lower to the top of your chest', 'Press straight up, not forward');
x('bb-decline', 'Barbell decline press', 'push', 'chest triceps', 'shoulders', 'str', racked(125, 0.98, -0.84, { seat: 'decline', bench: [0, 0, 0], lv: 2, cam: 50 }), [pose(DEC, 1.1, { h: ['s', 0.12, 0.49, 0.02] }, 'Press'), pose(DEC, 1.8, { h: ['c', 0.2, -0.17, 0.12], e: [0.6, -0.5, -1] }, 'Lower')],
  'Hook your feet before you lie back', 'Lower to the bottom of your chest', 'Press straight up');
x('bb-press', 'Barbell overhead press', 'press', 'shoulders triceps', 'abs', 'str', racked(75, 1.36, 0.44, { cam: 24 }), [pose(STAND, 1.1, BAROVER, 'Press'), pose(STAND, 1.6, { h: ['c', 0.08, -0.03, 0.14], e: [0.3, -1, 0.3], a: GRIPDOWN }, 'Lower')],
  'Squeeze your glutes before you press', 'Move your head back, then through', 'Finish with the bar over your ears');
x('bb-rack-pull', 'Rack pull', 'hinge', 'back glutes', 'lowerback hamstrings', 'str', racked(185, 0.62, 0.5, { cam: 80 }), [pose(STAND, 1.1, BARHANG, 'Stand up'), pose(HINGE, 1.6, { p: [0, 0.78, -0.22], r: [46, 0, 0], h: ['s', 0.05, -0.525, 0.02], e: [0.6, 0, -0.8], a: GRIPDOWN }, 'Lower')],
  'Set the bar on the safeties at knee height', 'Brace and pull the slack out of the bar', 'Stand tall without leaning back');
x('rack-row', 'Inverted row', 'pull', 'back', 'biceps abs', 'str hiit', { rig: 'rack', at: [0, 1.0, -0.44], cam: 76 }, [pose(null, 1.3, { p: [0, 0.36, 0.0], r: [-62, 0, 0], n: [6, 0, 0], f: [0.09, 0.08, 0.86, -30, 0], h: ['w', 0.27, 0.95, -0.36], e: [0.7, -0.3, -0.7], a: GRIPDOWN }, 'Lower'), pose(null, 1, { p: [0, 0.56, -0.08], r: [-59, 0, 0], n: [6, 0, 0], f: [0.09, 0.08, 0.76, -30, 0], h: ['w', 0.27, 0.95, -0.36], e: [0.7, -0.4, -0.8], a: GRIPDOWN }, 'Pull')],
  'Set the bar at waist height and lie under it', 'Pull your chest to the bar', 'Keep your body straight from head to heels');

/* ---------- Pivot for one end of a barbell ---------- */
const land = (load: number, o: Opt = {}): Opt => ({ rig: 'land', plates: 1, load, at: [0, 0.06, 1.45], cam: 58, ...o });
const LMK: Spec = { h: ['c', -0.13, -0.13, 0.2], e: [0.35, -1, 0.1], a: [-0.3, 1, 0] };
x('lm-squat', 'Pivot barbell squat', 'squat', 'quads glutes', 'abs hamstrings', 'str', land(70), [pose(SQTOP, 1.2, LMK, 'Drive up'), pose(SQUAT, 1.8, { ...LMK, r: [30, 0, 0], p: [0, 0.45, -0.2] }, 'Lower')],
  'Hold the free end of the bar at your chest', 'Sit down between your heels', 'Lean slightly into the bar as you stand');
x('lm-press', 'One-arm pivot press', 'press', 'shoulders chest', 'triceps abs', 'str', land(35, { each: 1, on: 'L', cam: 50 }), [pose(SPLIT, 1.1, { p: [0, 0.86, -0.04], r: [8, 0, 0], fl: [0.1, 0.07, -0.26, 20, 4], fr: [-0.1, 0.07, 0.2, 0, -4], hl: ['c', -0.05, 0.3, 0.42], el: [0.5, -1, 0], al: [-0.4, 0.8, -0.3], hr: HIPS.map((v, i) => (i === 1 ? -(v as number) : v)) as Hand, er: [-1, -0.2, -0.6] }, 'Press'), pose(SPLIT, 1.6, { p: [0, 0.86, -0.04], r: [8, 0, 0], fl: [0.1, 0.07, -0.26, 20, 4], fr: [-0.1, 0.07, 0.2, 0, -4], hl: ['c', 0.03, -0.03, 0.17], el: [0.4, -1, 0], al: [-0.4, 0.8, -0.3], hr: HIPS.map((v, i) => (i === 1 ? -(v as number) : v)) as Hand, er: [-1, -0.2, -0.6] }, 'Lower')],
  'Stand in a split stance', 'Press up and forward along the bar', 'Keep your ribs down');
x('lm-row', 'Pivot barbell row', 'pull', 'back', 'biceps lowerback', 'str', land(70, { at: [0, 0.06, -1.35], back: 1, cam: 52 }), [pose(BENT, 1.5, { f: [0.22, 0.07, 0, 0, 14], h: ['w', 0.05, 0.55, 0.2], e: [0.5, 0, -1], a: [0, 0, 1] }, 'Lower'), pose(BENT, 1.1, { f: [0.22, 0.07, 0, 0, 14], h: ['w', 0.05, 0.8, 0.14], e: [0.6, -0.3, -1], a: [0, 0, 1] }, 'Row')],
  'Stand over the bar and hold the free end', 'Pull your elbows past your ribs', 'Keep your back flat');
x('lm-rdl', 'Pivot barbell deadlift', 'hinge', 'hamstrings glutes', 'lowerback back', 'str', land(90, { cam: 66 }), [pose(STAND, 1.2, { f: [0.15, 0.07, 0, 0, 14], h: ['s', -0.14, -0.51, 0.16], e: [0.6, 0, -0.8], a: [-0.3, 0.6, 0.8] }, 'Hips through'), pose(HINGE, 1.9, { f: [0.15, 0.07, 0, 0, 14], p: [0, 0.78, -0.24], r: [64, 0, 0], h: ['s', -0.14, -0.51, 0.06], e: [0.6, 0, -0.8], a: [-0.3, 0.6, 0.8] }, 'Hinge')],
  'Hold the free end with both hands', 'Push your hips back', 'Squeeze your glutes to stand');
x('lm-thruster', 'Pivot barbell thruster', 'full', 'quads shoulders glutes', 'triceps abs', 'str hiit', land(45, { lv: 2, cam: 58 }), [pose(SQTOP, 0.7, LMK, 'To chest'), pose(SQUAT, 1.1, { ...LMK, r: [30, 0, 0], p: [0, 0.46, -0.2] }, 'Lower'), pose(SQTOP, 0.6, { ...LMK, ease: 'in' }, 'Drive'), pose(SQTOP, 0.5, { h: ['c', -0.14, 0.32, 0.4], e: [0.6, -1, 0], a: [-0.3, 1, 0], ease: 'out' }, 'Press')],
  'Squat with the bar at your chest', 'Use your legs to launch the press', 'Reach up and forward');
x('lm-twist', 'Pivot barbell twist', 'core', 'obliques', 'abs shoulders', 'core str', land(25, { rpc: 2, lv: 2, cam: 24 }), alt(pose(ATH, 1, { p: [0, 0.88, -0.02], r: [8, 0, 0], h: ['c', -0.15, 0.06, 0.46], e: [0.6, -1, 0], a: [-0.3, 1, 0] }, 'Centre'), pose(ATH, 1.1, { p: [0.03, 0.86, -0.02], r: [8, 24, 0], s: [0, 20, 0], hl: ['w', 0.42, 1.02, 0.28], hr: ['w', 0.32, 1.02, 0.36], e: [0.6, -1, 0], a: [-0.3, 1, 0] }, 'Turn')),
  'Hold the end of the bar out in front', 'Lower it toward one hip', 'Turn from your hips and shoulders together');

/* ---------- Belt squat, hack squat ---------- */
const belt = (load: number, o: Opt = {}): Opt => ({ rig: 'belt', plates: 1, load, cam: 58, ...o }), HOLDBAR: Spec = { h: ['w', 0.2, 1.24, 0.3], e: [0.5, -1, -0.3], a: GRIPDOWN };
x('belt-squat', 'Belt squat', 'squat', 'quads glutes', 'hamstrings', 'str', belt(115), [pose(SQTOP, 1.2, { ...HOLDBAR, p: [0, 1.09, 0], f: [0.24, 0.25, 0, 0, 22] }, 'Drive up'), pose(SQUAT, 1.8, { ...HOLDBAR, p: [0, 0.68, -0.2], r: [30, 0, 0], f: [0.24, 0.25, 0, 0, 22] }, 'Lower')],
  'Hang the belt low on your hips', 'Hold the handles lightly for balance', 'Sit down and keep your chest up');
x('belt-pulse', 'Belt squat pulse', 'squat', 'quads glutes', '', 'str hiit', belt(70), [pose(SQUAT, 0.6, { ...HOLDBAR, p: [0, 0.82, -0.18], r: [26, 0, 0], f: [0.24, 0.25, 0, 0, 22] }, 'Up a little'), pose(SQUAT, 0.6, { ...HOLDBAR, p: [0, 0.68, -0.2], r: [30, 0, 0], f: [0.24, 0.25, 0, 0, 22] }, 'Down')],
  'Stay in the lower half of the squat', 'Move a few inches at a time', 'Keep steady pressure through your feet');
x('belt-march', 'Belt squat march', 'full', 'glutes abs', 'quads', 'str hiit', belt(70, { rpc: 2, lv: 2, cam: 42 }), alt(pose(STAND, 0.6, { ...HOLDBAR, p: [0, 1.07, 0], f: [0.22, 0.25, 0, 0, 10] }, 'Step down'), pose(STAND, 0.6, { ...HOLDBAR, p: [-0.02, 1.08, 0], f: [0.22, 0.25, 0, 0, 10], fl: [0.2, 0.56, 0.2, 14, 6], kl: [0, 0.3, 1] }, 'Lift')),
  'Stand tall with the belt loaded', 'Lift one foot at a time', 'Do not let your hips drop to one side');
x('belt-calf', 'Belt calf raise', 'squat', 'calves', '', 'str', belt(115, { cam: 62 }), [pose(STAND, 1.2, { ...HOLDBAR, p: [0, 1.085, 0], f: [0.22, 0.25, 0, 0, 8] }, 'Lower'), pose(STAND, 1, { ...HOLDBAR, p: [0, 1.155, 0.03], f: [0.22, 0.325, 0, 38, 8] }, 'Rise')],
  'Stand with your knees nearly straight', 'Rise as high as you can', 'Pause, then lower slowly');
const hackAt = (d: number): V3 => [0, 0.31 + 0.766 * d, 0.6 - 0.643 * d], HACK: Spec = { r: [-40, 0, 0], n: [14, 0, 0], h: ['c', 0.07, -0.03, 0.12], e: [0.3, -1, -0.1], a: [-1, 0, 0] };
x('hack-squat', 'Hack squat', 'squat', 'quads', 'glutes', 'str', { rig: 'hack', plates: 1, load: 115, cam: 66 }, [pose(SQTOP, 1.2, { ...HACK, p: hackAt(0.83), f: [0.16, 0.31, 0.6, -25, 12] }, 'Drive up'), pose(SQTOP, 1.9, { ...HACK, p: hackAt(0.4), f: [0.16, 0.31, 0.6, -25, 12], k: [0.25, 1, 0.5] }, 'Lower')],
  'Press your back flat against the pad', 'Lower until your thighs are level with the plate', 'Drive through your whole foot');
x('hack-narrow', 'Narrow hack squat', 'squat', 'quads', 'glutes calves', 'str', { rig: 'hack', plates: 1, load: 95, lv: 2, cam: 66 }, [pose(SQTOP, 1.2, { ...HACK, p: hackAt(0.83), f: [0.08, 0.31, 0.6, -25, 4] }, 'Drive up'), pose(SQTOP, 1.9, { ...HACK, p: hackAt(0.42), f: [0.08, 0.31, 0.6, -25, 4], k: [0.1, 1, 0.5] }, 'Lower')],
  'Set your feet close together', 'Keep your heels down', 'Stop just short of locking your knees');
x('hack-calf', 'Hack machine calf raise', 'squat', 'calves', '', 'str', { rig: 'hack', plates: 1, load: 115, cam: 70 }, [pose(SQTOP, 1.2, { ...HACK, p: hackAt(0.83), f: [0.1, 0.31, 0.6, -28, 4] }, 'Lower'), pose(SQTOP, 1, { ...HACK, p: hackAt(0.9), f: [0.1, 0.36, 0.56, 10, 4] }, 'Rise')],
  'Keep your back on the pad', 'Push up through the balls of your feet', 'Lower until your calves stretch');

/* ---------- Reverse hyper and back extension bench ---------- */
const HYP = pose(PLANK, 1, { flat: 0, p: [0, 1.04, -0.12], r: [90, 0, 0], n: [-10, 0, 0], h: ['w', 0.24, 0.86, 0.5], e: [0.8, -0.6, -0.2], a: [0, 0, 1], k: [0, 0, 1] });
const hyper = (o: Opt = {}): Opt => ({ rig: 'hyper', plates: 1, load: 45, cam: 78, ...o });
x('reverse-hyper', 'Reverse hyper', 'hinge', 'glutes lowerback', 'hamstrings', 'str core', hyper(), [pose(HYP, 1.5, { f: [0.07, 0.21, 0.02, 20, 0] }, 'Lower'), pose(HYP, 1.1, { f: [0.07, 1.02, -0.95, 80, 0], arc: true }, 'Lift')],
  'Lie with your hips at the edge of the pad', 'Swing your legs up with your glutes', 'Lower slowly instead of dropping');
x('reverse-hyper-hold', 'Reverse hyper hold', 'hinge', 'glutes lowerback', 'hamstrings', 'core str', { rig: 'hyper', hold: 1, cam: 78 }, breathe(pose(HYP, 1, { f: [0.07, 1.02, -0.95, 80, 0] }), 0),
  'Lift your legs in line with your body', 'Squeeze your glutes', 'Breathe without lifting your chest');
x('reverse-hyper-single', 'Single-leg reverse hyper', 'hinge', 'glutes', 'hamstrings lowerback', 'str core', { rig: 'hyper', each: 1, cam: 78 }, [pose(HYP, 1.4, { f: [0.07, 0.21, 0.02, 20, 0] }, 'Lower'), pose(HYP, 1.1, { f: [0.07, 0.21, 0.02, 20, 0], fl: [0.07, 1.02, -0.95, 80, 0], arc: true }, 'Lift')],
  'Let one leg hang still', 'Lift the other until it is level', 'Keep your hips flat on the pad');
const GHD = pose(PLANK, 1, { flat: 0, p: [0, 1.03, 0], f: [0.1, 0.99, -0.85, 90, 0], k: [0, -1, 0], h: CLASP, e: [0.6, -1, 0.2], a: [0, 1, 0] });
x('ghd-extension', 'Back extension', 'hinge', 'lowerback glutes', 'hamstrings', 'str core', { rig: 'ghd', cam: 72 }, [pose(GHD, 1.5, { r: [152, 0, 0], s: [14, 0, 0] }, 'Lower'), pose(GHD, 1.2, { r: [90, 0, 0], n: [-8, 0, 0] }, 'Lift')],
  'Set the pad just below your hips', 'Lower with a flat back', 'Stop when your body is straight');
x('ghd-hold', 'Back extension hold', 'hinge', 'lowerback glutes', 'hamstrings back', 'core str', { rig: 'ghd', hold: 1, cam: 72 }, breathe(pose(GHD, 1, { r: [90, 0, 0], n: [-8, 0, 0] }), 0),
  'Hold your body in one straight line', 'Squeeze your glutes', 'Keep looking at the floor');
x('glute-ham-raise', 'Glute-ham raise', 'hinge', 'hamstrings', 'glutes calves', 'str', { rig: 'ghd', lv: 3, cam: 72, back: 1 }, [pose(GHD, 1.8, { p: [0, 1.06, 0.02], r: [90, 0, 0], f: [0.1, 0.99, -0.82, 90, 0] }, 'Lower'), pose(GHD, 1.4, { p: [0, 1.42, -0.28], r: [12, 0, 0], f: [0.1, 0.99, -0.52, 90, 0], k: [0, -0.4, 1] }, 'Curl up')],
  'Rest your knees behind the pad', 'Curl your whole body up', 'Lower as slowly as you can');
x('ghd-situp', 'Back extension bench sit-up', 'core', 'abs', 'quads', 'core str', { rig: 'ghd', at: [0, 0, -1], lv: 3, cam: 72 }, [pose(SUPL, 1.6, { p: [0, 1.03, 0], r: [-94, 0, 0], h: CLASP, e: [0.6, -1, 0.2], a: [0, 1, 0], f: [0.1, 0.99, 0.84, -10, 0], k: [0, 1, 0] }, 'Lower'), pose(SUPL, 1.2, { p: [0, 1.03, 0], r: [-26, 0, 0], s: [30, 0, 0], h: CLASP, e: [0.6, -1, 0.2], a: [0, 1, 0], f: [0.1, 0.99, 0.84, -10, 0], k: [0, 1, 0] }, 'Sit up')],
  'Hook your feet and sit on the pad', 'Lean back only until your body is level', 'Sit up without pulling on your neck');

/* ---------- Half-ball balance trainer ---------- */
const dome = (o: Opt = {}): Opt => ({ rig: 'dome', at: [0, 0, 0], cam: 44, ...o }), DTOP = 0.285;
x('dome-squat', 'Balance trainer squat', 'squat', 'quads glutes', 'abs calves', 'hiit warm str', dome({ lv: 2 }), [pose(SQTOP, 1.1, { p: [0, 1.12, 0], f: [0.11, DTOP - 0.01, 0, 0, 12], h: CLASP }, 'Drive up'), pose(SQUAT, 1.4, { p: [0, 0.74, -0.2], r: [36, 0, 0], f: [0.11, DTOP - 0.01, 0, 0, 12], h: ['s', -0.03, 0, 0.53] }, 'Lower')],
  'Stand on the middle of the dome', 'Move slowly and look ahead', 'Keep your knees over your toes');
x('dome-balance', 'Single-leg balance', 'core', 'abs glutes', 'calves', 'core warm', dome({ hold: 1, each: 1 }), breathe(pose(STAND, 1, { p: [0.03, 1.12, 0], fl: [0.03, DTOP + 0.005, 0, 0, 4], fr: [-0.1, 0.62, -0.02, 20, 0], kr: [0, 0.4, 1], h: ['c', 0.4, -0.1, 0.1], e: [0, -1, -0.4] })),
  'Stand on the dome with a soft knee', 'Fix your eyes on one spot', 'Hold something if you need to');
x('dome-lunge', 'Balance trainer lunge', 'lunge', 'quads glutes', 'hamstrings abs', 'hiit str', dome({ at: [0, 0, 0.32], each: 1, cam: 60 }), [pose(SPLIT, 1, { p: [0, 0.92, -0.04], fl: [0.02, DTOP, 0.32, 0, 4], fr: [-0.1, 0.13, -0.42, 45, -4], h: HIPS, e: [1, -0.2, -0.6] }, 'Drive up'), pose(LUNGE, 1.2, { p: [0, 0.57, -0.02], fl: [0.02, DTOP, 0.32, 0, 4], h: HIPS, e: [1, -0.2, -0.6] }, 'Lower')],
  'Put your front foot in the middle', 'Drop straight down', 'Push through your whole front foot');
x('dome-pushup', 'Balance trainer push-up', 'push', 'chest triceps', 'abs shoulders', 'str hiit', dome({ at: [0, 0, 0.5], back: 1, lv: 2, cam: 58 }), [pose(PLANK, 1, { flat: 0, p: [0, 0.53, 0], r: [62, 0, 0], h: ['w', 0.27, 0.3, 0.5], a: [0, 0, 1] }, 'Press'), pose(PLANK, 1.3, { flat: 0, p: [0, 0.31, 0.02], r: [74, 0, 0], h: ['w', 0.27, 0.3, 0.5], e: [0.8, -0.6, -0.5], a: [0, 0, 1] }, 'Lower')],
  'Turn the dome over and hold the flat edge', 'Keep the platform level', 'Lower your chest to the platform');
x('dome-plank', 'Balance trainer plank', 'core', 'abs', 'shoulders glutes', 'core str', dome({ at: [0, 0, 0.52], hold: 1, cam: 62 }), breathe(pose(PLANK, 1, { flat: 0, p: [0, 0.42, -0.02], r: [66, 0, 0], h: ['w', 0.07, 0.275, 0.7], e: [0.3, -0.4, -1], a: [0, 1, 0] }), 0.004),
  'Rest your forearms on the dome', 'Squeeze your glutes', 'Keep your body in one line');
x('dome-climber', 'Balance trainer climber', 'core', 'abs', 'shoulders quads', 'core cardio hiit', dome({ at: [0, 0, 0.5], back: 1, rpc: 2, lv: 2, cam: 58 }), alt(pose(PLANK, 0.45, { flat: 0, p: [0, 0.56, 0], r: [62, 0, 0], h: ['w', 0.27, 0.3, 0.5], a: [0, 0, 1] }, 'Back'), pose(PLANK, 0.45, { flat: 0, p: [0, 0.58, 0], r: [64, 0, 0], h: ['w', 0.27, 0.3, 0.5], a: [0, 0, 1], fl: [0.09, 0.2, 0.06, 55, 0], kl: [0, 0, 1] }, 'Knee in')),
  'Turn the dome over and hold the flat edge', 'Bring one knee in at a time', 'Keep the platform from tipping');
x('dome-bridge', 'Balance trainer bridge', 'hinge', 'glutes hamstrings', 'abs', 'hiit core str', dome({ at: [0, 0, 0.44], cam: 88 }), [pose(SUP, 1, { f: [0.09, DTOP, 0.42, 0, 4] }, 'Lower'), pose(SUP, 1.1, { p: [0, 0.42, -0.06], r: [-128, 0, 0], n: [28, 0, 0], f: [0.09, DTOP, 0.42, 0, 4] }, 'Squeeze up')],
  'Put both feet on the dome', 'Press evenly through your heels', 'Lift until your body is straight');
x('dome-crunch', 'Balance trainer crunch', 'core', 'abs', 'obliques', 'core str hiit', dome({ at: [0, 0, -0.12], cam: 64 }), [pose(SUP, 1.3, { p: [0, 0.27, 0.1], r: [-76, 0, 0], s: [-22, 0, 0], f: [0.13, 0.07, 0.5, 0, 4], ...BIC }, 'Lower'), pose(SUP, 1, { p: [0, 0.27, 0.1], r: [-66, 0, 0], s: [34, 0, 0], f: [0.13, 0.07, 0.5, 0, 4], ...BIC }, 'Crunch')],
  'Rest your lower back on the dome', 'Curl your ribs toward your hips', 'Lower until your stomach stretches');
x('dome-step', 'Balance trainer step-over', 'cardio', 'quads glutes', 'calves abs', 'cardio hiit', dome({ rpc: 2, cam: 18 }), alt(pose(ATH, 0.45, { p: [0.2, 0.92, -0.06], h: CLASP, fl: [0.38, 0.07, 0, 0, 10], fr: [0.02, DTOP, 0, 0, 0] }, 'Sit'), pose(ATH, 0.4, { p: [0, 1.08, -0.04], h: CLASP, fl: [0.09, DTOP, 0, 0, 6], fr: [-0.07, DTOP, 0, 0, -6] }, 'Over')),
  'Keep one foot on the dome', 'Step up and over to the other side', 'Stay light on your feet');

/* ---------- Light weights for the warm-up and cool-down ---------- */
const kneeUp = (o: Partial<Frame> = {}) => pose(STAND, 0.7, { ...HANG, fl: [0.1, 0.52, 0.24, 6, 4], fr: [-0.1, 0.07, 0, 0, -4], kl: [0, 0.6, 1], ...o }, 'Lift');
x('wt-march', 'Weighted march', 'mobility', 'quads abs', 'glutes back', 'warm', { rpc: 2, db: 'two', load: 15, cam: 48 }, alt(kneeUp(), pose(STAND, 0.6, HANG, 'Lower')),
  'Let the weights hang still by your sides', 'Lift each knee to hip height', 'Stand tall and brace');
x('wt-twist', 'Weighted torso twist', 'mobility', 'obliques abs', 'back', 'warm', { rpc: 2, db: 'goblet', load: 15, cam: 20 }, alt(pose(STAND, 1.1, { r: [0, 10, 0], s: [0, 40, 0], n: [0, -12, 0], f: [0.17, 0.07, 0, 0, 10], h: ['c', -0.15, -0.2, 0.3], e: [0.6, -1, 0.1], a: [0, 1, 0] }, 'Twist')),
  'Hold the weight just off your chest', 'Turn from your upper back', 'Keep it slow and easy');
x('wt-reach', 'Squat to overhead reach', 'mobility', 'quads shoulders', 'glutes abs', 'warm', { db: 'goblet', load: 15, cam: 34 }, [pose(SQTOP, 0.8, { h: ['c', -0.14, 0.5, 0.06], e: [0.8, -0.4, 0.3], a: [0, 0.2, 1] }, 'Reach up'), pose(SQUAT, 1.4, { ...GOBLET, r: [30, 0, 0], p: [0, 0.5, -0.2] }, 'Lower'), pose(SQTOP, 0.9, GOBLET, 'Drive up')],
  'Sit into an easy squat', 'Stand, then reach the weight overhead', 'Lower it to your chest before the next one');
x('wt-raise', 'Light side raise overhead', 'mobility', 'shoulders', 'back', 'warm', { db: 'two', load: 8, cam: 16 }, [pose(STAND, 1.4, { h: ['c', 0.08, -0.52, 0.06], a: [0, 0, 1] }, 'Lower'), pose(STAND, 0.8, { h: ['c', 0.51, 0.02, 0.1], e: [0, 0.2, -1], a: [0, 0.4, 1], ease: 'in' }, 'Raise'), pose(STAND, 0.8, { h: ['c', 0.1, 0.52, 0.04], e: [1, 0, -0.3], a: [0, 0, 1], ease: 'out' }, 'Reach up')],
  'Use your lightest weights', 'Sweep your arms wide and up', 'Keep your ribs down at the top');
x('wt-bridge', 'Weighted glute bridge', 'hinge', 'glutes', 'hamstrings abs', 'str warm hiit', { db: 'goblet', load: 35, cam: 92 }, [
  pose(SUP, 1.2, { h: ['w', 0.12, 0.26, -0.02], e: [0.8, 0, -0.4], a: [0, 0.3, -1] }, 'Lower'), pose(SUP, 1.1, { p: [0, 0.37, -0.09], r: [-122, 0, 0], n: [26, 0, 0], h: ['w', 0.12, 0.46, -0.11], e: [0.8, 0, -0.4], a: [0, 0.3, -1] }, 'Squeeze up')],
  'Rest the weight on your hips', 'Press through your heels', 'Pause and squeeze at the top');
x('wt-lunge', 'Goblet reverse lunge', 'lunge', 'quads glutes', 'hamstrings abs', 'str warm hiit', { rpc: 2, db: 'goblet', load: 25, cam: 55 }, alt(pose(STAND, 1.1, GOBLET, 'Drive up'), pose(LUNGE, 1.4, GOBLET, 'Step back')),
  'Hug the weight to your chest', 'Step back and drop your knee', 'Stand up through the front heel');
x('wt-punch', 'Weighted punches', 'cardio', 'shoulders abs', 'chest obliques', 'warm cardio hiit', { rpc: 2, db: 'two', load: 5, cam: 40 }, alt(
  pose(ATH, 0.45, { p: [0, 0.84, 0], r: [8, 0, 0], s: [0, -22, 0], n: [0, 18, 0], fl: [0.16, 0.07, 0.14, 0, 8], fr: [-0.16, 0.1, -0.16, 22, -22], hl: ['c', -0.06, 0.04, 0.5], hr: mirrorH(GUARD), al: [-1, 0, 0], ar: [0, 0, -1], el: [0.6, -1, 0], er: [-0.4, -1, 0] }, 'Punch'),
  pose(ATH, 0.4, { p: [0, 0.82, -0.02], r: [8, 0, 0], fl: [0.16, 0.07, 0.14, 0, 8], fr: [-0.16, 0.1, -0.16, 22, -22], h: GUARD, e: [0.4, -1, 0], a: [0, 0, -1] }, 'Guard')).map(fixStance),
  'Use very light weights', 'Punch slowly and stop short of locking out', 'Turn your hips with each punch');
x('wt-step', 'Step out and press', 'mobility', 'shoulders glutes', 'calves triceps', 'warm', { rpc: 2, db: 'two', load: 10, cam: 14 }, alt(pose(STAND, 0.7, { h: ['c', 0.08, 0.05, 0.1], e: [0.6, -1, 0.2], a: [-1, 0, 0] }, 'In'), pose(STAND, 0.7, { p: [0.12, 0.89, 0], fl: [0.38, 0.07, 0, 0, 12], h: OVER, e: EL_UP, a: [-1, 0, 0] }, 'Press')),
  'Step wide as you press overhead', 'Bring the weights back to your shoulders', 'Keep your ribs down');
x('wt-knee-curl', 'Knee lift and curl', 'mobility', 'biceps abs', 'quads', 'warm', { rpc: 2, db: 'two', load: 12, cam: 42 }, alt(kneeUp({ hl: curlTop, hr: mirrorH(curlTop), el: [0.05, -1, -0.2], er: [-0.05, -1, -0.2], al: [1, 0, 0], ar: [-1, 0, 0] }), pose(STAND, 0.8, { h: ['c', 0.05, -0.53, 0.05], a: [1, 0, 0] }, 'Lower')),
  'Curl as your knee comes up', 'Lower the weights and foot together', 'Stay tall on the standing leg');
x('wt-row-open', 'Light row and open', 'mobility', 'back shoulders', 'biceps', 'warm', { db: 'two', load: 10, cam: 40 }, [pose(BENT, 1.2, { h: rowDown }, 'Lower'), pose(BENT, 0.9, { h: ['c', 0.05, -0.27, 0.1], e: [0.25, -0.4, -1] }, 'Row'), pose(BENT, 0.9, { h: rowDown }, 'Lower'), pose(BENT, 0.9, { h: ['c', 0.48, -0.02, 0.06], e: [0.1, -0.1, -1] }, 'Open')],
  'Hinge with a long back', 'Row once, then open your arms wide', 'Squeeze between your shoulder blades');
x('wt-squat-hold', 'Goblet squat stretch', 'mobility', 'glutes quads', 'lowerback', 'cool', { hold: 1, db: 'goblet', load: 20, cam: 36 }, breathe(pose(SQUAT, 1, { ...GOBLET, r: [24, 0, 0], p: [0, 0.4, -0.19], f: [0.2, 0.07, 0, 0, 26], k: [0.65, 0, 1] })),
  'Sink into a deep, easy squat', 'Use your elbows to press your knees out', 'Let the weight help you sit down');
x('wt-hinge-hold', 'Weighted hamstring stretch', 'mobility', 'hamstrings', 'lowerback glutes', 'cool', { hold: 1, db: 'two', load: 20, cam: 112 }, breathe(pose(HINGE, 1, { r: [74, 0, 0], h: ['s', -0.03, -0.52, 0.02], a: [-1, 0, 0] })),
  'Push your hips back with soft knees', 'Let light weights pull your arms down', 'Keep your back long and breathe');
x('wt-chest-hold', 'Weighted chest stretch', 'mobility', 'chest', 'shoulders', 'cool', { hold: 1, db: 'two', load: 8, cam: 36 }, breathe(pose(SUP, 1, { h: ['c', 0.44, -0.04, 0.1], e: [0.6, -0.2, -0.8], a: [0, 0, -1] }), 0),
  'Lie down and open your arms wide', 'Rest your upper arms on the floor', 'Let light weights open your chest');
x('wt-lat-hold', 'Weighted lat stretch', 'mobility', 'back', 'shoulders chest', 'cool', { hold: 1, db: 'goblet', load: 10, cam: 70 }, breathe(pose(SUP, 1, { h: ['c', -0.13, 0.48, 0.12], e: [1, 0, 0.3], a: [0, 1, 0] }), 0),
  'Lie down and reach the weight behind your head', 'Keep a soft bend in your elbows', 'Keep your ribs down and breathe');
x('wt-calf-hold', 'Weighted calf stretch', 'mobility', 'calves', 'hamstrings', 'cool', { hold: 1, each: 1, db: 'two', load: 15, cam: 66 }, breathe(pose(SPLIT, 1, { p: [0, 0.82, 0.08], r: [10, 0, 0], ...HANG, fl: [0.1, 0.07, 0.34, 0, 0], fr: [-0.1, 0.07, -0.36, 0, 0] })),
  'Step one foot back with the heel down', 'Keep your back leg straight', 'Let the weights settle you into the floor');
x('wt-hip-hold', 'Weighted hip stretch', 'mobility', 'quads', 'glutes', 'cool', { hold: 1, each: 1, db: 'goblet', load: 15, cam: 62 }, breathe(pose(LUNGE, 1, { ...GOBLET, p: [0, 0.45, 0.03], r: [-3, 0, 0], fl: [0.1, 0.07, 0.42, 0, 4], fr: [-0.1, 0.06, -0.52, 165, 0], kr: [0, -1, 0.5] })),
  'Kneel and hold the weight at your chest', 'Tuck your hips under', 'Shift forward until your front hip opens');
x('wt-side-hold', 'Weighted side stretch', 'mobility', 'obliques back', 'shoulders', 'cool', { hold: 1, each: 1, db: 'one', load: 12, cam: 8 }, breathe(pose(STAND, 1, { s: [0, 0, -24], hl: ['s', 0.04, -0.53, 0.02], hr: ['c', 0.06, 0.52, 0.02], er: [-1, 0, 0] })),
  'Let one light weight draw you to the side', 'Reach the other arm up and over', 'Keep both feet flat');
x('wt-fold-hold', 'Seated weighted fold', 'mobility', 'hamstrings lowerback', 'calves', 'cool', { hold: 1, db: 'goblet', load: 10, cam: 74 }, breathe(pose(SIT, 1, { p: [0, 0.11, -0.2], r: [22, 0, 0], s: [30, 0, 0], n: [8, 0, 0], f: [0.09, 0.09, 0.62, -75, 0], k: [0, 1, 0.2], h: ['w', 0.12, 0.3, 0.5], e: [0.9, -0.3, 0], a: [0, 0.3, 1] })),
  'Sit with your legs long in front', 'Slide the weight toward your feet', 'Stop at a gentle pull and breathe');

/* ---------- More lifts for building your own workouts ---------- */
x('one-half-squat', 'One and a half squat', 'squat', 'quads glutes', 'abs hamstrings', 'str', { db: 'goblet', load: 30, lv: 2, cam: 36 }, [pose(SQTOP, 1.1, GOBLET, 'Drive up'), pose(SQUAT, 1.6, { ...GOBLET, r: [30, 0, 0], p: [0, 0.45, -0.2] }, 'Lower'), pose(SQUAT, 0.8, { ...GOBLET, r: [22, 0, 0], p: [0, 0.66, -0.14] }, 'Rise halfway'), pose(SQUAT, 0.9, { ...GOBLET, r: [30, 0, 0], p: [0, 0.45, -0.2] }, 'Lower')],
  'Squat all the way down', 'Come halfway up, then sink again', 'Stand tall to finish one rep');
x('stagger-rdl', 'Staggered-stance deadlift', 'hinge', 'hamstrings glutes', 'lowerback', 'str', { each: 1, db: 'two', load: 30, cam: 112 }, [pose(STAND, 1.2, { h: ['s', -0.02, -0.52, 0.12], a: [-1, 0, 0], fl: [0.1, 0.07, 0.06, 0, 4], fr: [-0.1, 0.13, -0.3, 45, -4] }, 'Hips through'), pose(HINGE, 1.9, { p: [0.03, 0.82, -0.18], r: [72, 0, 0], h: ['s', -0.03, -0.52, -0.02], a: [-1, 0, 0], fl: [0.1, 0.07, 0.06, 0, 4], fr: [-0.1, 0.13, -0.3, 45, -4] }, 'Hinge')],
  'Put most of your weight on the front foot', 'Use the back toes only for balance', 'Push your hips straight back');
x('walking-lunge', 'Weighted forward lunge', 'lunge', 'quads glutes', 'hamstrings', 'str hiit', { rpc: 2, db: 'two', load: 22, lv: 2, cam: 55 }, alt(pose(STAND, 1, HANG, 'Push back'), pose(LUNGE, 1.3, { ...HANG, p: [0, 0.48, 0.3], fl: [0.1, 0.07, 0.7, 0, 4], fr: [-0.1, 0.16, -0.1, 62, -4] }, 'Step out')),
  'Take a long step forward', 'Lower with control', 'Push off the front heel to return');
x('split-pulse', 'Split squat pulse', 'lunge', 'quads glutes', 'hamstrings', 'str hiit', { each: 1, db: 'two', load: 15, lv: 2, cam: 60 }, [pose(LUNGE, 0.7, { ...HANG, p: [0, 0.6, -0.08] }, 'Rise halfway'), pose(LUNGE, 0.8, HANG, 'Lower')],
  'Stay in the bottom half of the lunge', 'Move only a few inches', 'Keep your front heel down');
x('floor-fly', 'Floor chest fly', 'push', 'chest', 'shoulders', 'str', { db: 'two', load: 20, cam: 40 }, [pose(SUP, 1.2, { h: ['c', -0.08, -0.02, 0.5], e: [1, 0, -0.3], a: [0, 0, -1] }, 'Hug'), pose(SUP, 1.8, { h: ['c', 0.42, -0.04, 0.14], e: [0.5, -0.2, -0.9], a: [0, 0, -1] }, 'Open')],
  'Keep a soft bend in your elbows', 'Open until your arms touch the floor', 'Hug the weights back together');
x('close-floor-press', 'Close-grip floor press', 'push', 'triceps chest', 'shoulders', 'str', { db: 'two', load: 30, cam: 54 }, [pose(SUP, 1.1, { h: ['c', -0.06, -0.05, 0.52], e: [0.2, -1, -0.5], a: [0, 0, -1] }, 'Press'), pose(SUP, 1.7, { h: ['c', 0.02, -0.2, 0.22], e: [0.15, -1, -0.6], a: [0, 0, -1] }, 'Lower')],
  'Palms face each other', 'Keep your elbows close to your ribs', 'Press until your arms are straight');
x('alt-floor-press', 'Alternating floor press', 'push', 'chest triceps', 'shoulders abs', 'str hiit', { rpc: 2, db: 'two', load: 28, lv: 2, cam: 50 }, alt(pose(SUP, 1.4, { h: ['c', 0.02, -0.04, 0.53], e: [0.7, -0.5, -0.5], a: [-1, 0, 0] }, 'Press'), pose(SUP, 1.4, { hl: ['c', 0.2, -0.17, 0.24], hr: ['c', -0.02, -0.04, 0.53], e: [0.6, -0.4, -1], a: [-1, 0, 0] }, 'Lower')),
  'Hold both weights over your chest', 'Lower one arm while the other stays up', 'Do not let your body roll');
x('z-press', 'Seated floor press overhead', 'press', 'shoulders triceps', 'abs', 'str', { db: 'two', load: 18, lv: 3, cam: 40 }, [pose(SIT, 1.1, { p: [0, 0.11, -0.2], r: [2, 0, 0], s: [0, 0, 0], f: [0.28, 0.09, 0.58, -75, 12], k: [0, 1, 0.2], h: OVER, e: EL_UP, a: [-1, 0, 0] }, 'Press'), pose(SIT, 1.6, { p: [0, 0.11, -0.2], r: [2, 0, 0], s: [0, 0, 0], f: [0.28, 0.09, 0.58, -75, 12], k: [0, 1, 0.2], h: PB, e: [0.6, -1, 0.1], a: [-1, 0, 0] }, 'Lower')],
  'Sit on the floor with your legs wide', 'Stay tall without leaning back', 'Press straight up');
x('y-raise', 'Y raise', 'press', 'shoulders', 'back', 'str', { db: 'two', load: 10, cam: 34 }, [pose(STAND, 1.6, { h: ['c', 0.02, -0.52, 0.1], a: [0, 0, 1] }, 'Lower'), pose(STAND, 1.2, { h: ['c', 0.24, 0.3, 0.36], e: [0.8, -0.2, -0.6], a: [0, 1, 0.2] }, 'Raise')],
  'Thumbs point up the whole way', 'Raise your arms into a wide Y', 'Lower slowly');
x('wide-row', 'Wide-elbow row', 'pull', 'back shoulders', 'biceps', 'str', { db: 'two', load: 25, cam: 46 }, [pose(BENT, 1.5, { r: [66, 0, 0], h: ['s', 0.04, -0.52, 0.02], a: [-1, 0, 0] }, 'Lower'), pose(BENT, 1.1, { r: [66, 0, 0], h: ['c', 0.2, -0.05, 0.16], e: [1, 0, -0.9], a: [-1, 0, 0] }, 'Row')],
  'Hinge with a long, flat back', 'Pull your elbows out wide', 'Squeeze between your shoulder blades');
x('underhand-row', 'Underhand row', 'pull', 'back biceps', 'lowerback', 'str', { db: 'two', load: 30, cam: 58 }, [pose(BENT, 1.5, { h: ['s', 0, -0.52, 0.03], a: [1, 0, 0] }, 'Lower'), pose(BENT, 1.1, { h: ['c', 0.02, -0.29, 0.1], e: [0.05, -0.5, -1], a: [1, 0, 0] }, 'Row')],
  'Turn your palms forward', 'Pull your elbows past your ribs', 'Lower until your arms are straight');
x('alt-row', 'Alternating row', 'pull', 'back', 'biceps abs lowerback', 'str hiit', { rpc: 2, db: 'two', load: 30, lv: 2, cam: 54 }, alt(pose(BENT, 1.1, { h: rowDown }, 'Lower'), pose(BENT, 1, { hl: ['c', 0.05, -0.27, 0.1], el: [0.25, -0.4, -1], hr: mirrorH(rowDown) }, 'Row')),
  'Hold your hinge without moving', 'Row one weight at a time', 'Do not twist as you pull');
x('drag-curl', 'Drag curl', 'arms', 'biceps', 'shoulders', 'str', { db: 'two', load: 20, cam: 52 }, [pose(STAND, 1.6, { h: ['c', 0.03, -0.53, 0.07], a: [1, 0, 0] }, 'Lower'), pose(STAND, 1.2, { h: ['c', 0.03, -0.24, 0.08], e: [0.1, -0.5, -1], a: [1, 0, 0] }, 'Curl')],
  'Slide the weights up the front of your body', 'Pull your elbows back as you curl', 'Stop at your lower ribs');
x('alt-curl', 'Alternating curl', 'arms', 'biceps', '', 'str hiit', { rpc: 2, db: 'two', load: 24, cam: 38 }, alt(pose(STAND, 1.3, { h: ['c', 0.05, -0.53, 0.05], a: [0.6, 0, 0.8] }, 'Lower'), pose(STAND, 1.1, { hl: curlTop, el: [0.05, -1, -0.2], al: [1, 0, 0], hr: ['c', -0.05, -0.53, 0.05], ar: [-0.6, 0, 0.8] }, 'Curl')),
  'Curl one arm at a time', 'Turn your palm up as you lift', 'Keep your body still');
x('goblet-curl', 'Two-hand curl', 'arms', 'biceps', '', 'str', { db: 'goblet', load: 30, cam: 44 }, [pose(STAND, 1.6, { h: ['c', -0.13, -0.5, 0.16], e: [0.4, -0.6, -0.8], a: [0, 1, 0.3] }, 'Lower'), pose(STAND, 1.1, { h: ['c', -0.13, -0.14, 0.24], e: [0.3, -1, -0.1], a: [0, 1, 0] }, 'Curl')],
  'Hold one weight by its ends', 'Keep your elbows at your sides', 'Lower until your arms are nearly straight');
x('tate-press', 'Elbows-out extension', 'arms', 'triceps', 'chest', 'str', { db: 'two', load: 15, lv: 2, cam: 30 }, [pose(SUP, 1.1, { h: ['c', -0.02, 0, 0.53], e: [1, 0, -0.1], a: [0, 1, 0] }, 'Extend'), pose(SUP, 1.7, { h: ['c', -0.1, -0.03, 0.2], e: [1, 0, 0.35], a: [0, 1, 0] }, 'Lower')],
  'Point your elbows out to the sides', 'Lower the weights to the middle of your chest', 'Straighten your arms without moving your elbows');
x('one-arm-ext', 'One-arm overhead extension', 'arms', 'triceps', '', 'str', { each: 1, db: 'one', load: 12, cam: 108 }, [pose(STAND, 1.1, { hl: ['c', -0.04, 0.52, 0.03], el: [0.5, 0.3, 1], hr: HIPS, er: [-1, -0.2, -0.6], al: [0, 0, 1] }, 'Extend'), pose(STAND, 1.7, { hl: ['c', -0.1, 0.17, -0.13], el: [0.4, 1, 0.6], al: [0, 1, 0], hr: HIPS, er: [-1, -0.2, -0.6] }, 'Lower')],
  'Keep your elbow by your ear', 'Lower the weight behind your head', 'Only your forearm moves');
x('wt-situp', 'Weighted sit-up', 'core', 'abs', 'quads', 'core str', { db: 'goblet', load: 15, lv: 2, cam: 70 }, [pose(SUP, 1.6, { h: ['c', -0.14, -0.05, 0.2], e: [1, -0.5, 0.2], a: [0, 1, 0] }, 'Lower'), pose(SUP, 1.1, { p: [0, 0.12, 0], r: [-24, 0, 0], s: [30, 0, 0], h: ['c', -0.14, -0.05, 0.2], e: [1, -0.5, 0.2], a: [0, 1, 0] }, 'Sit up')],
  'Hold the weight on your chest', 'Roll up one bone at a time', 'Lower slowly');
x('wt-dead-bug', 'Weighted dead bug', 'core', 'abs', 'shoulders', 'core str', { rpc: 2, db: 'two', load: 8, lv: 2, cam: 66 }, alt(pose(DB, 1.1, {}, 'Return'), pose(DB, 1.5, { hl: ['c', 0.02, 0.5, 0.14], fr: [-0.08, 0.16, 0.84, -40, 0] }, 'Lower')),
  'Lower the opposite arm and leg', 'Keep your lower back on the floor', 'Breathe out as you reach');
x('wt-crunch', 'Weighted reach crunch', 'core', 'abs', '', 'core str', { db: 'goblet', load: 12, cam: 66 }, [pose(SUP, 1.2, { h: ['c', -0.13, 0.02, 0.5], e: [1, -0.4, 0], a: [0, 0, -1] }, 'Lower'), pose(SUP, 1, { s: [44, 0, 0], n: [6, 0, 0], h: ['s', -0.13, 0.5, 0.1], e: [1, -0.4, 0], a: [0, 0, -1] }, 'Crunch')],
  'Hold the weight straight up', 'Reach it toward the ceiling', 'Lower one bone at a time');
x('plank-drag', 'Plank pull-through', 'core', 'abs obliques', 'shoulders back', 'core str', { each: 1, db: 'one', load: 15, lv: 3, cam: 20 }, [
  pose(PLANK, 0.8, { flat: 0, f: [0.22, 0.13, -0.74, 60, 0], hl: ['w', 0.34, 0.12, 0.3], hr: ['w', -0.18, 0.045, 0.52], el: [0.7, -0.4, -0.6] }, 'Reach'), pose(PLANK, 1.1, { flat: 0, f: [0.22, 0.13, -0.74, 60, 0], hl: ['w', -0.12, 0.12, 0.3], hr: ['w', -0.2, 0.045, 0.52], el: [0.7, -0.6, -0.2] }, 'Pull across')],
  'Set your feet wide', 'Drag the weight across under your chest', 'Keep your hips level');
x('spider-pushup', 'Knee-to-elbow push-up', 'push', 'chest abs', 'triceps obliques', 'str hiit', { rpc: 2, lv: 3, cam: 52 }, alt(pose(PLANK, 1, {}, 'Press'), pose(PUSHLOW, 1.3, { fl: [0.36, 0.24, -0.26, 60, 20], kl: [1, 0.1, 0.6] }, 'Lower')),
  'Bring one knee toward your elbow as you lower', 'Keep your hips low and level', 'Press back up to a plank');
x('lean-pushup', 'Lean-forward push-up', 'push', 'shoulders chest', 'triceps abs', 'str', { lv: 3, cam: 66 }, [pose(PLANK, 1.1, { p: [0, 0.43, 0.14], r: [74, 0, 0], h: ['w', 0.21, 0.045, 0.42], f: [0.09, 0.15, -0.67, 72, 0] }, 'Press'), pose(PUSHLOW, 1.6, { p: [0, 0.22, 0.17], h: ['w', 0.21, 0.045, 0.42], f: [0.09, 0.15, -0.66, 80, 0], e: [0.4, -1, -0.8] }, 'Lower')],
  'Lean your shoulders past your hands', 'Keep your elbows close', 'Brace so your hips stay in line');
x('shin-raise', 'Shin raise', 'squat', 'calves', '', 'str hiit warm', { cam: 64 }, [pose(STAND, 1.2, { p: [0, 0.9, -0.06], r: [-3, 0, 0], h: HIPS, e: [1, -0.2, -0.6], f: [0.1, 0.07, 0.12, 0, 6] }, 'Lower'), pose(STAND, 0.9, { p: [0, 0.9, -0.06], r: [-3, 0, 0], h: HIPS, e: [1, -0.2, -0.6], f: [0.1, 0.075, 0.12, -28, 6] }, 'Lift toes')],
  'Lean your hips back against a wall', 'Pull your toes up toward your shins', 'Lower them slowly');
x('bb-floor-press', 'Barbell floor press', 'push', 'chest triceps', 'shoulders', 'str', bar(105, { lv: 2, cam: 46 }), [pose(SUP, 1.1, { h: ['c', 0.12, -0.05, 0.5], e: [0.7, -0.5, -0.5], a: GRIPDOWN }, 'Press'), pose(SUP, 1.7, { h: ['c', 0.17, -0.15, 0.24], e: [0.7, -0.5, -0.9], a: GRIPDOWN }, 'Lower')],
  'Have someone hand you the bar, or start from low blocks', 'Lower until your elbows touch the floor', 'Pause, then press');
x('bb-shrug', 'Barbell shrug', 'pull', 'back', 'shoulders', 'str', bar(135, { cam: 24 }), [pose(STAND, 1.1, BARHANG, 'Lower'), pose(STAND, 0.9, { h: ['s', 0.05, -0.46, 0.11], e: [0.6, -0.2, -0.8], a: GRIPDOWN, lift: 26, n: [-4, 0, 0] }, 'Shrug')],
  'Let the bar hang at arm’s length', 'Lift your shoulders straight up', 'Pause, then lower slowly');
x('bb-stagger-rdl', 'Staggered barbell deadlift', 'hinge', 'hamstrings glutes', 'lowerback', 'str', bar(85, { each: 1, lv: 2, cam: 112 }), [pose(STAND, 1.2, { ...BARHANG, fl: [0.1, 0.07, 0.06, 0, 4], fr: [-0.1, 0.13, -0.3, 45, -4] }, 'Hips through'), pose(HINGE, 2, { p: [0.03, 0.82, -0.18], r: [70, 0, 0], h: ['s', 0.05, -0.52, -0.02], a: GRIPDOWN, fl: [0.1, 0.07, 0.06, 0, 4], fr: [-0.1, 0.13, -0.3, 45, -4] }, 'Hinge')],
  'Put most of your weight on the front foot', 'Keep the bar against your thigh', 'Push your hips straight back');
x('bb-reverse-lunge', 'Barbell reverse lunge', 'lunge', 'quads glutes', 'hamstrings abs', 'str', racked(75, 1.42, 0.62, { bb: 'back', rpc: 2, lv: 3, cam: 70 }), alt(pose(STAND, 1.2, ONBACK, 'Drive up'), pose(LUNGE, 1.6, ONBACK, 'Step back')),
  'Step back from the rack before you start', 'Lower your back knee toward the floor', 'Drive up through the front heel');

function mirrorH(h: Hand): Hand { return [h[0], -h[1], h[2], h[3]]; }
/** Boxing keeps one stance while the arms alternate. */
function fixStance(f: Frame): Frame { return { ...f, fl: [0.16, 0.07, 0.14, 0, 8], fr: [-0.16, 0.1, -0.16, 22, -22] }; }

/* ---------- More bodyweight moves for the back, hamstrings, triceps and shoulders ---------- */
const LONG = pose(SUP, 1, { f: [0.1, 0.09, 0.68, -35, 0] }), RAISED = pose(PRONE, 1, { s: [-20, 0, 0] });
x('long-bridge', 'Long-leg bridge', 'hinge', 'hamstrings glutes', 'lowerback', 'str hiit core', { cam: 100 }, [pose(LONG, 0.9, {}, 'Lower'), pose(LONG, 1.1, { p: [0, 0.3, 0], r: [-112, 0, 0], n: [18, 0, 0] }, 'Lift')],
  'Dig your heels into the floor', 'Keep only a small bend in your knees', 'Lift until your body is straight');
x('bridge-walkout', 'Hamstring walkout', 'hinge', 'hamstrings', 'glutes abs', 'str hiit core', { lv: 2, cam: 100 }, (() => { const up = pose(SUP, 0.5, { p: [0, 0.35, -0.05], r: [-120, 0, 0], n: [24, 0, 0] }), step = (a: number, b: number, y: number, l: string) => pose(up, 0.5, { p: [0, y, -0.02], r: [-110, 0, 0], fl: [0.12, 0.08, a, -20, 4], fr: [-0.12, 0.08, b, -20, -4] }, l); return [pose(up, 0.6, {}, 'Bridge'), step(0.55, 0.42, 0.33, 'Walk out'), step(0.55, 0.68, 0.3, 'Walk out'), step(0.55, 0.42, 0.33, 'Walk in')]; })(),
  'Start at the top of a bridge', 'Walk your heels out in small steps', 'Do not let your hips drop');
x('bridge-march', 'Bridge march', 'hinge', 'hamstrings glutes', 'abs', 'core hiit warm', { rpc: 2, cam: 86 }, alt(pose(SUP, 0.6, { p: [0, 0.37, -0.09], r: [-122, 0, 0], n: [26, 0, 0] }, 'Hold'), pose(SUP, 0.6, { p: [0, 0.36, -0.09], r: [-122, 0, 0], n: [26, 0, 0], fl: [0.1, 0.62, 0.32, -10, 0], kl: [0, 1, 0.2] }, 'Lift knee')),
  'Hold your hips high', 'Lift one knee at a time', 'Keep both hips level');
x('sl-reach', 'Single-leg reach', 'hinge', 'hamstrings glutes', 'lowerback abs', 'hiit warm core', { each: 1, lv: 2, cam: 108 }, [pose(STAND, 1, { h: CLASP, fr: [-0.1, 0.14, -0.12, 30, 0] }, 'Stand tall'), pose(HINGE, 1.4, { p: [0.04, 0.88, -0.05], r: [76, 0, 0], h: ['c', 0.05, 0.52, 0.06], e: [1, 0, 0.3], a: [0, 1, 0], fr: [-0.1, 0.86, -0.88, 90, 0], kr: [0, -1, 0] }, 'Reach')],
  'Reach your hands and heel apart', 'Keep your hips square to the floor', 'Move slowly and look at one spot');
x('heel-squeeze', 'Lying leg curl', 'hinge', 'hamstrings', 'glutes', 'core hiit warm', { cam: 76 }, [pose(PRONE, 1, { n: [-24, 0, 0], h: ['w', 0.1, 0.03, 0.7], e: [1, 0, -0.2], a: [0, 0, -1] }, 'Reach'), pose(PRONE, 1.1, { n: [-24, 0, 0], h: ['w', 0.1, 0.03, 0.7], e: [1, 0, -0.2], a: [0, 0, -1], f: [0.08, 0.49, -0.36, 80, 0] }, 'Curl')],
  'Lie on your front, knees together', 'Pull your heels toward your hips', 'Lower slowly as if held back');
x('prone-y', 'Floor Y raise', 'pull', 'back shoulders', 'lowerback', 'core hiit warm', { cam: 40 }, [pose(PRONE, 0.9, { h: ['c', 0.24, 0.46, 0.08], a: [0, 1, 0] }, 'Lower'), pose(PRONE, 1.1, { s: [-14, 0, 0], h: ['c', 0.24, 0.46, -0.08], a: [0, 1, 0] }, 'Lift')],
  'Reach your arms out in a Y', 'Lift with your upper back', 'Keep your forehead near the floor');
x('prone-t', 'Floor T raise', 'pull', 'back shoulders', 'lowerback', 'core hiit warm', { cam: 40 }, [pose(PRONE, 0.9, { h: ['c', 0.52, 0.04, 0.08], a: [0, 1, 0] }, 'Lower'), pose(PRONE, 1.1, { s: [-14, 0, 0], h: ['c', 0.5, 0.04, -0.14], a: [0, 1, 0] }, 'Lift')],
  'Stretch your arms straight to the sides', 'Squeeze your shoulder blades together', 'Lift only as high as feels smooth');
x('prone-row', 'Superman row', 'pull', 'back', 'lowerback glutes', 'str core hiit', { lv: 2, cam: 52 }, [pose(RAISED, 1, { h: ['c', 0.04, 0.52, 0], f: [0.1, 0.22, -0.83, 150, 0] }, 'Reach'), pose(RAISED, 0.9, { h: ['c', 0.16, -0.16, -0.06], e: [0.4, -0.6, -1], f: [0.1, 0.22, -0.83, 150, 0] }, 'Row')],
  'Hold your chest and legs off the floor', 'Row your elbows past your ribs', 'Reach long before each pull');
x('close-knee-pushup', 'Close-grip knee push-up', 'push', 'triceps chest', 'shoulders', 'str hiit', { cam: 60 }, [pose(kp, 0.8, { h: ['w', 0.09, 0.045, 0.42] }, 'Press'), pose(kp, 1.2, { p: [0, 0.19, 0.03], r: [84, 0, 0], h: ['w', 0.09, 0.045, 0.44], e: [0.35, -1, -0.5] }, 'Lower')],
  'Hands together under your chest', 'Elbows brush your ribs', 'Keep a straight line to your knees');
x('floor-extension', 'Bodyweight triceps extension', 'arms', 'triceps', 'chest abs', 'str hiit', { lv: 2, cam: 66 }, [pose(PLANK, 0.8, { h: ['w', 0.15, 0.045, 0.66], p: [0, 0.42, 0.01], r: [72, 0, 0] }, 'Press'), pose(FPLANK, 1.2, { h: ['w', 0.15, 0.045, 0.72], p: [0, 0.31, 0.01], r: [80, 0, 0] }, 'Lower')],
  'Start in a plank, hands ahead of you', 'Bend only your elbows', 'Press the floor away with your palms');
x('scap-pushup', 'Shoulder blade push-up', 'push', 'shoulders chest', 'abs back', 'warm core hiit', { cam: 60 }, [pose(PLANK, 0.8, { r: [68, 0, 0], s: [8, 0, 0] }, 'Push away'), pose(PLANK, 0.9, { p: [0, 0.42, 0.03], r: [74, 0, 0], s: [-6, 0, 0] }, 'Sink')],
  'Keep your elbows straight', 'Let your chest sink between your shoulders', 'Push the floor away at the top');
x('pike-tap', 'Pike shoulder tap', 'press', 'shoulders', 'abs triceps', 'core hiit', { rpc: 2, lv: 2, cam: 62 }, (() => { const b = pose(PLANK, 0.5, { p: [0, 0.84, -0.2], r: [128, 0, 0], f: [0.14, 0.13, -0.62, 45, 0], h: ['w', 0.2, 0.045, 0.36] }); return alt(pose(b, 0.5, {}, 'Set'), pose(b, 0.5, { hl: ['c', -0.28, -0.02, 0.12], el: [0.2, -0.4, 1] }, 'Tap')); })(),
  'Lift your hips high', 'Touch one hand to the other shoulder', 'Keep your hips steady');

adaptive(x); bands(x); steps(x); skills(x); machines(x); cardio(x); boxing(x);
for (const e of EXERCISES) face(e);
/** Easier, harder and different versions of the moves above. EXERCISES holds only the moves themselves. */
export const VERSIONS: Exercise[] = EXERCISES.flatMap(versionsOf).map(face);
export const BY_ID = Object.fromEntries([...EXERCISES, ...VERSIONS].map((e) => [e.id, e])) as Record<string, Exercise>;
const kin = new Map<string, Exercise[]>(); for (const v of VERSIONS) kin.set(v.of!, [...(kin.get(v.of!) ?? []), v]);
export const plainId = (id: string) => id.split('~')[0];
/** The plain move behind a version, and all versions of a move. */
export const rootOf = (e: Exercise) => (e.of ? BY_ID[e.of] : e);
export const familyOf = (e: Exercise): Exercise[] => kin.get(e.of ?? e.id) ?? [];

/** Exercise names and cues in terms of what the user is holding and sitting on. */
export function inTerms(text: string, tool?: string, seat?: string) {
  if (tool === 'kb') text = text.replace(/Dumbbell/g, 'Kettlebell').replace(/dumbbell/g, 'kettlebell');
  if (tool === 'rings') text = text.replace('Suspension', 'Ring').replace(/strap handles|straps/g, 'rings').replace(/strap/g, 'ring');
  if (seat === 'chair' || seat === 'stool') text = text.replace(/^Bench (?!press)/, seat === 'chair' ? 'Chair ' : 'Stool ').replace(/bench/g, seat);
  return text;
}
export const nameOf = (id: string, tool?: string, seat?: string) => inTerms(BY_ID[id].name, tool, seat);
