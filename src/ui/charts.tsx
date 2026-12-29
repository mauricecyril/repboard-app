// The charts on the summary page. Each one can be read by hover, touch or keyboard, and has its numbers in a table.
import { useEffect, useRef, useState } from 'preact/hooks';
import type { ComponentChildren } from 'preact';

export function useWidth() {
  const ref = useRef<HTMLDivElement>(null), [w, setW] = useState(340);
  useEffect(() => { const el = ref.current; if (!el) return; const o = new ResizeObserver(() => setW(Math.max(240, Math.round(el.clientWidth)))); o.observe(el); setW(Math.max(240, el.clientWidth)); return () => o.disconnect(); }, []);
  return [ref, w] as const;
}
const num = (n: number) => (n >= 10000 ? `${Math.round(n / 100) / 10}K` : Math.round(n).toLocaleString());
/** Round steps, three or four of them. */
export function ticks(max: number) { const raw = Math.max(max, 1) / 3, p = 10 ** Math.floor(Math.log10(raw)), s = [1, 2, 2.5, 5, 10].map((k) => k * p).find((k) => k >= raw && (k >= 1 || max < 3))! ; return [0, 1, 2, 3].map((i) => i * s); }
export interface Column { label: string; name: string; parts: { key: string; name: string; v: number }[] }

/** Columns, stacked when there is more than one part. */
export function Columns({ data, unit, label, tone }: { data: Column[]; unit: string; label: string; tone?: string }) {
  const [ref, W] = useWidth(), [hit, setHit] = useState<number | null>(null), H = 210, L = 44, B = 26, T = 12, tot = data.map((d) => d.parts.reduce((a, p) => a + p.v, 0)), ys = ticks(Math.max(...tot)), top = ys[ys.length - 1], Y = (v: number) => T + (1 - v / top) * (H - T - B), slot = (W - L - 4) / data.length, bw = Math.min(24, slot * 0.68), every = Math.ceil(data.length / Math.max(1, Math.floor((W - L) / 52))), d = hit === null ? null : data[hit];
  return <div class="chart" ref={ref}><svg width={W} height={H} role="group" aria-label={label} onPointerLeave={() => setHit(null)}>
    {ys.map((v) => <g key={v}><line x1={L} x2={W} y1={Y(v)} y2={Y(v)} class={v ? 'cg' : 'cb'} /><text x={L - 8} y={Y(v) + 4} text-anchor="end">{num(v)}</text></g>)}
    {data.map((c, i) => { const x = L + slot * i + (slot - bw) / 2, live = c.parts.filter((p) => p.v > 0); let y = Y(0); return <g key={i} tabIndex={0} role="img" aria-label={`${c.name}: ${num(tot[i])} ${unit}${live.length > 1 ? `. ${live.map((p) => `${p.name} ${num(p.v)}`).join(', ')}` : ''}`} class={hit === null || hit === i ? 'col' : 'col dim'} onPointerEnter={() => setHit(i)} onPointerDown={() => setHit(i)} onFocus={() => setHit(i)} onBlur={() => setHit(null)}>
      <rect x={L + slot * i} y={T} width={slot} height={H - T - B} fill="transparent" />
      {live.map((p, k) => { const h = Math.max(1.5, (p.v / top) * (H - T - B)), last = k === live.length - 1, g = last ? 0 : 2; y -= h; const r = last ? Math.min(4, h, bw / 2) : 0; return <path key={p.key} class={tone ? '' : `f-${p.key}`} style={tone ? { fill: tone } : undefined} d={`M${x} ${y + h}V${y + r + g}Q${x} ${y + g} ${x + r} ${y + g}H${x + bw - r}Q${x + bw} ${y + g} ${x + bw} ${y + r + g}V${y + h}Z`} />; })}
      {i % every === 0 && <text x={x + bw / 2} y={H - 8} text-anchor="middle">{c.label}</text>}</g>; })}</svg>
    {d && hit !== null && <Tip x={L + slot * (hit + 0.5)} W={W}><b>{d.name}</b><span>{num(tot[hit])} {unit}</span>{d.parts.length > 1 && d.parts.filter((p) => p.v).map((p) => <span key={p.key}><i class={`key f-${p.key}`} />{p.name} {num(p.v)}</span>)}</Tip>}</div>;
}
const Tip = ({ x, W, children }: { x: number; W: number; children: ComponentChildren }) => <div class="ctip" role="status" style={x > W / 2 ? { right: `${Math.max(0, W - x + 14)}px` } : { left: `${x + 14}px` }}>{children}</div>;

