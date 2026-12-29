// A plan or a workout on paper: a preview, a PDF file and the system's print window.
import { useEffect, useMemo, useState } from 'preact/hooks';
import { figureFor } from '../coach/figure.ts';
import { shoot } from '../coach/shots.ts';
import type { Workout } from '../engine/generate.ts';
import { writePdf, widthOf, type Jpeg, type Page } from '../engine/pdf.ts';
import { fromIso, GOALS, isoDay, planDays, planWorkout, type Plan } from '../engine/plan.ts';
import { layout, movesOf, odd, PAPER, type Book, type Shot, type SheetOptions } from '../engine/sheet.ts';
import { native } from '../tv/link.ts';
import { profiles, request, setSettings, useStore } from '../store.ts';
import { Switch } from './build.tsx';
import { host, save } from './data.tsx';
import { fmt, plural } from './env.ts';
import { goalText, weightText } from './words.ts';

export type PrintJob = { w: Workout; date?: string } | { plan: Plan };
let hear: ((j: PrintJob) => void) | undefined;
/** Opens the print page from anywhere in the app. */
export const printThis = (j: PrintJob) => hear?.(j);
export const onPrint = (f: (j: PrintJob) => void) => { hear = f; return () => { hear = undefined; }; };

const day = (d: string) => fromIso(d).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
const SPANS = [[1, '1 week'], [4, '4 weeks'], [8, '8 weeks'], [12, '12 weeks']] as const;
/** Letter paper in the places that use it. */
const usual = () => (/-(US|CA|MX|PH|CL|CO|VE|GT|CR|PA|PR|DO|SV|NI|HN)\b/i.test(navigator.language) ? 'letter' : 'a4');

