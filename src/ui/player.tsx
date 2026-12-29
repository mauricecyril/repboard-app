import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { BY_ID, familyOf, inTerms, nameOf, type Exercise, type Way } from '../data/exercises.ts';
import { ZONES, type Segment, type Workout } from '../engine/generate.ts';
import { Player, repView, setOf } from '../engine/player.ts';
import { Sound } from '../engine/audio.ts';
import { code, height, PACE, SAY } from '../engine/tempo.ts';
import { forTv, type ShowOptions } from '../tv/protocol.ts';
import { pieces } from '../engine/clips.ts';
import { moments, NO_HYPE, nth } from '../engine/hype.ts';
import { onTv, sendTv, useLink, onRoku } from '../tv/link.ts';
import { live } from '../pulse.ts';
import { Pulse, usePulse } from './heart.tsx';
import { Coach, calm } from './coach.tsx';
import { fmt, isTv, keepAwake, plural } from './env.ts';
import { setCuts } from '../engine/zones.ts';
import { Icon } from './icons.tsx';
import { MUSIC } from '../engine/music.ts';
import { MusicSheet, useMusic } from './music.tsx';
import { boardTips, TIP } from '../engine/tips.ts';
import { goalText, toneIn, weightText } from './words.ts';

export { goalText, toneIn, weightText } from './words.ts';
/** Whether the button leads anywhere. A version can always go back to its plain move. */
const hasWay = (e: Exercise, way: Way) => (e.way && e.way !== 'other' && e.way !== way) || familyOf(e).some((v) => v.way === way && v.id !== e.id && !!v.hold === !!e.hold);
const spoken = (s: Segment) => { return `${nameOf(s.ex!, s.tool, s.seat)}${s.weight ? `, ${s.weight} ${s.unit === 'kg' ? 'kilos' : 'pounds'}` : ''}${s.goal === 'required' ? `, ${s.reps} reps` : ''}`; };
const far1 = (o: ShowOptions): ShowOptions => ({ ...o, music: o.music && forTv(o.music) });
export interface Result { minutes: number; working: number; intervals: number; did: number[]; /** Ended before the last interval. */ early?: boolean }
interface Props { workout: Workout; opt: ShowOptions; role: 'solo' | 'tv'; /** Goes up when another of the phone's sounds has arrived. */ sounds?: number; at?: { i: number; left: number; playing: boolean; done: boolean }; onDone(r: Result): void; onExit(): void; controls?: (p: Player | null) => void; onStatus?: (p: Player) => void; openTv?: () => void; /** Asks for a different move from this segment on. The new workout arrives as `workout`. */ swap?: (i: number) => void; /** Asks for an easier or harder version of the move. */ shift?: (i: number, way: 'easier' | 'harder') => void }

