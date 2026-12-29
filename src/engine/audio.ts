// Buzzer, countdown and voice. The built-in sounds are synthesised, so nothing has to load. Any of them can be replaced by the user's own.
import { bytesOf } from './clips.ts';
import { LINES, NO_HYPE, nth, type ClipRef, type Hype, type When } from './hype.ts';

export const BUZZERS = { arena: 'Arena buzzer', bell: 'Boxing bell', whistle: 'Whistle', chime: 'Soft chime', airhorn: 'Air horn', siren: 'Siren', gong: 'Gong', klaxon: 'Klaxon', triple: 'Triple beep', cowbell: 'Cowbell', digital: 'Digital alarm', horn: 'Ship horn', drop: 'Bass drop', laser: 'Laser' } as const;
export type Buzzer = keyof typeof BUZZERS;
export const BEEPS = { beep: 'Beep', tick: 'Clock tick', wood: 'Wood block', drum: 'Drum', ping: 'Ping', voice: 'Spoken numbers' } as const;
export type Beep = keyof typeof BEEPS;
/** Moments that can have the user's own sound. */
export const CUES = { count: 'Countdown', buzzer: 'End of work', go: 'Start of work', half: 'Switch sides', reps: 'Reps done', finish: 'Workout complete' } as const;
export type Cue = keyof typeof CUES;
export interface SoundOptions { buzzer?: Buzzer; beep?: Beep; cues?: Partial<Record<Cue, string>>; hype?: Hype; clips?: ClipRef[]; sound: boolean; voice: boolean; volume: number; rate?: number }
interface NativeVoice { speak?(s: string): void; speakRate?(r: number): void; buzz?(ms: number): void }
const native = () => (globalThis as { RepNative?: NativeVoice }).RepNative;

