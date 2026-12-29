import { BY_ID } from '../data/exercises.ts';
import { phaseAt, type Phase } from './tempo.ts';
import { repSeconds, type Segment, type Workout } from './generate.ts';

export type PlayerEvent = 'segment' | 'count' | 'half' | 'repsdone' | 'finish' | 'state';
export interface Status { i: number; left: number; playing: boolean; done: boolean }

export interface RepView {
  /** Completed reps on this side, out of `total`. */
  n: number; total: number;
  /** Progress through the current rep, 0 to 1. */
  frac: number;
  side: 0 | 1; done: boolean;
  /** Seconds into the exercise animation. */
  anim: number;
  /** With a tempo: the part of the rep, the seconds left in it and how long it lasts. */
  part?: { phase: Phase; left: number; sec: number; q: number; i: number };
}
/** Where a segment stands, `elapsed` seconds in. Pure, so phone and TV always agree. */
export function repView(s: Segment, elapsed: number): RepView {
  const half = s.sec / 2, side: 0 | 1 = s.split && elapsed >= half ? 1 : 0, t = side ? elapsed - half : elapsed;
  if (!s.ex) return { n: 0, total: 0, frac: 0, side, done: false, anim: t };
  const natural = repSeconds(BY_ID[s.ex]);
  if (!s.reps || !s.repSec) return { n: 0, total: 0, frac: 0, side, done: false, anim: t };
  const total = s.split ? Math.ceil(s.reps / 2) : s.reps, span = s.split ? half : s.sec;
  const pace = s.goal === 'optional' && !s.tempo ? span / total : s.repSec, f = t / pace, n = Math.min(total, Math.floor(f + 1e-6));
  const done = (s.goal === 'required' || !!s.tempo) && n >= total;
  if (s.tempo) { const k = done ? total - 1 : Math.floor(f + 1e-6), x = phaseAt(BY_ID[s.ex], s.tempo, done ? pace : t - k * pace, k); if (x) return { n, total, frac: done ? 1 : f - k, side, done, anim: k * natural + x.anim, ...(done ? {} : { part: { phase: x.phase, left: x.left, sec: x.sec, q: x.q, i: x.i } }) }; }
  return { n, total, frac: done ? 1 : f - Math.floor(f + 1e-6), side, done, anim: Math.min(f, done ? total : f) * natural };
}

/** Which set of its exercise a segment is, within its block. */
export function setOf(w: Workout, s: Segment) {
  const same = w.segments.filter((x) => x.kind === 'work' && x.ex === s.ex && x.block === s.block);
  return { n: same.indexOf(s) + 1, of: same.length };
}
export class Player {
  /** Seconds actually trained, and intervals finished without skipping. */
  spent = 0; worked = 0; finished = 0;
  /** Segments that count as done: finished, reps completed, or most of the way through when skipped. */
  readonly did = new Set<number>();
  /** Seconds of beeps before each change. */
  countFrom = 3;
  i = 0; left: number; playing = false; done = false;
  private timer?: ReturnType<typeof setInterval>; private last = 0;
  private subs = new Set<(e: PlayerEvent, n?: number) => void>();
  w: Workout; private now: () => number;
  constructor(w: Workout, now: () => number = () => performance.now()) { this.w = w; this.now = now; this.left = w.segments[0].sec; }
  get seg() { return this.w.segments[this.i]; }
  get next(): Segment | undefined { return this.w.segments[this.i + 1]; }
  /** Seconds into the current segment, smooth between ticks. */
  get elapsed() { return this.seg.sec - Math.max(0, this.left - (this.playing ? (this.now() - this.last) / 1000 : 0)); }
  on(f: (e: PlayerEvent, n?: number) => void) { this.subs.add(f); return () => { this.subs.delete(f); }; }
  private emit(e: PlayerEvent, n?: number) { this.subs.forEach((f) => f(e, n)); }

  play() { if (this.playing || this.done) return; this.playing = true; this.last = this.now(); this.timer = setInterval(() => this.tick(), 50); this.emit('state'); }
  pause() { if (!this.playing) return; this.tick(); this.playing = false; clearInterval(this.timer); this.emit('state'); }
  toggle() { if (this.playing) this.pause(); else this.play(); }
  stop() { this.playing = false; clearInterval(this.timer); }