/** One line over time, with its last value written beside it. */
export function Trend({ pts, label, text, color, height = 120 }: { pts: { t: number; v: number }[]; label: string; text(v: number): string; color: string; height?: number }) {
  const [ref, W] = useWidth(), [hit, setHit] = useState<number | null>(null), lo0 = Math.min(...pts.map((p) => p.v)), hi0 = Math.max(...pts.map((p) => p.v)), pad = Math.max((hi0 - lo0) * 0.15, Math.abs(hi0) * 0.004, 0.2), lo = lo0 - pad, hi = hi0 + pad, H = height, a = pts[0].t, b = pts[pts.length - 1].t, R = 14, X = (t: number) => 8 + ((t - a) / Math.max(1, b - a)) * (W - 8 - R), Y = (v: number) => 14 + (1 - (v - lo) / (hi - lo)) * (H - 40), k = hit ?? pts.length - 1, day = (t: number) => new Date(t).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  const near = (e: PointerEvent) => { const x = e.clientX - (e.currentTarget as SVGElement).getBoundingClientRect().left; let n = 0; pts.forEach((p, i) => { if (Math.abs(X(p.t) - x) < Math.abs(X(pts[n].t) - x)) n = i; }); setHit(n); };
  const line = pts.map((p) => `${X(p.t).toFixed(1)} ${Y(p.v).toFixed(1)}`).join('L');
  return <div class="chart" ref={ref}><svg width={W} height={H} tabIndex={0} role="img" aria-label={`${label}, from ${text(pts[0].v)} on ${day(a)} to ${text(pts[pts.length - 1].v)} on ${day(b)}`} onPointerMove={near} onPointerDown={near} onPointerLeave={() => setHit(null)} onBlur={() => setHit(null)} onKeyDown={(e) => { const d = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0; if (d) { e.preventDefault(); setHit(Math.max(0, Math.min(pts.length - 1, k + d))); } }}>
    <line x1="0" x2={W} y1={H - 20} y2={H - 20} class="cb" /><path d={`M${X(a)} ${H - 20}L${line}L${X(b)} ${H - 20}Z`} fill={color} opacity=".1" /><path d={`M${line}`} fill="none" stroke={color} stroke-width="2" stroke-linejoin="round" stroke-linecap="round" />
    {hit !== null && <line x1={X(pts[k].t)} x2={X(pts[k].t)} y1="8" y2={H - 20} class="cg" />}<circle cx={X(pts[k].t)} cy={Y(pts[k].v)} r="5" fill={color} class="dot" /><text x="0" y={H - 4}>{day(a)}</text><text x={W} y={H - 4} text-anchor="end">{day(b)}</text></svg>
    {hit !== null && <Tip x={X(pts[k].t)} W={W}><b>{text(pts[k].v)}</b><span>{day(pts[k].t)}</span></Tip>}</div>;
}
/** Dots for two things measured over the same stretches of time, with the straight line that fits them best. */
export function Dots({ pts, x, y, color }: { pts: { x: number; y: number }[]; x: string; y: string; color: string }) {
  const [ref, W] = useWidth(), H = 190, xs = pts.map((p) => p.x), ys = pts.map((p) => p.y), [x0, x1] = [Math.min(...xs), Math.max(...xs)], hi = Math.max(...ys, 0), lo = Math.min(...ys, 0), pad = Math.max((hi - lo) * 0.18, 0.01), y1 = hi + pad, y0 = lo - pad, X = (v: number) => 14 + ((v - x0) / Math.max(1e-9, x1 - x0)) * (W - 28), Y = (v: number) => 12 + (1 - (v - y0) / (y1 - y0)) * (H - 40), n = pts.length, ax = xs.reduce((a, b) => a + b, 0) / n, ay = ys.reduce((a, b) => a + b, 0) / n, s = pts.reduce((a, p) => a + (p.x - ax) * (p.y - ay), 0) / Math.max(1e-9, pts.reduce((a, p) => a + (p.x - ax) ** 2, 0)), cut = (v: number) => Math.max(y0, Math.min(y1, v));
  return <div class="chart" ref={ref}><svg width={W} height={H} role="img" aria-label={`${y} against ${x}, ${n} points`}><line x1="0" x2={W} y1={Y(0)} y2={Y(0)} class="cb" /><text x="0" y={Y(0) - 6}>No change</text>{hi > 0 && <text x={W} y="11" text-anchor="end">Went up</text>}{lo < 0 && <text x={W} y={H - 24} text-anchor="end">Went down</text>}
    <line x1={X(x0)} x2={X(x1)} y1={Y(cut(ay + s * (x0 - ax)))} y2={Y(cut(ay + s * (x1 - ax)))} class="fit" />{pts.map((p, i) => <circle key={i} cx={X(p.x)} cy={Y(p.y)} r="5" fill={color} class="dot" />)}<text x={W / 2} y={H - 4} text-anchor="middle">Less to more {x} a week</text></svg></div>;
}
