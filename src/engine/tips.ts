// Form and technique tips for every move: what to do, how to breathe, what to avoid, where to feel it, and how far the joints travel.
// The travel is measured on the coach's own animation, so it is a picture to follow and not a target for every body.
import type { Vector3 } from 'three';
import { cycle, poseAt } from '../coach/pose.ts';
import { HITS, inTerms, RIDES, rootOf, type Exercise, type Muscle } from '../data/exercises.ts';

/** Where tips show. */
export interface Tips { /** On the workout screen while the reps run. */ board: boolean; /** In the lineup before a workout. */ lineup: boolean; /** How long each one stays, in seconds. */ every: number }
export const TIPS: Tips = { board: true, lineup: true, every: 8 };
export const readTips = (t?: Partial<Tips>): Tips => ({ board: t?.board !== false, lineup: t?.lineup !== false, every: [5, 8, 12].includes(t?.every as number) ? t!.every! : TIPS.every });
export type TipKind = 'do' | 'breathe' | 'avoid' | 'feel';
export const TIP: Record<TipKind, string> = { do: 'Do', breathe: 'Breathe', avoid: 'Avoid', feel: 'Feel it in' };
export interface Tip { kind: TipKind; text: string }

const FEEL: Record<Muscle, string> = { quads: 'the front of your thighs', hamstrings: 'the back of your thighs', glutes: 'your glutes', calves: 'your calves', chest: 'your chest', shoulders: 'your shoulders', triceps: 'the back of your arms', biceps: 'the front of your upper arms', back: 'your upper back and sides', lowerback: 'your lower back', abs: 'the front of your belly', obliques: 'the sides of your waist' };
const lying = (e: Exercise) => e.frames[0].r[0] < -45, prone = (e: Exercise) => e.frames[0].r[0] > 60 && e.frames[0].hl[0] === 'w' && e.frames[0].hl[2] < 0.2;
/** The mistakes that matter most for each kind of move. */
function avoid(e: Exercise): string[] {
  if (HITS.has(e.rig)) return e.on === 'feet' ? ['Kicking harder than your balance allows', 'Landing on your toes instead of your shin or foot'] : ['A bent wrist when the glove lands', 'Dropping the other hand from your face'];
  if (e.rig === 'rower') return ['Pulling with your arms before your legs push', 'Rounding your back at the front']; if (e.rig === 'tread') return ['Holding the rails while you move', 'Steps that land far ahead of you']; if (e.rig === 'stairs' || e.rig === 'ellip') return ['Leaning your weight on the handles', 'Rising onto your toes with every step']; if (e.rig === 'bike' || e.rig === 'airbike') return ['Hips that rock from side to side', 'Hunched shoulders and tight hands'];
  if (e.hold && e.pattern === 'mobility') return ['Bouncing or forcing it', 'Holding your breath'];
  if (e.muscles[0] === 'calves') return ['Bouncing off the bottom', 'Rolling onto the outside of your feet'];
  switch (e.pattern) {
    case 'squat': return e.station === 'sled' ? ['Hips that curl off the pad', 'Knees that lock hard at the top'] : ['Knees that cave inward', 'Heels that lift off the floor'];
    case 'lunge': return ['A front knee that drops inward', 'Pushing off the back foot'];
    case 'hinge': return lying(e) ? ['Arching your lower back at the top', 'Pushing through your toes'] : e.rig === 'mach' || e.rig === 'gym' || e.back && e.on ? ['Swinging the weight', 'Letting the stack drop'] : ['Rounding your lower back', 'Turning it into a squat'];
    case 'push': return prone(e) ? ['Hips that sag or pike up', 'Elbows flared straight out to the sides'] : ['Bouncing the weight at the bottom', 'Shoulders that creep up to your ears'];
    case 'press': return e.muscles.includes('back') || /raise|fly|rotate/.test(e.id) ? ['Swinging the weight up', 'Shrugging your shoulders'] : ['Leaning back to finish the press', 'Wrists that bend backward'];
    case 'pull': return e.rig === 'bar' || e.rig === 'rings' ? ['Swinging to get started', 'Stopping short at the bottom'] : ['Jerking with your lower back', 'Shoulders that round forward at the end'];
    case 'arms': return ['Swinging your body to help', 'Elbows that drift around'];
    case 'core': return lying(e) ? ['Pulling on your neck', 'A lower back that lifts off the floor'] : prone(e) ? ['Hips that sag toward the floor', 'Holding your breath'] : ['Twisting through your lower back', 'Rushing the return'];
    case 'full': return ['Speed before you know each position', 'Rounding your back to reach the floor'];
    case 'cardio': return e.impact ? ['Loud, flat landings', 'Knees that fall inward when you land'] : ['Hunched shoulders', 'Holding your breath'];
    default: return ['Forcing the end of the range', 'Rushing'];
  }
}
function breathe(e: Exercise): string {
  if (e.hold) return e.pattern === 'mobility' ? 'Slow and deep. Ease in a little each time you breathe out' : 'Short, steady breaths. Do not hold your breath';
  if (HITS.has(e.rig)) return 'A short, sharp breath out with every strike'; if (e.rig === 'rower') return 'Out as you pull, in as you slide forward';
  if (e.pattern === 'cardio' || RIDES.has(e.rig)) return 'Find a rhythm and keep it, in and out through nose and mouth'; if (e.pattern === 'mobility') return 'In as you open up, out as you fold or turn';
  switch (e.pattern) {
    case 'squat': case 'lunge': return e.muscles[0] === 'calves' ? 'Out as you rise, in as you lower' : e.station === 'sled' ? 'In as your knees bend, out as you press' : 'In on the way down, out as you stand up';
    case 'hinge': return lying(e) ? 'Out as you lift your hips, in as you lower' : 'In as you lower, out as you come up'; case 'push': case 'press': return 'In as you lower, out as you press'; case 'pull': case 'arms': return 'Out as you pull or curl, in as you let it back'; case 'core': return 'Out as you tighten your belly, in as you return'; default: return 'Out on the effort, in on the way back';
  }
}
/** Every tip for a move, with its own three cues first. */
export function tipsFor(e: Exercise, tool?: string, seat?: string): Tip[] {
  const cues = e.of ? [e.cues[0], ...rootOf(e).cues] : e.cues, root = e.of ? { ...rootOf(e), hold: e.hold, impact: e.impact } as Exercise : e;
  return [...cues.map((t) => ({ kind: 'do' as const, text: inTerms(t, tool, seat) })), { kind: 'breathe' as const, text: breathe(root) }, ...avoid(root).map((t) => ({ kind: 'avoid' as const, text: t })), { kind: 'feel' as const, text: `${e.muscles.slice(0, 2).map((m) => FEEL[m]).join(' and ')}` }].filter((x) => x.text);
}
/** The order on the workout screen, so different kinds take turns. */
export function boardTips(e: Exercise, tool?: string, seat?: string): Tip[] { const t = tipsFor(e, tool, seat), d = t.filter((x) => x.kind === 'do'), a = t.filter((x) => x.kind === 'avoid'), one = (k: TipKind) => t.filter((x) => x.kind === k); return [d[0], d[1], ...one('breathe'), d[2], a[0], ...d.slice(3), a[1], ...one('feel')].filter(Boolean); }

