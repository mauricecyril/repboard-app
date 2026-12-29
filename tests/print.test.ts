import { describe, expect, it } from 'vitest';
import { poses } from '../src/coach/shots.ts';
import { EXERCISES, BY_ID } from '../src/data/exercises.ts';
import { generate, type Workout } from '../src/engine/generate.ts';
import { plainText, widthOf, wrap, writePdf } from '../src/engine/pdf.ts';
import { layout, movesOf, odd, PAPER, readSheet, SHEET, type Book, type Shot } from '../src/engine/sheet.ts';
import { DEFAULT_GEAR } from '../src/engine/weights.ts';
import { AUTO } from '../src/engine/generate.ts';

const make = (focus: 'strength' | 'hiit', seed: number): Workout => generate({ focus, minutes: 30, area: 'full', format: 'auto', seed, level: 2, lowImpact: false, seats: [], bar: false, dips: false, rings: false, straps: false, bike: false, rope: false, wheel: false, ball: false, dome: false, rack: false, land: false, belt: false, hack: false, hyper: false, ghd: false, band: false, anchor: false, loop: false, step: false, sets: DEFAULT_GEAR.sets, tune: { ...AUTO }, mix: false } as Parameters<typeof generate>[0]);
const say = { goal: (s: { reps?: number }) => `As many as you can, at least ${s.reps ?? 0}`, weight: (s: { weight?: number }) => `${s.weight} lb of plates`, time: (s: number) => `${s}` }, book = (n: number): Book => ({ title: 'A plan', lead: 'For a test.', days: Array.from({ length: n }, (_, i) => ({ date: `Day ${i + 1}`, note: 'Build', w: make(i % 2 ? 'hiit' : 'strength', i + 1) })), plan: n > 1, made: 'today' });
const fake = (b: Book, o = SHEET) => new Map<string, Shot[]>(movesOf(b, o).map((m) => [m.key, ['0', '1', 'r'].map((x) => ({ id: `${m.key}|${x}`, label: x }))]));

describe('printing', () => {
  it('keeps every shape on the page, on both papers', () => {
    for (const k of ['letter', 'a4'] as const) for (const o of [SHEET, { ...SHEET, warm: true }, { ...SHEET, pics: false, boxes: false }]) {
      const b = book(4), p = PAPER[k], pages = layout(b, o, p, o.pics ? fake(b, o) : new Map(), say); expect(pages.length).toBeGreaterThan(2);
      for (const x of pages.flatMap((q) => q.shapes)) { const r = x.t === 'text' ? x.x + widthOf(x.s, x.size, x.bold) : x.t === 'line' ? x.x2 : x.x + x.w, low = x.t === 'text' ? x.y : x.t === 'line' ? x.y2 : x.y + x.h; expect(r, JSON.stringify(x)).toBeLessThanOrEqual(p.w + 0.01); expect(low, JSON.stringify(x)).toBeLessThanOrEqual(p.h - 20); }
      if (o.pics) expect(new Set(pages.flatMap((q) => q.shapes.flatMap((s) => (s.t === 'pic' ? [s.id] : [])))).size).toBe(movesOf(b, o).length * 3);
    }
  });
  it('writes a file whose index points at its objects', () => {
    const b = book(1), pages = layout(b, SHEET, PAPER.letter, fake(b), say), id = movesOf(b, SHEET)[0].key + '|0', bytes = writePdf(pages, new Map([[id, { bytes: new Uint8Array([255, 216, 255, 217]), w: 1, h: 1 }]]), PAPER.letter, 'Prüfung (1) 日本'), s = new TextDecoder('latin1').decode(bytes);
    const at = Number(/startxref\n(\d+)/.exec(s)![1]); expect(s.slice(at, at + 4)).toBe('xref'); const l = s.slice(at).split('\n').filter((x) => / n $/.test(x)); l.forEach((x, i) => expect(s.slice(Number(x.slice(0, 10))).startsWith(`${i + 1} 0 obj`)).toBe(true));
    for (const m of s.matchAll(/<< \/Length (\d+) >>\nstream\n/g)) expect(s.slice(m.index! + m[0].length + Number(m[1])).startsWith('\nendstream')).toBe(true);
  });
  it('knows which letters the font has, and wraps long words', () => {
    expect(plainText('Knee 5° to 120°, “ok” – ½ é')).toBe(true); expect(plainText('腕立て伏せ')).toBe(false); expect(wrap('a'.repeat(300), 10, 100).every((l) => widthOf(l, 10) <= 100)).toBe(true);
    const b = book(1); b.title = '腕立て伏せ'; expect(odd(layout(b, SHEET, PAPER.a4, new Map(), say)).length).toBeGreaterThan(0);
  });
  it('finds two or three positions in every move that travels', () => { for (const e of EXERCISES) { const t = poses(e.frames); expect(t[0]).toBe(0); expect(t.length).toBeLessThanOrEqual(3); expect(new Set(t).size).toBe(t.length); } expect(poses(BY_ID['goblet-squat'].frames)).toHaveLength(2); });
  it('reads damaged settings', () => { expect(readSheet({ pics: 'no', paper: 'big', tips: false })).toEqual({ ...SHEET, tips: false }); expect(readSheet(null)).toEqual(SHEET); });
});