  /** Advance by wall-clock time. Catches up across segments after the device slept. */
  tick() {
    if (!this.playing) return;
    const t = this.now(); let dt = (t - this.last) / 1000; this.last = t;
    while (dt > 0 && !this.done) {
      const s = this.seg, before = this.left, use = Math.min(dt, before), quiet = dt > 2;
      this.left = before - use; dt -= use; this.log(s, use, this.left <= 1e-6);
      if (!quiet) {
        for (let n = this.countFrom; n > 0; n--) if (before > n && this.left <= n && s.sec > (n > 3 ? n * 2 : 4)) this.emit('count', n);
        if (s.split && before > s.sec / 2 && this.left <= s.sec / 2) this.emit('half');
        if (s.goal === 'required' && !repView(s, s.sec - before).done && repView(s, s.sec - this.left).done) this.emit('repsdone');
      }
      if (this.left <= 1e-6) this.advance();
    }
  }
  private log(s: Segment, sec: number, ended: boolean) { this.spent += sec; if (s.kind === 'work') { this.worked += sec; if (ended) this.finished++; } }
  /** Counts the interval in progress when the user stops early. */
  close() { this.mark(); }
  private mark() { const s = this.seg, el = s.sec - this.left; if (s.kind === 'work' && (el >= s.sec * 0.6 || repView(s, el).done)) this.did.add(this.i); }
  private advance() {
    this.mark();
    if (this.i >= this.w.segments.length - 1) { this.left = 0; this.done = true; this.stop(); this.emit('finish'); return; }
    this.i++; this.left = this.seg.sec; this.emit('segment');
  }
  skip(dir: 1 | -1) {
    if (this.done) return;
    this.last = this.now();
    if (dir > 0) { this.advance(); return; }
    // Early in a segment, back means the previous one. Later, it restarts the current one.
    if (this.seg.sec - this.left < 3 && this.i > 0) this.i--;
    this.left = this.seg.sec; this.emit('segment');
  }
  /** Leaves the rest of the warm-up or cool-down out. */
  skipPart() {
    if (this.done) return; this.mark(); const b = this.seg.block; let k = this.i + 1; while (k < this.w.segments.length && this.w.segments[k].block === b) k++;
    this.last = this.now(); if (k >= this.w.segments.length) { this.i = this.w.segments.length - 1; this.left = 0; this.done = true; this.stop(); this.emit('finish'); return; }
    this.i = k; this.left = this.seg.sec; this.emit('segment');
  }
  /** Takes a version of this workout with a different move in it. The set in progress starts over. */
  swap(w: Workout) { if (w === this.w || w.segments.length !== this.w.segments.length) return; const was = this.seg; this.w = w; if (this.seg.ex !== was.ex) { this.left = this.seg.sec; this.last = this.now(); this.emit('segment'); } else this.emit('state'); }
  add(sec: number) { this.left = Math.min(this.seg.sec, this.left + sec); this.emit('state'); }
  status(): Status { return { i: this.i, left: Math.max(0, this.seg.sec - this.elapsed), playing: this.playing, done: this.done }; }
  /** Follow a remote player. */
  sync(s: Status) {
    if (!Number.isInteger(s.i) || s.i < 0 || s.i >= this.w.segments.length || !Number.isFinite(s.left)) return;
    const was = this.seg, before = Math.max(0, was.sec - this.elapsed);
    if (s.i === this.i) this.log(was, Math.max(0, Math.min(3, before - s.left)), false); else if (s.i === this.i + 1 && before < 1.6) this.log(was, before, true);
    if (s.i > this.i || s.done) { this.left = s.i === this.i + 1 && before < 1.6 ? 0 : before; this.mark(); }
    const moved = s.i !== this.i, flip = s.playing !== this.playing;
    this.i = s.i; this.left = Math.max(0, Math.min(this.seg.sec, s.left)); this.last = this.now(); this.playing = !!s.playing; clearInterval(this.timer);
    if (s.done && !this.done) { this.done = true; this.playing = false; this.emit('finish'); return; }
    if (moved) this.emit('segment'); if (flip) this.emit('state');
  }
  get totalLeft() { return this.w.segments.slice(this.i + 1).reduce((a, s) => a + s.sec, 0) + (this.seg.sec - this.elapsed); }
}
