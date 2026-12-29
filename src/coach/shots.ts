// Still pictures of a move for paper: each position in turn, and one that shows how far the body travels.
import { BY_ID } from '../data/exercises.ts';
import type { Jpeg } from '../engine/pdf.ts';
import type { Move, Shot } from '../engine/sheet.ts';
import type { Figure } from './figure.ts';
import { cycle, poseAt, type Frame } from './pose.ts';
import { BONES } from './skeleton.ts';
import { Stage } from './stage.ts';

const SIZE = 360, BACK = '#dfe3e8', PATH = '#d3212c';
/** Seconds into the movement of up to three positions that differ, the starting one first. */
export function poses(frames: Frame[]): number[] {
  const at: { t: number; p: number[] }[] = []; let t = 0;
  for (let i = 0; i < frames.length; i++) { if (i) t += frames[i].d; const { solved: s } = poseAt(frames, i ? t - 0.001 : 0); at.push({ t: i ? t : 0, p: BONES.flatMap((b) => [s.pos[b].x, s.pos[b].y, s.pos[b].z]) }); }
  const far = (a: number[], b: number[]) => { let m = 0; for (let i = 0; i < a.length; i += 3) m = Math.max(m, Math.hypot(a[i] - b[i], a[i + 1] - b[i + 1], a[i + 2] - b[i + 2])); return m; };
  const top = Math.max(...at.map((x) => far(x.p, at[0].p))), out = [at[0]];
  // The hardest point always counts. Others join when they differ clearly from every one that is in.
  const peak = at.find((x) => far(x.p, at[0].p) >= top - 1e-6)!; if (top > 0.02) out.push(peak);
  for (const x of at) if (out.length < 3 && out.every((o) => far(o.p, x.p) > Math.max(0.3, top * 0.5))) out.push(x);
  return out.sort((a, b) => a.t - b.t).map((x) => Math.min(x.t, cycle(frames) - 0.001));
}
type Ctx = CanvasRenderingContext2D;
function arrow(c: Ctx, l: [number, number][]) {
  const p = l.map(([x, y]): [number, number] => [x * SIZE, y * SIZE]), draw = (color: string, w: number) => {
    c.strokeStyle = c.fillStyle = color; c.lineWidth = w; c.lineJoin = c.lineCap = 'round'; c.beginPath(); p.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke();
    // The head follows the last stretch of the path.
    const [x, y] = p[p.length - 1], b = [...p].reverse().find(([a, q]) => Math.hypot(a - x, q - y) > 12) ?? p[0], r = Math.atan2(y - b[1], x - b[0]), s = 13; c.beginPath(); for (const [d, a] of [[s * 0.9, 0], [s, 2.45], [s, -2.45]]) c.lineTo(x + Math.cos(r + a) * d, y + Math.sin(r + a) * d); c.closePath(); c.fill(); c.stroke();
  };
  draw('#ffffff', 9); draw(PATH, 4.5);
}
/** Draws one move after another, and lets the page breathe in between. `on` hears how many are done. */
export async function shoot(moves: Move[], figure: Figure, on: (n: number) => void, stop: () => boolean): Promise<{ shots: Map<string, Shot[]>; pics: Map<string, Jpeg> }> {
  const shots = new Map<string, Shot[]>(), pics = new Map<string, Jpeg>(); if (!moves.length) return { shots, pics };
  const stage = new Stage(document.createElement('canvas'), { lowPower: true, figure }); stage.size(SIZE, SIZE, 1);
  const c = document.createElement('canvas'); c.width = c.height = SIZE; const x = c.getContext('2d')!;
  try {
    for (const [i, m] of moves.entries()) {
      if (stop()) break; const e = BY_ID[m.ex], clean = () => { x.globalAlpha = 1; x.fillStyle = BACK; x.fillRect(0, 0, SIZE, SIZE); }, list: Shot[] = [];
      const keep = async (id: string, label: string) => { const b = await new Promise<Blob | null>((ok) => c.toBlob(ok, 'image/jpeg', 0.86)); if (b) { pics.set(id, { bytes: new Uint8Array(await b.arrayBuffer()), w: SIZE, h: SIZE }); list.push({ id, label }); } };
      stage.setTool(m.tool ?? 'db'); stage.setExercise(e, { seat: m.seat, weighted: !!m.tool && m.tool !== 'rings' && m.tool !== 'stack' });
      const at = poses(e.frames), names = at.length > 2 ? ['1. Start', '2. Then', '3. Then'] : at.length > 1 ? ['Start', 'Finish'] : ['Hold'];
      for (const [k, t] of at.entries()) { stage.draw(t); clean(); x.drawImage(stage.canvas, 0, 0); await keep(`${m.key}|${k}`, names[k]); }
      if (at.length > 1) {
        // The path from the start to the hardest point, with the start as a shadow.
        const paths: Record<string, [number, number][]> = {}, to = at.length > 2 ? at[2] : at[1];
        for (let k = 0; k <= 14; k++) { stage.draw((to * k) / 14); for (const [n, p] of Object.entries(stage.spots())) (paths[n] ??= []).push(p); }
        clean(); stage.draw(0); x.globalAlpha = 0.32; x.drawImage(stage.canvas, 0, 0); x.globalAlpha = 1; stage.draw(to); x.drawImage(stage.canvas, 0, 0);
        const long = Object.entries(paths).map(([n, p]) => ({ n, p, d: p.reduce((a, q, k) => a + (k ? Math.hypot(q[0] - p[k - 1][0], q[1] - p[k - 1][1]) : 0), 0) })).sort((a, b) => b.d - a.d), side = (n: string) => n.slice(0, 4), drawn: string[] = [];
        for (const l of long) if (drawn.length < 2 && l.d > 0.02 && l.d > long[0].d * 0.45 && !drawn.some((n) => n !== l.n && side(n) === side(l.n) && Math.hypot(paths[n][14][0] - l.p[14][0], paths[n][14][1] - l.p[14][1]) < 0.12)) { drawn.push(l.n); arrow(x, l.p); }
        await keep(`${m.key}|r`, 'Range of motion');
      }
      shots.set(m.key, list); on(i + 1); await new Promise((ok) => setTimeout(ok, 0));
    }
  } finally { stage.dispose(); stage.renderer.forceContextLoss(); }
  return { shots, pics };
}
