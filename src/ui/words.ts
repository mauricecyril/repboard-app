// Words and colors for one part of a workout, shared by the player, the lists and the Roku.
import { BY_ID } from '../data/exercises.ts';
import type { Segment, Workout } from '../engine/generate.ts';

export type Tone = 'red' | 'orange' | 'green' | 'blue' | 'yellow';
export function tone(s: Segment): Tone {
  if (s.kind === 'ready') return 'yellow'; if (s.kind === 'rest') return 'blue'; if (s.kind === 'warm' || s.kind === 'cool') return 'green';
  return s.zone === 'easy' || s.zone === 'base' ? 'green' : s.zone === 'push' && s.goal !== 'required' ? 'orange' : 'red';
}
/** HIIT and lifting are red. Orange is kept for the middle effort in zone-based cardio. */
export const toneIn = (w: Workout, s: Segment): Tone => { const t = tone(s); return t === 'orange' && w.focus !== 'cardio' ? 'red' : t; };
/** 40 lb each */
export const weightText = (s: Segment) => `${s.weight} ${s.unit ?? 'lb'}${BY_ID[s.ex!].db === 'two' ? ' each' : s.tool === 'plates' ? ' of plates' : ''}`;
export const goalText = (s: Segment) => s.most ? `As many as you can, at least ${s.split ? `${Math.ceil(s.reps! / 2)} each side` : s.reps}` : s.goal === 'required' ? (s.split ? `${Math.ceil(s.reps! / 2)} reps each side` : `${s.reps} reps`) : s.goal === 'optional' ? (s.split ? `Aim for ${Math.ceil(s.reps! / 2)} each side` : `Aim for ${s.reps} reps`) : s.goal === 'time' ? (BY_ID[s.ex!].rig === 'bike' ? { easy: 'Light resistance', base: 'Medium resistance', push: 'Heavy resistance', max: 'All out', lift: 'Heavy resistance' }[s.zone ?? 'base'] : 'As fast as you can') : s.split ? 'Hold, then switch sides' : 'Hold';
