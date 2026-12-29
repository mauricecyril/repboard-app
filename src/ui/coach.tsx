import { useEffect, useRef, useState } from 'preact/hooks';
import { Stage } from '../coach/stage.ts';
import type { Figure } from '../coach/figure.ts';
import { cycle } from '../coach/pose.ts';
import { BY_ID, nameOf, type Exercise, type Seat } from '../data/exercises.ts';
import type { Tool } from '../engine/weights.ts';
import { get } from '../store.ts';
import { isTv } from './env.ts';

const holds = (t?: Tool) => !!t && t !== 'rings' && t !== 'stack';
export const calm = () => globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
interface Props { ex: Exercise; figure: Figure; mirrored?: boolean; /** What the coach holds. Leave out for empty hands. */ tool?: Tool; seat?: Seat; time?: () => number; /** Camera sway in degrees. */ turn?: number; onPhase?: (label: string) => void; label?: string }

/** The live coach. `time` gives seconds into the movement, or it free-runs. */
export function Coach(p: Props) {
  const box = useRef<HTMLDivElement>(null), live = useRef(p), stage = useRef<Stage | null>(null), [failed, fail] = useState(false);
  live.current = p;
  useEffect(() => {
    const el = box.current!, c = document.createElement('canvas'); el.append(c);
    let s: Stage; try { s = new Stage(c, { tool: p.tool, figure: p.figure, lowPower: isTv || get().settings.screen.quality === 'low', shadows: get().settings.screen.shadows }); } catch { fail(true); c.remove(); return; }
    stage.current = s; s.setExercise(live.current.ex, { mirrored: live.current.mirrored, seat: live.current.seat, weighted: holds(live.current.tool) });
    // Draw at up to 2x on phones and 900 lines on TVs, then back off if frames run long.
    let q = 1, raf = 0, last = 0, slow = 0, n = 0, phase = ''; const t0 = performance.now();
    const fit = () => { const w = Math.max(1, el.clientWidth), h = Math.max(1, el.clientHeight); s.size(w, h, { auto: Math.max(0.6, Math.min(devicePixelRatio || 1, isTv ? 900 / h : 2) * q), low: Math.min(1, devicePixelRatio || 1) * 0.8, high: Math.min(3, Math.max(1, devicePixelRatio || 1)) }[get().settings.screen.quality]); };
    const ro = new ResizeObserver(fit); ro.observe(el); fit();
    const loop = (t: number) => {
      raf = requestAnimationFrame(loop); if (document.hidden) return; if (get().settings.screen.fps && t - last < 28) return;
      const dt = t - last; last = t; if (n++ > 20 && dt < 500) slow = slow * 0.95 + (dt > (get().settings.screen.fps ? 50 : 34) ? 0.05 : 0);
      if (slow > 0.6 && q > 0.5) { q *= 0.75; slow = 0; n = 0; fit(); }
      const l = live.current, sec = l.time ? l.time() : calm() ? cycle(l.ex.frames) * 0.4 : (t - t0) / 1000, d = s.draw(sec, calm() ? 0 : Math.sin(t / 5200) * (l.turn ?? get().settings.pro.turn));
      if (d && d.label !== phase) { phase = d.label; l.onPhase?.(phase); }
    };
    raf = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); s.dispose(); s.renderer.forceContextLoss(); c.remove(); stage.current = null; };
  }, []);
  useEffect(() => { stage.current?.setFigure(p.figure); }, [p.figure]);
  useEffect(() => { stage.current?.setTool(p.tool ?? 'db'); stage.current?.setExercise(p.ex, { mirrored: p.mirrored, seat: p.seat, weighted: holds(p.tool) }); }, [p.ex.id, p.mirrored, p.tool, p.seat]);
  return <div class="coach" ref={box} role="img" aria-label={p.label ?? `${nameOf(p.ex.id, p.tool, p.seat)}, animated`}>{failed && <p>The animation needs WebGL, which this browser has turned off. Timers and cues still work.</p>}</div>;
}

/* Still images for lists come from one shared off-screen stage. */
let still: Stage | null | undefined; const cache = new Map<string, string>(), waiting: { key: string; ex: Exercise; tool?: Tool; seat?: Seat; figure: Figure; done: (u: string) => void }[] = []; let busy = false;
function work() {
  const j = waiting.shift(); if (!j) { busy = false; return; }
  if (!cache.has(j.key)) try {
    if (still === undefined) { still = new Stage(document.createElement('canvas'), { lowPower: true }); still.size(168, 168, 1); }
    if (still) { still.setFigure(j.figure); still.setTool(j.tool ?? 'db'); still.setExercise(j.ex, { seat: j.seat, weighted: holds(j.tool) }); let at = 0; const k = j.ex.frames.length > 5 ? Math.floor(j.ex.frames.length / 2) : 1; for (let i = 1; i <= k; i++) at += j.ex.frames[i].d; still.draw(at); const c = document.createElement('canvas'); c.width = c.height = 168; c.getContext('2d')!.drawImage(still.canvas, 0, 0); cache.set(j.key, c.toDataURL('image/png')); }
  } catch { still = null; }
  j.done(cache.get(j.key) ?? ''); setTimeout(work, 0);
}
export function Thumb({ id, tool, seat, figure }: { id: string; tool?: Tool; seat?: Seat; figure: Figure }) {
  const key = id + (tool ?? '') + (seat ?? '') + figure, box = useRef<HTMLSpanElement>(null), [got, set] = useState({ key: '', src: '' }), src = cache.get(key) ?? (got.key === key ? got.src : '');
  // Only pictures near the screen are drawn, and one that is no longer wanted leaves the queue.
  useEffect(() => {
    if (cache.get(key)) return; const job = { key, ex: BY_ID[id], tool, seat, figure, done: (u: string) => set({ key, src: u }) };
    const ask = () => { waiting.push(job); if (!busy) { busy = true; setTimeout(work, 0); } };
    const eye = typeof IntersectionObserver === 'function' ? new IntersectionObserver((l) => { if (l.some((x) => x.isIntersecting)) { eye!.disconnect(); ask(); } }, { rootMargin: '400px' }) : null; if (eye) eye.observe(box.current!); else ask();
    return () => { eye?.disconnect(); const i = waiting.indexOf(job); if (i >= 0) waiting.splice(i, 1); };
  }, [key]);
  return <span class="thumb" ref={box}>{src && <img src={src} alt="" width="84" height="84" />}</span>;
}