/* ---------- How far the joints travel ---------- */
export const JOINT = { knee: 'Knee bend', hip: 'Hip bend', elbow: 'Elbow bend', shoulder: 'Arm lift' } as const;
export interface Range { joint: keyof typeof JOINT; from: number; to: number }
const angle = (a: Vector3, b: Vector3, c: Vector3) => { const u = a.clone().sub(b), v = c.clone().sub(b); return (Math.acos(Math.max(-1, Math.min(1, u.dot(v) / (u.length() * v.length() || 1)))) * 180) / Math.PI; };
const near = new Map<string, Range[]>();
/** The joints that move most, in degrees, from the animation. A straight knee or elbow is 0. */
export function rangeOf(e: Exercise): Range[] {
  const hit = near.get(e.id); if (hit) return hit; const all: Record<string, [number, number]> = {}, c = cycle(e.frames);
  const add = (k: string, v: number) => { const o = all[k]; all[k] = o ? [Math.min(o[0], v), Math.max(o[1], v)] : [v, v]; };
  for (let i = 0; i < 24; i++) { const { solved: { pos } } = poseAt(e.frames, (i / 24) * c); for (const S of ['L', 'R'] as const) { add(`knee${S}`, 180 - angle(pos[`thigh${S}`], pos[`shin${S}`], pos[`foot${S}`])); add(`elbow${S}`, 180 - angle(pos[`upper${S}`], pos[`fore${S}`], pos[`hand${S}`])); add(`hip${S}`, Math.max(0, 168 - angle(pos.chest, pos[`thigh${S}`], pos[`shin${S}`]))); add(`shoulder${S}`, angle(pos.pelvis, pos[`upper${S}`], pos[`fore${S}`])); } }
  const out = (['knee', 'hip', 'elbow', 'shoulder'] as const).map((joint) => { const [a, b] = [all[`${joint}L`], all[`${joint}R`]], m = b[1] - b[0] > a[1] - a[0] ? b : a, r = (n: number) => Math.round(n / 5) * 5; return { joint, from: r(m[0]), to: r(m[1]) }; }).filter((x) => x.to - x.from >= 15).sort((a, b) => b.to - b.from - (a.to - a.from)).slice(0, 3);
  near.set(e.id, out); return out;
}
export const rangeText = (e: Exercise) => rangeOf(e).map((r) => `${JOINT[r.joint]} ${r.from}° to ${r.to}°`).join(', ');