export function PlayerView(p: Props) {
  const { workout: w } = p, pl = useRef<Player>(null as unknown as Player), snd = useRef<Sound>(null as unknown as Sound), [, bump] = useState(0), [phase, setPhase] = useState(''), [flash, setFlash] = useState(0), [ask, setAsk] = useState(false);
  if (!pl.current) { pl.current = new Player(w); if (p.at) { pl.current.i = p.at.i; pl.current.left = Math.min(p.at.left, pl.current.seg.sec); } }
  pl.current.countFrom = p.opt.count;
  if (!snd.current) snd.current = new Sound(p.opt);
  snd.current.opt = p.opt; if (p.role === 'tv' && p.opt.zones) setCuts(p.opt.zones);
  const beats = usePulse(), link = useLink(), remote = p.role === 'solo' && link.state === 'on', far = useRef(remote); far.current = remote;
  const time = useRef<HTMLSpanElement>(null), bar = useRef<HTMLDivElement>(null), repBar = useRef<HTMLDivElement>(null), repN = useRef<HTMLSpanElement>(null), ring = useRef<SVGCircleElement>(null), ringN = useRef<HTMLElement>(null), partEl = useRef<HTMLElement>(null), lastPart = useRef(''), total = useRef<HTMLSpanElement>(null), track = useRef<HTMLDivElement>(null), pin = useRef<HTMLDivElement>(null);
  const endsNow = useRef(''), tipEl = useRef<HTMLParagraphElement>(null), tips = useRef<{ key: string; every: number; list: ReturnType<typeof boardTips> }>({ key: '', every: 8, list: [] });
  const redraw = () => bump((n) => n + 1);

  // Music plays on the screen that keeps the time. Songs and Roku stay with the phone.
  const tunes = p.opt.music ?? MUSIC, music = useMusic(tunes, w, pl.current.seg, pl.current.playing && !pl.current.done, !remote || tunes.from === 'mine' || onRoku()), [disc, setDisc] = useState(false), duck = useRef(music.duck); duck.current = music.duck; snd.current.loud = (sec) => duck.current(sec);
  const sent = useRef(tunes); useEffect(() => { if (remote && sent.current !== tunes) sendTv({ t: 'music', m: forTv(tunes) }); sent.current = tunes; }, [tunes, remote]);

  // Sound and screen changes, driven by the clock.
  useEffect(() => {
    const P = pl.current, S = snd.current; S.unlock(); void keepAwake(true); p.controls?.(P);
    let was = P.seg, said = 0, talk = moments(P.seg, P.i, p.opt.hype ?? NO_HYPE, p.opt.count);
    const off = P.on((e, n) => {
      const loud = !far.current, s = P.seg;
      if (e === 'count' && loud) S.count(n); if (e === 'state' && !P.playing) S.fresh();
      if (e === 'half') { if (loud) { S.half(); S.say('Switch sides'); } setFlash((n) => n + 1); }
      if (e === 'repsdone' && loud) S.repsDone();
      if (e === 'segment') {
        said = 0; talk = moments(s, P.i, p.opt.hype ?? NO_HYPE, p.opt.count);
        if (loud) {
          S.fresh();
          if (was.kind === 'work' || was.kind === 'warm') S.buzzer(); else S.go();
          const nx = P.next; if (s.kind === 'rest' && nx?.ex) S.say(s.sec >= 15 ? `Rest. Next, ${spoken(nx)}` : `Next, ${nameOf(nx.ex, nx.tool, nx.seat)}`); else if (s.ex && was.kind !== 'rest') S.say(spoken(s));
        }
        was = s; setFlash((n) => n + 1);
      }
      if (e === 'finish') { if (loud) { S.finish(); if (S.opt.hype?.cheer && S.opt.clips?.some((c) => c.when === 'end') && S.opt.hype.from !== 'voice') S.cheer('end', P.i, 99); else S.say('Workout complete. Great work.'); } redraw(); p.onStatus?.(P); p.onDone({ minutes: Math.round(P.spent / 60), working: Math.round(P.worked / 60), intervals: P.finished, did: [...P.did] }); return; }
      redraw(); p.onStatus?.(P);
    });
    if (!far.current && !(p.at && !p.at.playing)) { P.play(); const f = P.next; if (f?.ex && P.i === 0) S.say(`Get ready. First up, ${nameOf(f.ex, f.tool, f.seat)}`); }
    // Form tips and encouragement, between the calls and the countdown.
    const coach = setInterval(() => {
      const m = talk[said], s = P.seg; if (!m || far.current || !P.playing || P.elapsed < m.at) return; said++; if (P.elapsed > m.at + 2) return;
      if (m.what === 'form' && s.ex) S.say(inTerms(BY_ID[s.ex].cues[nth(P.i + (s.round ?? 0), 3)], s.tool, s.seat), true); else S.cheer(s.kind === 'rest' ? 'rest' : 'work', P.i, s.sec - P.elapsed - p.opt.count - 0.5);
    }, 250);
    const beat = setInterval(() => p.onStatus?.(P), 1000);
    return () => { off(); clearInterval(beat); clearInterval(coach); P.stop(); S.hush(); setTimeout(() => S.close(), 3000); void keepAwake(false); p.controls?.(null); };
  }, []);

  // While a TV is connected it owns the clock and this screen becomes the remote.
  useEffect(() => {
    if (p.role !== 'solo' || link.state !== 'on') return;
    const P = pl.current, s = P.status(); P.pause();
    const load = () => sendTv({ t: 'load', workout: P.w, opt: far1(p.opt), at: { ...s, playing: true } });
    // After a dropped connection the TV may already be ahead, so ask before sending anything.
    let heard = false, wait: ReturnType<typeof setTimeout> | undefined;
    const off = onTv((m) => { if (m.t === 'status' && m.id === w.id) { heard = true; P.sync(m.s); } });
    if (s.i === 0 && s.left > P.w.segments[0].sec - 3) load(); else { sendTv({ t: 'hello' }); wait = setTimeout(() => { if (!heard) load(); }, 900); }
    return () => { off(); clearTimeout(wait); const run = P.playing; P.stop(); P.sync({ ...P.status(), playing: false }); if (run && !P.done) P.play(); };
  }, [link.state]);

  // A different move keeps the clock and the screen, and a connected TV gets the new version.
  useEffect(() => { const P = pl.current; if (P.w === w) return; P.swap(w); if (far.current) sendTv({ t: 'load', workout: w, opt: far1(p.opt), at: P.status() }); }, [w]);

  // The TV asks for any of the user's own sounds it does not have yet.
  useEffect(() => {
    if (p.role !== 'solo' || link.state !== 'on') return; let live = true;
    const off = onTv((m) => { if (m.t !== 'need') return; void (async () => { for (const id of m.ids) for (const x of pieces(id)) { if (!live) return; sendTv({ t: 'clip', ...x }); await new Promise((ok) => setTimeout(ok, 30)); } })(); });
    return () => { live = false; off(); };
  }, [link.state]);
  useEffect(() => { void snd.current.prepare(); }, [p.sounds]);
  // The TV cannot hear the sensors, so the phone passes the numbers on.
  useEffect(() => { if (p.role !== 'solo' || link.state !== 'on') return; const t = setInterval(() => { const l = live(); if (l.length) sendTv({ t: 'pulse', p: l }); }, 1000); return () => clearInterval(t); }, [link.state]);

  // The clock takes the room that the name, load and set lines leave it.
  const clock = useRef<HTMLDivElement>(null), fit = () => {
    const c = clock.current, top = c?.parentElement?.querySelector('.call'), low = c?.parentElement?.querySelector('.tbar'); if (!c || !top || !low) return; c.style.fontSize = '';
    if (innerWidth <= innerHeight) return; const room = low.getBoundingClientRect().top - top.getBoundingClientRect().bottom - innerHeight * 0.035, size = parseFloat(getComputedStyle(c).fontSize); if (room > 0 && size * 0.74 > room) c.style.fontSize = `${room / 0.74}px`;
  };
  useLayoutEffect(fit); useEffect(() => { addEventListener('resize', fit); void document.fonts?.ready.then(fit); return () => removeEventListener('resize', fit); }, []);

  // Smooth bars are written straight to the DOM each frame.
  const heights = useRef<[number, number, 'u' | 'd']>([-1, 0, 'u']), wayUp = (i: number, h: number) => { const [at, was, dir] = heights.current, d = at !== i || h === was ? dir : h > was ? 'u' : 'd'; heights.current = [i, h, d]; return d; };
  useEffect(() => {
    let raf = 0; const all = w.segments.reduce((a, s) => a + s.sec, 0);
    const loop = () => {
      raf = requestAnimationFrame(loop); const P = pl.current, s = P.seg, el = Math.min(s.sec, P.elapsed), left = s.sec - el, r = repView(s, el);
      if (time.current) { const t = left >= 60 ? fmt(left) : String(Math.ceil(left - 1e-6)); if (time.current.textContent !== t) { time.current.textContent = t; time.current.parentElement!.classList.toggle('last', left <= 3.0001 && s.sec > 4); } }
      if (bar.current) bar.current.style.transform = `scaleX(${left / s.sec})`;
      const pace = p.opt.pace ?? PACE, up = s.reps && (pace.fill === 'lift' || (pace.tick && !s.tempo)) ? height(BY_ID[s.ex!], r.anim) : null, fill = !r.total ? 0 : r.done ? 1 : pace.fill === 'lift' && up !== null ? up : r.frac;
      if (repBar.current) repBar.current.style.transform = `scaleX(${fill})`;
      if (ring.current) ring.current.style.strokeDashoffset = String(100 - fill * 100);
      if (ringN.current) { const t = r.done ? '✓' : String(Math.min(r.total, r.n + 1)); if (ringN.current.textContent !== t) ringN.current.textContent = t; }
      if (s.tempo) {
        const q = r.part, t = !q ? '' : q.sec >= 1.5 ? `${SAY[q.phase]} ${Math.ceil(q.left - 1e-6)}` : SAY[q.phase]; if (partEl.current && partEl.current.textContent !== t) partEl.current.textContent = t;
        const mark = q ? `${P.i}.${r.n}.${q.i}` : ''; if (mark && mark !== lastPart.current) { if (pace.tick && P.playing && !far.current && lastPart.current) snd.current.tick(q!.phase === 'up' || q!.phase === 'top'); lastPart.current = mark; }
      } else if (pace.tick && s.reps && !r.done && P.playing && !far.current) { const mark = `${P.i}.${up === null ? r.n : `${r.n}.${wayUp(P.i, up)}`}`; if (mark !== lastPart.current) { if (lastPart.current) snd.current.tick(mark.endsWith('u') || up === null); lastPart.current = mark; } }
      if (repN.current) { const t = r.done ? 'Done' : String(Math.min(r.total, r.n + 1)); if (repN.current.textContent !== t) { repN.current.textContent = t; repN.current.closest('.reps')?.classList.toggle('complete', r.done); } }
      if (tipEl.current) { const l = tips.current, k = l.list.length ? Math.floor(el / (l.every || 8)) % l.list.length : 0, x = l.list[k]; if (x && tipEl.current.dataset.k !== `${l.key}.${k}`) { tipEl.current.dataset.k = `${l.key}.${k}`; tipEl.current.innerHTML = '<b></b><span></span>'; tipEl.current.className = `tipline t-${x.kind}`; tipEl.current.children[0].textContent = TIP[x.kind]; tipEl.current.children[1].textContent = x.text; } }
      if (total.current) { const t = fmt(P.totalLeft); if (total.current.textContent !== t) total.current.textContent = t; }
      const at = `translateX(${(1 - P.totalLeft / all) * 100}%)`; if (track.current) track.current.style.transform = at; if (pin.current) pin.current.style.transform = at;
    };
    raf = requestAnimationFrame(loop); return () => cancelAnimationFrame(raf);
  }, []);

  const alt = () => { const P = pl.current, i = P.seg.ex ? P.i : P.w.segments.findIndex((x, k) => k > P.i && !!x.ex); if (i >= 0 && !P.done) { snd.current.unlock(); p.swap?.(i); } };
  const step = (way: 'easier' | 'harder') => { const P = pl.current, i = P.seg.ex ? P.i : P.w.segments.findIndex((x, k) => k > P.i && !!x.ex); if (i >= 0 && !P.done) p.shift?.(i, way); };
  const act = (c: 'toggle' | 'next' | 'prev' | 'add' | 'part') => { snd.current.unlock(); if (far.current) { sendTv({ t: 'cmd', c }); return; } const P = pl.current; if (c === 'toggle') P.toggle(); else if (c === 'add') P.add(10); else if (c === 'part') P.skipPart(); else P.skip(c === 'next' ? 1 : -1); };
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (ask) return;
      const k = e.key, onBtn = (e.target as HTMLElement)?.tagName === 'BUTTON';
      if (k === ' ' || k === 'MediaPlayPause' || k === 'MediaPlay' || k === 'MediaPause' || (k === 'Enter' && (isTv || !onBtn))) act('toggle');
      else if (k === 'ArrowRight' || k === 'MediaTrackNext' || k === 'MediaFastForward') act('next'); else if (k === 'ArrowLeft' || k === 'MediaTrackPrevious' || k === 'MediaRewind') act('prev');
      else if (k === 'ArrowDown' && endsNow.current) act('part'); else if (k === 'ArrowUp' && p.swap) alt();
      else if (k === 'Escape' || k === 'GoBack') setAsk(true); else return;
      e.preventDefault(); e.stopPropagation();
    };
    addEventListener('keydown', key, true); return () => removeEventListener('keydown', key, true);
  }, [ask, p.swap]);
  useEffect(() => { (globalThis as Record<string, unknown>).__repBack = () => { setAsk((a) => !a); return true; }; return () => { delete (globalThis as Record<string, unknown>).__repBack; }; }, []);

  const P = pl.current, s = P.seg, show = s.ex ? s : w.segments.slice(P.i + 1).find((x) => x.ex), e = BY_ID[(show ?? s).ex ?? 'march'], resting = !s.ex, t = toneIn(w, s), blk = w.blocks[s.block], nx = w.segments.slice(P.i + 1).find((x) => x.ex);
  const side = repView(s, P.elapsed).side, swap = resting && show && show.block !== s.block, coming = swap && show ? [...new Map(w.segments.filter((x) => x.block === show.block && x.ex).map((x) => [x.ex, x])).values()] : null;
  const name = nameOf(e.id, show?.tool, show?.seat), sets = show?.kind === 'work' ? setOf(w, show) : null, part = show?.block ?? s.block, free = () => performance.now() / 1000, block = show ? w.blocks[show.block] : blk;
  const pace = p.opt.pace ?? PACE, round = pace.style === 'circle' || pace.style === 'both';
  const tipKey = `${P.i}.${e.id}`; if (tips.current.key !== tipKey) tips.current = { key: tipKey, every: p.opt.tips ?? 8, list: resting ? [] : boardTips(e, show?.tool, show?.seat).filter((x, i) => s.reps || x.kind !== 'do' || i < 0) };
  const tipOn = !!(p.opt.tips ?? 8) && !resting && !P.done;
  const past = show?.kind === 'work' ? p.opt.past?.[e.id] : undefined;
  const ends = endsNow.current = blk.kind === 'warm' && !P.done ? 'warm-up' : blk.kind === 'cool' && s.kind !== 'work' && w.focus !== 'mobility' && w.focus !== 'recovery' && !P.done ? 'cool-down' : '';
  return <section class={`player look-${p.opt.look} ${t} ${resting ? 'resting' : 'working'} ${P.playing ? '' : 'paused'} ${s.goal ?? ''} ${name.length > 15 ? 'long' : ''} ${name.length > 19 ? 'xlong' : ''} ${tipOn ? 'tipped' : ''} ${beats.length ? 'hr' : ''} ${beats.length > 4 ? 'many' : ''}`} aria-label={`${w.title}, workout player`}>
    {!calm() && <i class="wipe" key={`w${flash}`} />}
    <header>
      <button class="ib" onClick={() => setAsk(true)} aria-label="End workout"><Icon n="close" /></button>
      <div class="where"><b>{block.name}</b><span>{show?.stations && show.stations > 1 ? `Move ${show.station} of ${show.stations}` : ''}</span></div>
      <div class="togo"><span ref={total}>{fmt(P.totalLeft)}</span><small>left</small></div>
      {tunes.from !== 'off' && p.role === 'solo' && !isTv && <button class="ib" onClick={() => setDisc(true)} aria-label="Music"><Icon n="music" /></button>}
      {p.openTv && <button class={`ib ${remote ? 'on' : ''}`} onClick={p.openTv} aria-label="Show on TV"><Icon n="tv" /></button>}
    </header>
    <Coach key="coach" ex={e} figure={p.opt.figure} turn={p.opt.turn} tool={show?.tool} seat={show?.seat} mirrored={side === 1} onPhase={setPhase}
      time={() => (resting || !P.playing && P.elapsed < 0.05 ? free() : repView(s, P.elapsed).anim)} />
    {beats.length > 0 && <Pulse key="pulse" list={beats} />}
    <div key="call" class="call">
      <p class="state" aria-live="assertive">{P.done ? 'Workout complete' : !P.playing ? 'Paused' : s.kind === 'ready' ? 'Get ready' : s.kind === 'rest' ? s.note ?? (swap ? 'Rest, then a new block' : 'Rest, next up') : s.kind === 'warm' ? 'Warm up' : s.kind === 'cool' ? (w.focus === 'mobility' || w.focus === 'recovery' ? (e?.hold ? 'Stretch' : 'Move easily') : 'Cool down') : s.zone && s.zone !== 'lift' && w.focus === 'cardio' ? ZONES[s.zone].name : s.note ?? 'Work'}</p>
      <h1>{P.done ? 'Great work' : name}</h1>
      {show && <p class="goal"><b class={show.goal}>{goalText(show)}</b>{show.weight !== undefined && <b class="load">{weightText(show)}</b>}{show.plates && <span class="plates-on">{show.plates}</span>}</p>}
      {show && sets && sets.of > 1 && <p class="sets"><b>{resting ? 'Next: set' : 'Set'} {sets.n} of {sets.of}</b><span aria-hidden="true">{Array.from({ length: sets.of }, (_, i) => <i key={i} class={i < sets.n - 1 ? 'past' : i === sets.n - 1 && !resting ? 'now' : ''} />)}</span></p>}
      {show && s.side && <p class="side"><b>{s.side}</b></p>}{show && !resting && s.split && <p class="side">{e.hold ? '' : 'Working side: '}<b>{side ? 'Second side' : 'First side'}</b></p>}
    </div>
    <div key="clock" class="clock" ref={clock}><span ref={time} class="n" role="timer">{fmt(s.sec)}</span></div>
    {coming ? <ol key="coming" class={`coming ${coming.length < 4 ? 'few' : ''}`}>{coming.map((c) => <li key={c.ex}><span>{nameOf(c.ex!, c.tool, c.seat)}</span><b>{goalText(c).replace('Aim for ', '')}{c.weight !== undefined ? `, ${c.weight} ${c.unit}` : ''}</b></li>)}</ol>
      : resting || !s.reps ? <ul key="cues" class="cues">{e.cues.map((c) => <li key={c}>{inTerms(c, show?.tool, show?.seat)}</li>)}</ul>
      : <div key="reps" class={`reps pace-${pace.size} ${round ? 'ringed' : ''}`}>{round && <div class="repring" aria-hidden="true"><svg viewBox="0 0 36 36"><circle class="track" cx="18" cy="18" r="15" /><circle ref={ring} cx="18" cy="18" r="15" pathLength={100} /></svg><b ref={ringN}>1</b></div>}<div class="repside"><div class="rephead"><span>{s.goal === 'required' ? 'Rep' : 'Pace rep'} <b ref={repN}>1</b> of {s.split ? Math.ceil(s.reps / 2) : s.reps}</span>{s.tempo ? <em ref={partEl} key="part" /> : <em key="phase">{phase}</em>}</div>{(pace.style === 'bar' || pace.style === 'both') && <div class="repbar"><div ref={repBar} /></div>}<small>{s.tempo ? `Tempo ${code(s.tempo)}. ` : ''}{s.most ? 'Go on while your form stays good.' : s.goal === 'required' ? (s.atMax ? `Your heaviest weight.${s.tempo ? '' : ' Lower for 3 seconds to make it count.'}` : past ?? ZONES[s.zone ?? 'push'].rpe) : past ?? `Optional target. ${ZONES[s.zone ?? 'push'].rpe}`}</small></div></div>}
    {tipOn && <p key="tip" class="tipline" ref={tipEl} />}
    <div key="tbar" class="tbar" aria-hidden="true"><div ref={bar} /></div>
    <p class="upnext">{resting || !nx ? (nx ? past ?? block.detail : 'Last one. Finish strong.') : <><span>Next</span> <b>{nameOf(nx.ex!, nx.tool, nx.seat)}</b> {goalText(nx)}{nx.weight !== undefined ? `, ${nx.weight} ${nx.unit}` : ''}</>}{isTv && p.swap && show && !ends && <em>Press up for a different move</em>}{isTv && ends && <em>Press down to skip the {ends}</em>}</p>
    {p.shift && show && !P.done && <div class="shift" key="shift"><button onClick={() => step('easier')} disabled={!hasWay(e, 'easier')} aria-label={`Easier version of ${name}`}><Icon n="minus" s={16} /> Easier</button><button onClick={() => step('harder')} disabled={!hasWay(e, 'harder')} aria-label={`Harder version of ${name}`}><Icon n="plus" s={16} /> Harder</button></div>}
    <nav class="controls">{p.swap && show && <button class="add alt" onClick={alt} aria-label={`Different move instead of ${name}`}><Icon n="swap" s={20} /><span>Other move</span></button>}<button class="ib" onClick={() => act('prev')} aria-label="Back"><Icon n="prev" s={26} /></button><button class="big" onClick={() => act('toggle')} aria-label={P.playing ? 'Pause' : 'Play'}><Icon n={P.playing ? 'pause' : 'play'} s={34} /></button><button class="ib" onClick={() => act('next')} aria-label="Skip"><Icon n="next" s={26} /></button>{ends ? <button class="add part" onClick={() => act('part')}>Skip {ends}</button> : <button class="add" onClick={() => act('add')}>+10 s</button>}</nav>
    <div key="map" class="route" role="img" aria-label={`Part ${part + 1} of ${w.blocks.length}, ${block.name}`}>
      <p class="partline"><b>Part {part + 1} of {w.blocks.length}: {block.name}</b><span>{w.blocks[part + 1] ? `Then ${w.blocks[part + 1].name}` : 'Last part'}</span></p>
      <div class="mapbox"><div class="map">{w.segments.map((x, i) => <i key={i} class={`${toneIn(w, x)} ${i && w.segments[i - 1].block !== x.block ? 'edge' : ''}`} style={{ flexGrow: x.sec }} />)}<div class="past" ref={track} /></div><div class="pin" ref={pin} /></div>
      <ol class="parts">{w.blocks.map((b, i) => <li key={i} class={i < part ? 'past' : i === part ? 'now' : ''} style={{ flexGrow: w.segments.reduce((a, x) => a + (x.block === i ? x.sec : 0), 0) }}>{b.name}</li>)}</ol></div>
    {remote && <p class="cast"><Icon n="tv" s={18} /> On {link.name}. This is your remote.</p>}
    {disc && <MusicSheet play={music} close={() => setDisc(false)} />}
    {ask && <Dialog title="End this workout?" text={`You have ${fmt(P.totalLeft)} to go. ${plural(P.i, 'interval')} done so far.`} yes={p.role === 'solo' && P.spent >= 60 ? 'End and save' : 'End workout'} no="Keep going" onYes={() => { if (far.current) sendTv({ t: 'cmd', c: 'stop' }); const P = pl.current; P.pause(); if (p.role === 'solo' && P.spent >= 60) { P.close(); p.onDone({ minutes: Math.round(P.spent / 60), working: Math.round(P.worked / 60), intervals: P.finished, did: [...P.did], early: true }); } else p.onExit(); }} onNo={() => setAsk(false)} />}
  </section>;
}
export function Dialog(p: { title: string; text: string; yes: string; no: string; onYes(): void; onNo(): void }) {
  const first = useRef<HTMLButtonElement>(null); useEffect(() => first.current?.focus(), []);
  return <div class="veil" role="dialog" aria-modal="true" aria-label={p.title} onClick={(e) => e.target === e.currentTarget && p.onNo()} onKeyDown={(e) => { if (e.key === 'Escape') { e.stopPropagation(); p.onNo(); } }}><div class="dialog"><h2>{p.title}</h2><p>{p.text}</p><div class="row"><button class="btn solid" ref={first} onClick={p.onNo}>{p.no}</button><button class="btn" onClick={p.onYes}>{p.yes}</button></div></div></div>;
}
