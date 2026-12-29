// Roku has no web browser and cannot draw 3D, so the phone sends it finished text and pictures.
// The Roku keeps the clock and answers with the same status messages as every other Repboard screen.
import { cycle } from '../coach/pose.ts';
import { Stage } from '../coach/stage.ts';
import { BY_ID, inTerms, nameOf } from '../data/exercises.ts';
import { ZONES, type Segment } from '../engine/generate.ts';
import { setOf } from '../engine/player.ts';
import { code, height, readPace, SAY, steps } from '../engine/tempo.ts';
import type { Tool } from '../engine/weights.ts';
import { goalText, toneIn, weightText, type Tone } from '../ui/words.ts';
import type { Look, ToTv } from './protocol.ts';

const COLORS: Record<Look, Record<Tone, string>> = {
  classic: { red: 'd3222a', orange: 'e8590c', green: '0f7a43', blue: '1747c9', yellow: 'ffcf1a' }, safe: { red: 'a8320a', orange: 'a85100', green: '4a505c', blue: '0a55b5', yellow: 'ffcf1a' }, night: { red: '6f1217', orange: '7a3406', green: '0b3f25', blue: '12275e', yellow: 'b38f0c' },
};
const MAP: Record<Tone, string> = { red: 'd3222a', orange: 'e8590c', green: '2f9e65', blue: '5b82f0', yellow: 'ffcf1a' };
const hex = (c: string) => `0x${c.toUpperCase()}FF`;
interface Shot { ex: string; tool?: Tool; seat?: Segment['seat']; mirrored: boolean; n: number; figure: string }
let shots = new Map<string, Shot>(), now = '';

