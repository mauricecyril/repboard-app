// Lays out a printed guide: what to do, when, and how each move looks and feels.
import { BY_ID, nameOf, type Seat } from '../data/exercises.ts';
import { plainText, widthOf, wrap, type Page, type Shape } from './pdf.ts';
import { TIP, tipsFor, rangeText, type TipKind } from './tips.ts';
import type { Segment, Workout } from './generate.ts';
import type { Tool } from './weights.ts';

export type Paper = 'letter' | 'a4';
/** What goes on the paper. `warm` is pictures for the warm-up and cool-down, `boxes` is room to write what was done. */
export interface SheetOptions { pics: boolean; tips: boolean; warm: boolean; boxes: boolean; paper: Paper | 'auto' }
export const SHEET: SheetOptions = { pics: true, tips: true, warm: false, boxes: true, paper: 'auto' };
export const PAPER = { letter: { w: 612, h: 792 }, a4: { w: 595, h: 842 } } as const;
/** The words around a set, which the screens already have. */
export interface Words { goal(s: Segment): string; weight(s: Segment): string; time(sec: number): string }
export interface Move { key: string; ex: string; tool?: Tool; seat?: Seat }
export interface Shot { id: string; label: string }
export interface Day { date?: string; note?: string; w: Workout }
export interface Book { title: string; lead: string; days: Day[]; /** A table of the days in front, for a plan. */ plan: boolean; name?: string; made: string }

const INK = '#17191c', SOFT = '#5b626b', RULE = '#d5d9de', RED = '#d3212c', M = 40;
export const keyOf = (s: { ex?: string; tool?: string; seat?: string }) => `${s.ex}|${s.tool ?? ''}|${s.seat ?? ''}`;
interface Row { s: Segment; sets: number; key: string }
/** The moves of one block, each once, with how often it comes back. */
function rows(w: Workout, i: number): Row[] {
  const m = new Map<string, Row>(); for (const s of w.segments) if (s.block === i && s.ex) { const k = keyOf(s), r = m.get(k); if (r) { if (s.kind === r.s.kind) r.sets++; } else m.set(k, { s, sets: 1, key: k }); } return [...m.values()];
}
/** Every move that needs pictures, in the order they come up. */
export function movesOf(b: Book, o: SheetOptions): Move[] {
  const m = new Map<string, Move>(); if (!o.pics && !o.tips) return [];
  for (const d of b.days) d.w.blocks.forEach((x, i) => { if (x.kind === 'main' || o.warm) for (const r of rows(d.w, i)) if (!m.has(r.key)) m.set(r.key, { key: r.key, ex: r.s.ex!, tool: r.s.tool, seat: r.s.seat }); });
  return [...m.values()];
}
const lines = (o: SheetOptions, m: Move) => (o.tips ? tipsFor(BY_ID[m.ex], m.tool, m.seat) : []);

