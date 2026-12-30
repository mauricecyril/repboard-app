// Which hands may move out of the body's way in a move, and which hold something that stays put.
import type { Exercise, Rig } from '../data/exercises.ts';
import { Guard, type Frame } from './pose.ts';
import type { Shape } from './touch.ts';

/** What the hands pull or push on these follows the hands, so they can give way. */
const LOOSE = new Set<Rig | undefined>([undefined, 'cable', 'gym', 'band', 'land', 'rack', 'straps', 'rings', 'step', 'dome', 'wall']);
export function guardFor(e: Exercise, shape: Shape, grip: number, mirrored = false, frames: Frame[] = e.frames): Guard {
  const f = e.frames[0], firm = (h: 'hl' | 'hr') => f[h][0] === 'w' && !LOOSE.has(e.rig), l = firm('hl'), r = firm('hr');
  return new Guard(frames, { shape, grip, firm: mirrored ? [r, l] : [l, r], pair: e.bb === 'hands' || e.db === 'goblet' || e.db === 'swing' });
}