/** Every word and number the Roku shows, worked out here. Names are lowercase because Roku ignores case in some places. */
export function slim(m: Extract<ToTv, { t: 'load' }>) {
  const { workout: w, opt: o } = m, keys = new Map<string, string>(), map = new Map<string, Shot>(), moves: Record<string, { cyc: number; rpc: number; h: number[] }> = {};
  const pic = (s: Segment, mirrored: boolean) => {
    const id = [s.ex, s.tool, s.seat, mirrored].join('|'); let k = keys.get(id); if (k) return k; k = `m${keys.size}`; keys.set(id, k);
    const e = BY_ID[s.ex!], cyc = cycle(e.frames), n = e.hold ? 6 : Math.max(10, Math.min(16, Math.round(cyc * 5))), h = Array.from({ length: 24 }, (_, i) => height(e, (i / 24) * cyc));
    map.set(k, { ex: e.id, tool: s.tool, seat: s.seat, mirrored, n, figure: o.figure }); moves[k] = { cyc, rpc: e.repsPerCycle, h: h.some((x) => x === null) ? [] : h.map((x) => Math.round(x! * 100) / 100) }; return k;
  };
  const segs = w.segments.map((s, i) => {
    const show = s.ex ? s : w.segments.slice(i + 1).find((x) => x.ex), nx = w.segments.slice(i + 1).find((x) => x.ex), t = toneIn(w, s), e = show && BY_ID[show.ex!], blk = w.blocks[show?.block ?? s.block], set = show?.kind === 'work' ? setOf(w, show) : { n: 0, of: 0 }, past = show?.kind === 'work' ? o.past?.[show.ex!] : undefined;
    return {
      kind: s.kind, sec: s.sec, b: s.block, color: hex(COLORS[o.look][t]), dark: t === 'yellow', mapc: hex(MAP[t]), block: blk.name, line2: show?.stations && show.stations > 1 ? `Move ${show.station} of ${show.stations}` : '',
      state: s.kind === 'ready' ? 'Get ready' : s.kind === 'rest' ? s.note ?? (show && show.block !== s.block ? 'Rest, then a new block' : 'Rest, next up') : s.kind === 'warm' ? 'Warm up' : s.kind === 'cool' ? (w.focus === 'mobility' || w.focus === 'recovery' ? (s.ex && BY_ID[s.ex].hold ? 'Stretch' : 'Move easily') : 'Cool down') : s.zone && s.zone !== 'lift' && w.focus === 'cardio' ? ZONES[s.zone].name : s.note ?? 'Work',
      name: show ? nameOf(show.ex!, show.tool, show.seat) : 'Rest', goalt: show ? [goalText(show), show.weight !== undefined ? weightText(show) : '', show.plates ?? ''].filter(Boolean).join(', ') : '', set: set.of > 1 ? `${s.ex ? 'Set' : 'Next: set'} ${set.n} of ${set.of}` : '', at: set.n, of: set.of,
      nextup: s.ex && nx ? `Next: ${nameOf(nx.ex!, nx.tool, nx.seat)}, ${goalText(nx)}` : s.ex ? 'Last one. Finish strong.' : blk.detail, cues: e ? e.cues.map((c) => inTerms(c, show!.tool, show!.seat)).join('\n') : '',
      note: `${s.side ? `${s.side}. ` : ''}${s.tempo ? `Tempo ${code(s.tempo)}. ` : ''}${past ?? ZONES[s.zone ?? 'push'].rpe}`, key: show ? pic(show, false) : '', key2: s.split ? pic(s, true) : '',
      reps: s.reps ?? 0, repsec: s.repSec ?? 0, goal: s.goal ?? '', split: !!s.split, steps: s.tempo && s.ex ? Array.from({ length: BY_ID[s.ex].repsPerCycle }, (_, r) => steps(BY_ID[s.ex!], s.tempo!, r).map((x) => ({ say: SAY[x.phase], sec: x.sec, a: x.a, b: x.b, up: x.phase === 'up' || x.phase === 'top' }))) : [],
    };
  });
  return { shots: map, msg: { t: 'load', id: w.id, title: w.title, o: { sound: o.sound, volume: o.volume, count: o.count, pace: readPace(o.pace) }, at: m.at, segs, moves } };
}
let stage: Stage | null = null, flat: HTMLCanvasElement | null = null;
/** Small Rokus have little memory for pictures. */
export const count = (s: { n: number }, lite = false) => (lite ? Math.min(10, s.n) : s.n);
/** Draws one move as a strip of pictures. JPEG on a plain panel is small, and every Roku can show it. */
export function* frames(s: Shot, lite = false): Generator<string> {
  const SIZE = lite ? 400 : 480, n = count(s, lite);
  if (!stage) { stage = new Stage(document.createElement('canvas'), { lowPower: true, figure: s.figure }); }
  stage.size(SIZE, SIZE, 1);
  flat ??= document.createElement('canvas'); if (flat.width !== SIZE) flat.width = flat.height = SIZE; const g = flat.getContext('2d')!, e = BY_ID[s.ex], c = cycle(e.frames);
  for (let i = 0; i < n; i++) {
    // The next picture may be asked for after another move was drawn, so the scene is set every time.
    stage.setFigure(s.figure); stage.setTool(s.tool ?? 'db'); stage.setExercise(e, { mirrored: s.mirrored, seat: s.seat, weighted: !!s.tool && s.tool !== 'rings' && s.tool !== 'stack' }); stage.draw((i / n) * c);
    g.fillStyle = '#c9ced4'; g.fillRect(0, 0, SIZE, SIZE); g.drawImage(stage.canvas, 0, 0, SIZE, SIZE); yield flat.toDataURL('image/jpeg', 0.82).split(',')[1];
  }
}
let job = 0;
/** Turns the messages for other screens into ones for a Roku. */
export function toRoku(m: ToTv, send: (json: string) => void) {
  if (m.t === 'clip' || m.t === 'music') return;
  if (m.t === 'load') { const x = slim(m); shots = x.shots; now = m.workout.id; job++; send(JSON.stringify(x.msg)); return; }
  send(JSON.stringify(m));
}
/** The Roku asks for the pictures it lacks. True when the message was one of those. */
export function fromRoku(raw: unknown, send: (json: string) => void): boolean {
  let m: { t?: string; id?: string; key?: string; lite?: boolean }; try { m = (typeof raw === 'string' ? JSON.parse(raw) : raw) as typeof m; } catch { return true; }
  if (m?.t !== 'want') return false;
  const s = m.id === now && m.key ? shots.get(m.key) : undefined; if (!s) return true;
  const mine = ++job, lite = m.lite === true, it = frames(s, lite), n = count(s, lite), id = now, key = m.key!; let i = 0;
  const next = () => { if (mine !== job) return; try { const f = it.next(); if (f.done) return; send(JSON.stringify({ t: 'img', id, key, i: i++, n, d: f.value })); setTimeout(next, 15); } catch { /* no WebGL: the TV still shows the timers */ } };
  next(); return true;
}