export function layout(b: Book, o: SheetOptions, paper: { w: number; h: number }, shots: ReadonlyMap<string, Shot[]>, say: Words): Page[] {
  const pages: Page[] = [], W = paper.w - M * 2, end = paper.h - 46; let p: Shape[] = [], y = 0;
  const page = () => { p = []; pages.push({ shapes: p }); y = M; }, room = (h: number) => { if (y + h > end) page(); };
  const text = (s: string, x: number, size: number, bold = false, color = INK) => { p.push({ t: 'text', x, y, s, size, bold, color }); };
  const para = (s: string, x: number, width: number, size: number, color = INK, bold = false, gap = 1.35) => { for (const l of wrap(s, size, width, bold)) { room(size * gap); y += size; text(l, x, size, bold, color); y += size * (gap - 1); } };
  const cut = (s: string, size: number, width: number, bold = false) => { if (widthOf(s, size, bold) <= width) return s; let t = s; while (t.length > 1 && widthOf(`${t}…`, size, bold) > width) t = t.slice(0, -1); return `${t.trimEnd()}…`; };
  page();
  p.push({ t: 'box', x: 0, y: 0, w: paper.w, h: 6, fill: RED });
  y += 4; y += 9; text('Repboard', M, 9, true, RED); { const s = [b.name, b.made].filter(Boolean).join(', '); text(s, M + W - widthOf(s, 9), 9, false, SOFT); } y += 14;
  para(b.title, M, W, 24, INK, true, 1.2); y += 2; para(b.lead, M, W, 10.5, SOFT); y += 10;

  const many = b.days.length > 1 || b.plan;
  if (many) {
    const cols = [0, 104, W - 150, W - 46]; const head = () => { y += 9; ['Day', 'Workout', 'Phase', 'Minutes'].forEach((t, i) => text(t, M + cols[i], 8.5, true, SOFT)); y += 5; p.push({ t: 'line', x: M, y, x2: M + W, y2: y, color: INK, width: 1 }); };
    head(); for (const d of b.days) { if (y + 17 > end) { page(); head(); } y += 12; text(cut(d.date ?? '', 9.5, 98, true), M, 9.5, true); text(cut(d.w.title, 9.5, W - 260), M + 104, 9.5); text(cut(d.note ?? d.w.format, 9.5, 98), M + cols[2], 9.5, false, SOFT); text(String(d.w.minutes), M + cols[3], 9.5); y += 5; p.push({ t: 'line', x: M, y, x2: M + W, y2: y, color: RULE }); }
    y += 16;
  }
  /* The order of each workout. */
  for (const d of b.days) {
    const w = d.w;
    if (many) { room(74); y += 14; text(cut(`${d.date ? `${d.date}: ` : ''}${w.title}`, 14, W, true), M, 14, true); y += 5; para(`${w.format}, ${w.minutes} minutes. ${w.why}`, M, W, 9, SOFT); y += 3; }
    w.blocks.forEach((x, i) => {
      const l = rows(w, i); if (!l.length) return; const sec = w.segments.reduce((a, s) => a + (s.block === i ? s.sec : 0), 0), t = say.time(sec); room(34);
      y += 12; text(cut(x.name, 10.5, W * 0.45, true), M, 10.5, true); { const nx = M + Math.min(W * 0.45, widthOf(x.name, 10.5, true)) + 8; text(cut(x.detail, 9, M + W - nx - 44), nx, 9, false, SOFT); } text(t, M + W - widthOf(t, 9.5, true), 9.5, true); y += 4; p.push({ t: 'line', x: M, y, x2: M + W, y2: y, color: INK, width: 1 });
      const small = x.kind !== 'main';
      if (small) { y += 2; para(l.map((r) => `${nameOf(r.s.ex!, r.s.tool, r.s.seat)} (${say.goal(r.s).toLowerCase()})`).join(', '), M, W, 9, INK); y += 6; return; }
      for (const r of l) {
        const n = o.boxes ? Math.min(8, r.sets) : 0, bw = 25, right = n * (bw + 3), mid = W * 0.42, h = 20; if (y + h > end) page();
        const goal = [say.goal(r.s), r.s.weight !== undefined ? say.weight(r.s) : '', r.s.side?.toLowerCase() ?? ''].filter(Boolean).join(', ');
        y += 13; text(cut(nameOf(r.s.ex!, r.s.tool, r.s.seat), 9.5, mid - 8, true), M, 9.5, true); text(cut(goal, 9.5, W - mid - right - 6), M + mid, 9.5);
        for (let k = 0; k < n; k++) { const bx = M + W - right + 3 + k * (bw + 3); p.push({ t: 'box', x: bx, y: y - 11, w: bw, h: 15, line: '#a9b0b8', r: 2 }); }
        y += h - 13; p.push({ t: 'line', x: M, y, x2: M + W, y2: y, color: RULE });
      }
      y += 8;
    });
    y += many ? 8 : 0;
  }
  if (o.boxes) { room(24); y += 10; text('The boxes are for the reps or weight of each set.', M, 8.5, false, SOFT); y += 8; }

  /* How to do each move. */
  const moves = movesOf(b, o).sort((x, z) => (many ? nameOf(x.ex, x.tool, x.seat).localeCompare(nameOf(z.ex, z.tool, z.seat)) : 0));
  if (moves.length) {
    if (many || y > end - 260) { page(); y += 20; } else y += 34; text('How to do each move', M, 20, true); y += 14;
    for (const m of moves) {
      const e = BY_ID[m.ex], l = o.pics ? shots.get(m.key) ?? [] : [], tips = lines(o, m), side = 334, gap = 6, size = l.length ? Math.min(107, (side - gap * (l.length - 1)) / l.length) : 0, tx = l.length ? M + side + 14 : M, tw = M + W - tx;
      const head = wrap(nameOf(m.ex, m.tool, m.seat), 12, W, true), say2 = (Object.keys(TIP) as TipKind[]).flatMap((k) => { const s = tips.filter((t) => t.kind === k).map((t) => `${t.text}.`).join(' '); return s ? [{ k, s: wrap(s, 8.5, tw) }] : []; });
      const rt = o.pics || o.tips ? rangeText(e) : '', range = rt ? wrap(`Range of motion: ${rt.toLowerCase()}`, 8.5, l.length ? side : W) : [], picH = l.length ? size + 13 : 0, tipH = say2.reduce((a, s) => a + 11 + s.s.length * 11 + 3, 0), h = head.length * 15 + 6 + (l.length ? Math.max(picH + range.length * 11, tipH) : range.length * 11 + tipH) + 14;
      room(h); for (const t of head) { y += 12; text(t, M, 12, true); y += 3; } y += 6; const top = y;
      l.forEach((s, i) => { const x = M + i * (size + gap); p.push({ t: 'pic', x, y: top, w: size, h: size, id: s.id }, { t: 'text', x, y: top + size + 9, s: s.label, size: 8.5, color: SOFT }); });
      if (l.length) y = top + picH; for (const r of range) { y += 9; text(r, M, 8.5); y += 2; }
      const left = y; if (l.length) y = top; for (const s of say2) { y += 9; text(TIP[s.k], tx, 8.5, true); y += 2; for (const t of s.s) { y += 9; text(t, tx, 8.5); y += 2; } y += 3; }
      y = Math.max(y, left) + 7; p.push({ t: 'line', x: M, y, x2: M + W, y2: y, color: RULE }); y += 7;
    }
  }
  room(34); y += 8; para('Stop if something hurts, and ask a doctor or physiotherapist when you are unsure. Angles are measured on the coach’s animation. Work in the range that feels good to you.', M, W, 8.5, SOFT);
  pages.forEach((x, i) => { const s = `Page ${i + 1} of ${pages.length}`; x.shapes.push({ t: 'text', x: M, y: paper.h - 24, s: cut(b.title, 8, W - 90), size: 8, color: SOFT }, { t: 'text', x: M + W - widthOf(s, 8), y: paper.h - 24, s, size: 8, color: SOFT }); });
  return pages;
}
/** Texts that need a picture because the PDF font lacks their letters. */
export const odd = (pages: Page[]) => pages.flatMap((p) => p.shapes.filter((s): s is Extract<Shape, { t: 'text' }> => s.t === 'text' && !plainText(s.s)));
const bool = (v: unknown, d: boolean) => (typeof v === 'boolean' ? v : d);
export function readSheet(v: unknown): SheetOptions { const x = (v && typeof v === 'object' ? v : {}) as Record<string, unknown>; return { pics: bool(x.pics, true), tips: bool(x.tips, true), warm: bool(x.warm, false), boxes: bool(x.boxes, true), paper: x.paper === 'letter' || x.paper === 'a4' ? x.paper : 'auto' }; }
