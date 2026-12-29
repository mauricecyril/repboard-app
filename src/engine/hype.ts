// Coaching tips and motivation during a workout: when to speak, and what the built-in coach says.
import type { Segment } from './generate.ts';

export interface Hype {
  /** Spoken form tips for the move in progress. */ form: boolean;
  /** Encouragement. */ cheer: boolean;
  /** Where encouragement comes from: the built-in voice, the user's recordings, or a mix. */ from: 'voice' | 'mine' | 'both';
  /** 1 now and then, 2 every interval, 3 twice in longer intervals. */ often: 1 | 2 | 3;
}
export const NO_HYPE: Hype = { form: false, cheer: false, from: 'both', often: 2 };
export type When = 'work' | 'rest' | 'end';
export interface ClipRef { id: string; sec: number; when: When }

export const LINES: Record<When, string[]> = {
  work: ['Strong work. Keep going.', 'You have got this.', 'Stay with it.', 'Breathe and keep moving.', 'Nice and controlled.', 'Hold that pace.', 'Every rep counts.', 'Stay tall, stay strong.', 'You are doing great.', 'Push through, almost there.', 'Good rhythm. Keep it up.', 'Finish what you started.'],
  rest: ['Good set. Shake it out.', 'Breathe in deep, and let it go.', 'Well done. Get ready for the next one.', 'Take a sip of water.', 'Nice work. Reset and refocus.', 'Relax your shoulders.'],
  end: ['That is how it is done.', 'You showed up, and you finished.'],
};
export interface Moment { at: number; what: 'form' | 'cheer' }
/** Seconds into a segment at which the coach speaks. Stays clear of the opening call, the side switch and the countdown. */
export function moments(s: Segment, i: number, h: Hype, count: number): Moment[] {
  const kinds = [h.form && s.kind === 'work' && 'form', h.cheer && 'cheer'].filter(Boolean) as Moment['what'][];
  if (!kinds.length || (s.kind !== 'work' && s.kind !== 'rest') || s.sec < (s.kind === 'work' ? 20 : 30)) return [];
  // Rest already announces the next move, so it gets at most one line.
  if (s.kind === 'rest') return h.often === 1 ? [] : fit([{ at: Math.max(12, s.sec * 0.5), what: 'cheer' }]);
  if (h.often === 1) return i % 4 < 2 ? fit([{ at: s.sec * 0.6, what: kinds[(i >> 2) % kinds.length] }]) : [];
  if (h.often === 3 && s.sec >= 40) return fit([{ at: s.sec * 0.25, what: kinds[0] }, { at: s.sec * 0.68, what: kinds[kinds.length - 1] }]);
  return fit([{ at: s.sec * 0.6, what: kinds[(i >> 1) % kinds.length] }]);
  function fit(l: Moment[]) {
    const last = s.sec - count - 5;
    return l.map((m) => { let at = Math.min(m.at, last); if (s.split && Math.abs(at - s.sec / 2) < 5) at = s.sec / 2 + 5; return { ...m, at }; }).filter((m) => m.at >= 5 && m.at <= last);
  }
}
/** One of `n` choices, spread out so neighbours differ and phone and TV agree. */
export const nth = (i: number, n: number, salt = 0) => (n ? (i * 7 + salt * 3 + Math.floor(i / n)) % n : 0);