export class Sound {
  private ctx?: AudioContext; private out?: GainNode; private bufs = new Map<string, AudioBuffer>(); private busy = new Set<string>(); private playing: { cue?: AudioBufferSourceNode; talk?: AudioBufferSourceNode } = {}; private counting = false;
  opt: SoundOptions; /** Hears for how many seconds something needs to be heard, so music can make way. */ loud?: (sec: number) => void;
  constructor(opt: SoundOptions) { this.opt = opt; }
  /** Call from a tap so browsers allow audio. */
  unlock() {
    if (!this.ctx) {
      const C = globalThis.AudioContext ?? (globalThis as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!C) return;
      this.ctx = new C(); const comp = this.ctx.createDynamicsCompressor(); this.out = this.ctx.createGain(); this.out.connect(comp); comp.connect(this.ctx.destination);
    }
    void this.ctx.resume().catch(() => {}); void this.prepare();
  }
  /** Decodes the user's sounds ahead of time, so they start on the beat. */
  async prepare(ids: string[] = [...Object.values(this.opt.cues ?? {}), ...(this.opt.hype?.cheer ? (this.opt.clips ?? []).map((c) => c.id) : [])]) {
    for (const id of ids) { const b = bytesOf(id); if (!this.ctx || !b || this.bufs.has(id) || this.busy.has(id)) continue; this.busy.add(id); try { this.bufs.set(id, await this.ctx.decodeAudioData(b.slice().buffer as ArrayBuffer)); } catch { /* damaged */ } this.busy.delete(id); }
  }
  /** Plays one of the user's sounds. False when it is missing, so the built-in one can stand in. */
  clip(id: string | undefined, as: 'cue' | 'talk' = 'cue') {
    const b = id && this.bufs.get(id); if (!b || !this.ctx || !this.out || this.opt.volume <= 0) return false;
    this.stop(as); this.loud?.(b.duration); const s = this.ctx.createBufferSource(); s.buffer = b; this.out.gain.value = Math.min(1, this.opt.volume); s.connect(this.out); s.start(); this.playing[as] = s; return true;
  }
  private stop(as: 'cue' | 'talk') { try { this.playing[as]?.stop(); } catch { /* finished */ } this.playing[as] = undefined; }
  private mine(c: Cue) { return this.opt.sound && this.clip(this.opt.cues?.[c]); }
  private tone(freq: number, at: number, len: number, type: OscillatorType, gain: number, to?: number) {
    if (!this.opt.sound || !this.ctx || !this.out) return;
    const t = this.ctx.currentTime + at, o = this.ctx.createOscillator(), g = this.ctx.createGain(), out = Math.min(0.05, len * 0.4);
    this.out.gain.value = Math.max(0, Math.min(1, this.opt.volume));
    o.type = type; o.frequency.setValueAtTime(freq, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + len); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + Math.min(0.012, len * 0.2)); g.gain.setValueAtTime(gain, t + len - out); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    o.connect(g); g.connect(this.out); o.start(t); o.stop(t + len + 0.02);
  }
  /** Struck sounds: loud at once, then ringing away. */
  private hit(freq: number, at: number, len: number, type: OscillatorType, gain: number, to?: number) {
    if (!this.opt.sound || !this.ctx || !this.out) return;
    const t = this.ctx.currentTime + at, o = this.ctx.createOscillator(), g = this.ctx.createGain(); this.out.gain.value = Math.max(0, Math.min(1, this.opt.volume));
    o.type = type; o.frequency.setValueAtTime(freq, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + len * 0.6); g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0001, t + len); o.connect(g); g.connect(this.out); o.start(t); o.stop(t + len + 0.02);
  }
  /** Call when a new interval starts, so a long countdown recording can play again. */
  fresh() { this.counting = false; this.stop('talk'); }
  /** One countdown beat. A recording longer than a second plays once, from the first beat. */
  count(n = 0) {
    if (this.opt.sound) this.loud?.(1.1);
    this.stop('talk'); const id = this.opt.sound ? this.opt.cues?.count : undefined, b = id && this.bufs.get(id);
    if (b) { if (b.duration <= 1.05 || !this.counting) this.clip(id); this.counting = true; return; }
    const k = this.opt.beep ?? 'beep';
    if (k === 'voice' && n) { if (this.opt.sound) this.say(String(n), true); }
    else if (k === 'tick') { this.hit(2600, 0, 0.05, 'square', 0.35); this.hit(1900, 0.09, 0.05, 'square', 0.2); }
    else if (k === 'wood') { this.hit(1150, 0, 0.09, 'sine', 0.9); this.hit(1720, 0, 0.05, 'triangle', 0.4); }
    else if (k === 'drum') { this.hit(190, 0, 0.32, 'sine', 1, 55); this.hit(420, 0, 0.05, 'triangle', 0.4); }
    else if (k === 'ping') { this.hit(1568, 0, 0.6, 'sine', 0.6); this.hit(3136, 0, 0.3, 'sine', 0.15); }
    else this.tone(880, 0, 0.12, 'sine', 0.7);
  }
  go() { this.buzz(120); if (this.mine('go')) return; this.tone(660, 0, 0.12, 'square', 0.28); this.tone(990, 0.13, 0.42, 'square', 0.3); }
  /** The end of a work interval, in the user's choice of sound. */
  buzzer(own = true) {
    if (this.opt.sound) this.loud?.(1.6); const b = this.opt.buzzer; this.buzz(500); if (own && this.mine('buzzer')) return;
    if (b === 'bell') { for (const at of [0, 0.3, 0.6]) for (const [f, g] of [[1244, 0.4], [1870, 0.2], [2960, 0.1]]) this.tone(f, at, 0.45, 'sine', g); }
    else if (b === 'whistle') { for (const f of [2350, 2430]) { this.tone(f, 0, 0.2, 'triangle', 0.4); this.tone(f, 0.28, 0.6, 'triangle', 0.4); } }
    else if (b === 'chime') { this.tone(784, 0, 0.35, 'sine', 0.6); this.tone(587, 0.3, 0.7, 'sine', 0.6); }
    else if (b === 'airhorn') { for (const at of [0, 0.22, 0.44]) for (const f of [466, 588, 698]) this.tone(f, at, at === 0.44 ? 0.75 : 0.17, 'sawtooth', 0.3); }
    else if (b === 'siren') { for (const at of [0, 0.5, 1]) { this.tone(620, at, 0.25, 'triangle', 0.6, 1240); this.tone(1240, at + 0.25, 0.25, 'triangle', 0.6, 620); } }
    else if (b === 'gong') { for (const [f, g, l] of [[98, 0.8, 2.6], [147, 0.45, 2.2], [233, 0.35, 1.8], [349, 0.2, 1.2], [523, 0.12, 0.7]]) this.hit(f, 0, l, 'sine', g); }
    else if (b === 'klaxon') { for (const at of [0, 0.42]) { this.tone(330, at, 0.34, 'sawtooth', 0.4, 440); this.tone(165, at, 0.34, 'square', 0.25, 220); } }
    else if (b === 'triple') for (const at of [0, 0.2, 0.4]) this.tone(1047, at, 0.13, 'square', 0.35);
    else if (b === 'cowbell') for (const at of [0, 0.22, 0.44, 0.55]) { this.hit(562, at, 0.3, 'square', 0.4); this.hit(845, at, 0.24, 'square', 0.3); }
    else if (b === 'digital') { for (let i = 0; i < 8; i++) this.tone(i % 4 === 3 ? 1760 : 2093, i * 0.12 + (i > 3 ? 0.12 : 0), 0.07, 'square', 0.28); }
    else if (b === 'horn') { for (const [f, g] of [[87, 0.6], [110, 0.45], [131, 0.4], [174, 0.2]]) this.tone(f, 0, 1.5, 'sawtooth', g); }
    else if (b === 'drop') { this.tone(420, 0, 0.9, 'sine', 0.9, 38); this.tone(210, 0, 0.9, 'triangle', 0.4, 38); }
    else if (b === 'laser') for (const at of [0, 0.18, 0.36]) this.tone(2400, at, 0.16, 'sawtooth', 0.25, 180);
    else for (const [f, g] of [[196, 0.42], [247, 0.32], [98, 0.4]]) this.tone(f, 0, 0.85, 'sawtooth', g);
  }
  half() { this.stop('talk'); this.buzz(200); if (this.mine('half')) return; this.tone(740, 0, 0.14, 'triangle', 0.8); this.tone(740, 0.2, 0.2, 'triangle', 0.8); }
  /** Marks each part of a rep. Lower for the way down, higher for the way up. */
  tick(high: boolean) { this.tone(high ? 660 : 440, 0, 0.05, 'sine', 0.32); }
  repsDone() { if (this.mine('reps')) return; this.tone(784, 0, 0.1, 'sine', 0.5); this.tone(1175, 0.1, 0.22, 'sine', 0.5); }
  finish() { this.stop('talk'); this.buzz(600); if (this.mine('finish')) return; [523, 659, 784, 1047].forEach((f, i) => this.tone(f, i * 0.16, i === 3 ? 0.8 : 0.2, 'square', 0.25)); }
  /** Encouragement from the built-in voice or the user's recordings. `room` is how many seconds are free. */
  cheer(when: When, i: number, room: number) {
    const h = this.opt.hype ?? NO_HYPE; if (!h.cheer) return;
    const own = h.from === 'voice' ? [] : (this.opt.clips ?? []).filter((c) => c.when === when && c.sec <= room && this.bufs.has(c.id)), lines = LINES[when];
    // With both sources on, they take turns.
    if (own.length && (h.from === 'mine' || (i >> 1) % 2 === 0) && this.clip(own[nth(i, own.length)].id, 'talk')) return;
    if (h.from !== 'mine') this.say(lines[nth(i, lines.length)], true);
  }
  private buzz(ms: number) { try { const n = native(); if (n?.buzz) n.buzz(ms); else navigator.vibrate?.(ms); } catch { /* not supported */ } }
  /** `always` speaks even when the move announcements are off. */
  say(text: string, always = false) {
    if ((!this.opt.voice && !always) || this.opt.volume <= 0) return; this.stop('talk'); this.loud?.(0.6 + text.length * 0.065);
    const n = native(); if (n?.speak) { n.speakRate?.(this.opt.rate ?? 1.05); n.speak(text); return; }
    try { const s = globalThis.speechSynthesis; if (!s) return; s.cancel(); const u = new SpeechSynthesisUtterance(text); u.volume = this.opt.volume; u.rate = this.opt.rate ?? 1.05; s.speak(u); } catch { /* not supported */ }
  }
  close() { void this.ctx?.close().catch(() => {}); this.ctx = undefined; this.bufs.clear(); }
  hush() { this.stop('cue'); this.stop('talk'); try { globalThis.speechSynthesis?.cancel(); } catch { /* not supported */ } }
}