export function PrintPage({ job, back }: { job: PrintJob; back(): void }) {
  const st = useStore(), o = st.settings.sheet, put = (p: Partial<SheetOptions>) => setSettings({ sheet: { ...o, ...p } }), plan = 'plan' in job ? job.plan : null, [weeks, setWeeks] = useState(1), kind = o.paper === 'auto' ? usual() : o.paper, paper = PAPER[kind];
  const book = useMemo((): Book => {
    const who = profiles(), me = who.list.find((x) => x.id === who.active)!.name, name = me === 'My profile' ? undefined : me, made = new Date().toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' });
    if (!('plan' in job)) return { title: job.w.title, lead: `${job.w.format}, ${job.w.minutes} minutes.${job.date ? ` For ${day(job.date)}.` : ''} ${job.w.why}`, days: [{ w: job.w }], plan: false, name, made };
    const all = planDays(job.plan), today = isoDay(new Date()), from = all.some((d) => d.date >= today) ? today : job.plan.start, f = fromIso(from), end = isoDay(new Date(f.getFullYear(), f.getMonth(), f.getDate() + weeks * 7)), list = all.filter((d) => d.date >= from && d.date < end && !job.plan.skip?.includes(d.key)), r = request();
    return { title: GOALS[job.plan.goal].name, lead: `${plural(job.plan.days.length, 'day')} a week, ${job.plan.minutes} minutes a day, for ${plural(weeks, 'week')} from ${day(from)}.`, days: list.map((d) => ({ date: day(d.date), note: d.phase.name, w: planWorkout(job.plan, d, r) })), plan: true, name, made };
  }, [job, weeks]);
  const figure = figureFor(st.settings, book.days[0]?.w.id ?? ''), want = useMemo(() => (o.pics ? movesOf(book, o) : []), [book, o.pics, o.warm, o.tips]);
  const [made, setMade] = useState<{ shots: Map<string, Shot[]>; pics: Map<string, Jpeg>; urls: Map<string, string> }>({ shots: new Map(), pics: new Map(), urls: new Map() }), [n, setN] = useState(0), [ready, setReady] = useState(false), [note, setNote] = useState(''), [more, setMore] = useState(false);
  useEffect(() => {
    let off = false; const urls = new Map<string, string>(); setReady(false); setN(0); setNote('');
    void shoot(want, figure, (x) => { if (!off) setN(x); }, () => off).catch(() => { if (!off) setNote('The pictures could not be drawn on this device, so the guide has words only.'); return { shots: new Map<string, Shot[]>(), pics: new Map<string, Jpeg>() }; }).then((r) => { if (off) return; for (const [k, p] of r.pics) urls.set(k, URL.createObjectURL(new Blob([p.bytes as Uint8Array<ArrayBuffer>], { type: 'image/jpeg' }))); setMade({ ...r, urls }); setReady(true); });
    return () => { off = true; for (const u of urls.values()) URL.revokeObjectURL(u); };
  }, [want, figure]);
  const pages = useMemo(() => layout(book, o, paper, made.shots, { goal: goalText, weight: weightText, time: fmt }), [book, o, paper, made]);
  const file = `repboard-${book.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'workout'}.pdf`;
  const pdf = async () => { const pics = new Map(made.pics), p = await draw(pages, pics); setNote(await save(file, 'application/pdf', writePdf(p, pics, paper, `${book.title}, Repboard`) as Uint8Array<ArrayBuffer>)); };
  const print = () => { if (native?.printPage) native.printPage(book.title); else window.print(); }, can = !host && (native?.desktop || !native || !!native.printPage), show = more ? pages.length : Math.min(3, pages.length);
  return <main class="page printpage"><style>{`@page{size:${kind === 'letter' ? 'letter' : 'A4'};margin:0}`}</style><div class="noprint"><button class="link" onClick={back}>Back</button><h1>Print or save as PDF</h1><p class="lead">{book.title}. Every move is drawn with your own coach.</p>
    {plan && <><h2>How much of the plan?</h2><div class="chips" role="radiogroup" aria-label="How much of the plan">{SPANS.map(([w, t]) => <button key={w} role="radio" aria-checked={weeks === w} class={`chip ${weeks === w ? 'on' : ''}`} onClick={() => setWeeks(w)}>{t}</button>)}</div></>}
    <Switch id="pr-pics" on={o.pics} set={(pics) => put({ pics })} label="Pictures of each move" sub="Start, finish and range of motion" /><Switch id="pr-tips" on={o.tips} set={(tips) => put({ tips })} label="Form tips" /><Switch id="pr-warm" on={o.warm} set={(warm) => put({ warm })} label="Warm-up and cool-down moves too" /><Switch id="pr-box" on={o.boxes} set={(boxes) => put({ boxes })} label="Boxes to write in your sets" />
    <h3>Paper</h3><div class="chips" role="radiogroup" aria-label="Paper">{(['letter', 'a4'] as const).map((k) => <button key={k} role="radio" aria-checked={kind === k} class={`chip ${kind === k ? 'on' : ''}`} onClick={() => put({ paper: k })}>{k === 'letter' ? 'Letter' : 'A4'}</button>)}</div>
    <div class="row pad"><button class="btn solid" disabled={!ready || !book.days.length} onClick={() => void pdf()}>Save PDF</button>{can && <button class="btn" disabled={!ready || !book.days.length} onClick={print}>Print</button>}</div>
    <p class="note" role="status">{!book.days.length ? 'There are no workouts left in this part of the plan.' : ready ? note || plural(pages.length, 'page') : `Drawing move ${Math.min(n + 1, want.length)} of ${want.length}`}</p>{!ready && want.length > 0 && <progress max={want.length} value={n} aria-label="Pictures drawn" />}</div>
    {ready && <div class="sheets">{pages.map((p, i) => <Paper key={i} p={p} size={paper} urls={made.urls} hide={i >= show} n={i + 1} />)}</div>}
    {ready && show < pages.length && <button class="btn noprint" onClick={() => setMore(true)}>Show all {pages.length} pages</button>}</main>;
}
function Paper({ p, size, urls, hide, n }: { p: Page; size: { w: number; h: number }; urls: ReadonlyMap<string, string>; hide: boolean; n: number }) {
  return <svg class={hide ? 'later' : ''} viewBox={`0 0 ${size.w} ${size.h}`} role="img" aria-label={`Page ${n}`}><rect width={size.w} height={size.h} fill="#fff" />{p.shapes.map((s, i) => s.t === 'text' ? <text key={i} x={s.x} y={s.y} font-size={s.size} font-weight={s.bold ? 700 : 400} fill={s.color ?? '#17191c'} textLength={s.s.length > 1 ? widthOf(s.s, s.size, s.bold) : undefined} lengthAdjust="spacingAndGlyphs">{s.s}</text> : s.t === 'pic' ? <image key={i} href={urls.get(s.id)} x={s.x} y={s.y} width={s.w} height={s.h} /> : s.t === 'line' ? <line key={i} x1={s.x} y1={s.y} x2={s.x2} y2={s.y2} stroke={s.color} stroke-width={s.width ?? 0.75} /> : <rect key={i} x={s.x} y={s.y} width={s.w} height={s.h} rx={s.r} fill={s.fill ?? 'none'} stroke={s.line} stroke-width="0.75" />)}</svg>;
}
/** Names in scripts that the PDF font lacks become small pictures. */
async function draw(pages: Page[], pics: Map<string, Jpeg>): Promise<Page[]> {
  const l = odd(pages); if (!l.length) return pages; const at = new Map<unknown, { id: string; w: number; h: number }>(), k = 4;
  for (const [i, s] of l.entries()) {
    const c = document.createElement('canvas'), x = c.getContext('2d')!, font = `${s.bold ? 700 : 400} ${s.size * k}px Helvetica, Arial, sans-serif`; x.font = font; const w = Math.min(Math.ceil(x.measureText(s.s).width) + 2, widthOf(s.s, s.size, s.bold) * k), h = Math.ceil(s.size * 1.3 * k); c.width = w; c.height = h;
    x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.font = font; x.fillStyle = s.color ?? '#17191c'; x.fillText(s.s, 0, s.size * k, w);
    const b = await new Promise<Blob | null>((ok) => c.toBlob(ok, 'image/jpeg', 0.92)); if (b) { const id = `text|${i}`; pics.set(id, { bytes: new Uint8Array(await b.arrayBuffer()), w: c.width, h: c.height }); at.set(s, { id, w: c.width / k, h: c.height / k }); }
  }
  return pages.map((p) => ({ shapes: p.shapes.map((s) => { const a = at.get(s); return a && s.t === 'text' ? { t: 'pic' as const, x: s.x, y: s.y - s.size, w: a.w, h: a.h, id: a.id } : s; }) }));
}
