import { useEffect, useRef, useState } from 'preact/hooks';
import { shiftNow, swapNow, type Workout } from '../engine/generate.ts';
import type { Player } from '../engine/player.ts';
import { loadClips, takePiece, bytesOf } from '../engine/clips.ts';
import { goalLine } from './targets.tsx';
import { request, clipRefs, get, keepCustom, profiles, set, setSettings, useStore } from '../store.ts';
import { canPresent, canWindow, connect, disconnect, native, onHost, openWindow, present, scan, startHost, useLink, type Host } from '../tv/link.ts';
import { readToTv, soundIds, type FromTv, type ShowOptions } from '../tv/protocol.ts';
import { Build } from './build.tsx';
import { Coach } from './coach.tsx';
import type { Tool } from '../engine/weights.ts';
import { figureFor } from '../coach/figure.ts';
import { isReceiver, isTv, keepAwake } from './env.ts';
import { Icon } from './icons.tsx';
import { MoveSheet, Moves, SettingsPage } from './pages.tsx';
import { JournalPage, settle } from './journal.tsx';
import { Finish, Progress } from './track.tsx';
import { SyncPrompt } from './sync.tsx';
import { SummaryPage } from './summary.tsx';
import { onPrint, PrintPage, type PrintJob } from './print.tsx';
import { SizesPage } from './sizes.tsx';
import { BodyPage } from './bodypage.tsx';
import type { Kind } from '../engine/summary.ts';
import { Face, ProfileSheet } from './profiles.tsx';
import { CustomPage } from './custom.tsx';
import type { Custom } from '../engine/custom.ts';
import { liftsOf, pastText, planned } from '../engine/log.ts';
import { pull } from '../health.ts';
import { fromPhone, record, stopRecord } from '../pulse.ts';
import { PlayerView, type Result } from './player.tsx';
import { BY_ID } from '../data/exercises.ts';

const TABS = [['build', 'Workout', 'dumbbell'], ['custom', 'Custom', 'build'], ['plan', 'Journal', 'calendar'], ['moves', 'Moves', 'list'], ['progress', 'Progress', 'chart'], ['setup', 'Settings', 'gear']] as const;
type Tab = (typeof TABS)[number][0];
type Run = { w: Workout; key?: string; at?: { i: number; left: number; playing: boolean; done: boolean }; opt?: ShowOptions; n: number; /** The move being swapped, what took its place and what was turned down. */ step?: { ex: string; way: string; n: number }; alt?: { first: string; now: string; seen: string[] } };

export function App() {
  const st = useStore(), link = useLink(), [tab, setTabRaw] = useState<Tab>(() => (TABS.find(([t]) => t === location.hash.slice(1))?.[0] ?? 'build')), [run, setRun] = useState<Run | null>(null), [done, setDone] = useState<{ w: Workout; r: Result; at: string } | null>(null), [people, setPeople] = useState(false), [day, setDay] = useState(''), [forDay, setFor] = useState(''), [move, setMove] = useState<{ id: string; tool?: Tool } | null>(null), [edit, setEdit] = useState<Custom | null>(null), [sizesOpen, setSizes] = useState(false), [paper, setPaper] = useState<PrintJob | null>(null), [sums, setSums] = useState<Kind | null>(null), [bodyOpen, setBody] = useState(false), [tvOpen, setTv] = useState(false), [sounds, setSounds] = useState(0), host = useRef<Host | null>(null), player = useRef<Player | null>(null), id = useRef(0), cur = useRef<Run | null>(null), ended = useRef<FromTv | null>(null);
  cur.current = run;
  const setTab = (t: Tab) => { setTabRaw(t); setSums(null); setBody(false); setSizes(false); setPaper(null); setEdit(null); if (t !== 'build') setFor(''); try { history.replaceState(null, '', `#${t}`); } catch { /* sandboxed */ } scrollTo(0, 0); };
  const show = (id: string, tool?: Tool) => setMove({ id, tool });
  const optFor = (w: Workout): ShowOptions => ({ figure: figureFor(st.settings, w.id), look: st.settings.look, buzzer: st.settings.buzzer, beep: st.settings.beep, cues: st.settings.cues, hype: st.settings.hype, clips: clipRefs(), count: st.settings.count, sound: st.settings.sound, voice: st.settings.voice, volume: st.settings.volume, pace: st.settings.pace, zones: st.settings.pro.zones, rate: st.settings.pro.rate, turn: st.settings.pro.turn, tips: st.settings.tips.board ? st.settings.tips.every : 0, music: st.settings.music, past: Object.fromEntries([...new Set(w.segments.filter((x) => x.kind === 'work' && x.ex).map((x) => x.ex!))].map((x) => [x, [goalLine(st.goals[x]), pastText(st.history, x, st.settings.remind)].filter(Boolean).join('. ')]).filter((x) => x[1])) });
  // New weigh-ins arrive whenever the app opens or the profile changes.
  useEffect(() => onPrint((j) => { setPaper(j); scrollTo(0, 0); }), []);
  useEffect(() => { pull(); }, [profiles().active]); useEffect(() => { void loadClips(); }, []);

  // This screen is a TV, so it accepts workouts and remote commands from a phone.
  useEffect(() => {
    if (!isTv) return;
    const h = (host.current = startHost()); if (isReceiver) void keepAwake(true);
    const status = () => { const P = player.current, r = cur.current; h.send(P && r ? { t: 'status', id: r.w.id, s: P.status() } : ended.current ?? { t: 'idle' }); };
    const off = onHost((raw) => {
      const m = readToTv(raw); if (!m) return; if (m.t === 'pulse') { fromPhone(m.p); return; } if (m.t === 'clip') { if (takePiece(m)) setSounds((n) => n + 1); return; } const P = player.current;
      if (m.t === 'load') { setDone(null); setMove(null); ended.current = null; setRun({ w: m.workout, at: m.at, opt: m.opt, n: ++id.current }); const ids = soundIds(m.opt).filter((x) => !bytesOf(x)); if (ids.length) h.send({ t: 'need', ids }); }
      else if (m.t === 'hello') status();
      else if (m.t === 'music') setRun((r) => r && r.opt ? { ...r, opt: { ...r.opt, music: m.m } } : r);
      else if (P) { if (m.c === 'toggle') P.toggle(); else if (m.c === 'add') P.add(10); else if (m.c === 'part') P.skipPart(); else if (m.c === 'stop') setRun(null); else P.skip(m.c === 'next' ? 1 : -1); status(); }
    });
    // A TV window says it is ready, which is how the other window knows it opened.
    status(); return off;
  }, []);
  // The Android back button closes the top layer first.
  useEffect(() => {
    (globalThis as Record<string, unknown>).__back = () => {
      const inner = (globalThis as Record<string, unknown>).__repBack as (() => boolean) | undefined;
      if (run && inner) return inner(); if (move) { setMove(null); return true; } if (tvOpen) { setTv(false); return true; } if (people) { setPeople(false); return true; } if (done) { setDone(null); return true; } if (paper) { setPaper(null); return true; } if (sizesOpen) { setSizes(false); return true; } if (bodyOpen) { setBody(false); return true; } if (sums) { setSums(null); return true; } if (edit) { setEdit(null); return true; } if (tab !== 'build') { setTab('build'); return true; } return false;
    };
  });
  useEffect(() => { if (isTv && !isReceiver) requestAnimationFrame(() => document.querySelector<HTMLElement>('[data-first]')?.focus({ preventScroll: true })); }, [tab, !!run, !!done, move]);

  const start = (w: Workout, key?: string) => { record(profiles().active); setRun({ w, key, n: ++id.current }); };
  const finish = (r: Result) => {
    if (!run) return; const w = run.w, s = get();
    if (isReceiver || run.opt) { ended.current = { t: 'status', id: w.id, s: { i: w.segments.length - 1, left: 0, playing: false, done: true } }; setTimeout(() => setRun((x) => (x === run ? null : x)), 12000); return; }
    const lifts = liftsOf(w.segments.filter((x) => x.kind === 'work'));
    const heart = stopRecord(profiles().active);
    // Skipping through a session does not count as training.
    if (r.minutes < 1) { setRun(null); return; }
    // A session that ends in its first half does not tick off the planned day.
    const at = new Date().toISOString(), ref = run.key && (!r.early || r.minutes >= w.minutes / 2) ? run.key : undefined;
    set({ history: [{ at, title: w.title, focus: w.focus, minutes: r.minutes, ex: [...new Set(w.segments.filter((x) => x.kind === 'work' && x.ex).map((x) => x.ex!))], lifts, log: planned(w, new Set(r.did)), ...(heart ? { heart } : {}), ...(ref ? { ref } : {}), ...(r.early ? { early: true } : {}), ...(s.settings.ill.now !== 'well' ? { ill: s.settings.ill.now } : {}) }, ...s.history].slice(0, 2000), draft: { ...s.draft, seed: Math.floor(Math.random() * 1e9) }, ...settle(ref, at) });
    setRun(null); setDone({ w, r, at }); scrollTo(0, 0);
  };
  /** A different move for the same muscles, from this set on. Each tap gives another, until every close match has had a turn. */
  const other = (i: number) => setRun((x) => {
    const ex = x?.w.segments[i].ex; if (!x || !ex) return x; const r = { ...request(st.draft.kit), focus: x.w.focus, area: x.w.area, minutes: x.w.minutes, seed: x.w.seed, format: '', parts: st.draft.parts };
    const alt = x.alt?.now === ex ? x.alt : { first: ex, now: ex, seen: [] }; let seen = [...alt.seen, ex], w = swapNow(x.w, i, r, seen.length, seen, alt.first); if (w.segments[i].ex === ex) { w = swapNow(x.w, i, r, seen.length, [ex], alt.first); seen = [ex]; } return { ...x, w, alt: { first: alt.first, now: w.segments[i].ex!, seen } };
  });
  /** An easier or harder version of the same move, from this set on. */
  const shift = (i: number, way: 'easier' | 'harder') => setRun((x) => { const ex = x?.w.segments[i].ex; if (!x || !ex) return x; const n = x.step?.ex === ex && x.step.way === way ? x.step.n + 1 : 0, w = shiftNow(x.w, i, { ...request(st.draft.kit), focus: x.w.focus, area: x.w.area, minutes: x.w.minutes, seed: x.w.seed, format: '', parts: st.draft.parts }, way, n); return { ...x, w, step: { ex: w.segments[i].ex!, way, n } }; });
  if (run) return <><PlayerView key={run.n} workout={run.w} opt={run.opt ?? optFor(run.w)} at={run.at} sounds={sounds} role={isTv ? 'tv' : 'solo'} onDone={finish} onExit={() => { setRun(null); host.current?.send({ t: 'idle' }); }} controls={(p) => { player.current = p; }} onStatus={(p) => host.current?.send({ t: 'status', id: run.w.id, s: p.status() })} openTv={isTv ? undefined : () => setTv(true)} swap={run.opt ? undefined : other} shift={run.opt ? undefined : shift} />{tvOpen && <TvSheet close={() => setTv(false)} />}</>;
  if (isReceiver) return <main class="lobby"><div class="pitch"><h1>Repboard</h1><p>{native?.desktop ? `On your phone, tap TV and choose ${native.device()}. Then start a workout and it plays here.` : 'Pick a workout on your phone and press Start. It plays here.'}</p>{native?.tvMode && <p><button class="btn ghost" onClick={() => native!.tvMode!(false)}>Leave TV mode</button></p>}</div><Coach ex={BY_ID['jumping-jack']} figure="f" /></main>;
  if (done) return <Finish w={done.w} result={done.r} at={done.at} close={() => setDone(null)} />;
  return <><header class="top"><button class="logo" onClick={() => setTab('build')}><svg viewBox="0 0 40 26" aria-hidden="true"><path d="M2 8h5v10H2zM9 2h7v22H9zM24 2h7v22h-7zM33 8h5v10h-5z" /><path class="bar" d="M16 11h8v4h-8z" /></svg>Repboard</button><nav aria-label="Main">{TABS.map(([t, n, i]) => <button key={t} aria-current={tab === t ? 'page' : undefined} onClick={() => setTab(t)}><Icon n={i} /><span>{n}</span></button>)}</nav><button class="me" onClick={() => setPeople(true)} aria-label={`Profile: ${profiles().list.find((x) => x.id === profiles().active)!.name}. Switch profile`}><Face id={profiles().active} /></button>{!isTv && <button class={`btn tvbtn ${link.state === 'on' ? 'on' : ''}`} onClick={() => setTv(true)}><Icon n="tv" /> {link.state === 'on' ? link.name : 'TV'}</button>}{isTv && <p class="device">Your phone can find this TV as {native?.device() ?? 'Repboard TV'}</p>}</header>
    {paper ? <PrintPage key={profiles().active} job={paper} back={() => { setPaper(null); scrollTo(0, 0); }} /> : tab === 'build' ? <Build start={start} open={show} settings={() => setTab('setup')} progress={() => setTab('progress')} day={forDay || undefined} added={(d) => { setFor(''); setDay(d); setTab('plan'); }} custom={(c) => { keepCustom(c); setTab('custom'); setEdit(c); }} /> : tab === 'custom' ? <CustomPage edit={edit} setEdit={(c) => { setEdit(c); scrollTo(0, 0); }} start={start} open={show} added={(d) => { setDay(d); setTab('plan'); }} /> : tab === 'plan' ? <JournalPage start={start} open={show} day={day} setDay={setDay} add={(d) => { setFor(d); setTab('build'); }} /> : tab === 'moves' ? <Moves open={show} /> : tab === 'progress' ? sizesOpen ? <SizesPage key={profiles().active} back={() => { setSizes(false); scrollTo(0, 0); }} /> : bodyOpen ? <BodyPage key={profiles().active} back={() => { setBody(false); scrollTo(0, 0); }} /> : sums ? <SummaryPage key={profiles().active} first={sums} back={() => { setSums(null); scrollTo(0, 0); }} build={() => setTab('build')} /> : <Progress open={show} body={() => { setBody(true); scrollTo(0, 0); }} sizes={() => { setSizes(true); scrollTo(0, 0); }} summary={(k) => { setSums(k); scrollTo(0, 0); }} /> : <SettingsPage />}
    <SyncPrompt />{people && <ProfileSheet close={() => setPeople(false)} />}{move && <MoveSheet id={move.id} tool={move.tool} close={() => setMove(null)} />}{tvOpen && <TvSheet close={() => setTv(false)} />}</>;
}

/** Everything that can put a workout on a bigger screen from this device. */
function TvSheet({ close }: { close(): void }) {
  const l = useLink(), st = useStore();
  useEffect(() => { scan(true); return () => scan(false); }, []);
  return <div class="veil" role="dialog" aria-modal="true" aria-label="Show on TV" onClick={(e) => e.target === e.currentTarget && close()}><div class="dialog tvsheet"><button class="ib x" onClick={close} aria-label="Close"><Icon n="close" /></button><h2>Show on TV</h2>
    {l.state === 'on' ? <><p>Connected to <b>{l.name}</b>. Start a workout and it plays on the TV, with this screen as the remote.</p><button class="btn" onClick={disconnect}>Disconnect</button></> : <>
      {l.error && <p class="warn">{l.error}</p>}{l.state === 'connecting' && <p>Connecting to {l.name}…</p>}
      {native && <><h3>Screens on your Wi-Fi</h3>{l.tvs.length ? <ul class="tvs">{l.tvs.map((t) => <li key={t.id}><button onClick={() => connect(t)}><Icon n="tv" /><span><b>{t.name}</b><small>{t.kind === 'app' ? 'Running Repboard' : t.kind === 'roku' ? 'Roku. Opens the Repboard channel' : 'Chromecast'}</small></span></button></li>)}</ul> : <p class="note">Looking for screens. Open Repboard on your Google TV, or turn on your Roku, on the same Wi-Fi as this {native.desktop ? 'computer' : 'phone'}.{native.desktop ? '' : ' A Windows or Linux computer in TV mode works too.'}</p>}
        <details><summary>Setting up a Roku</summary><p class="note">Add the Repboard channel to your Roku once, and it appears in this list. The Roku guide in the Repboard repository has the steps. Until then, most Rokus can mirror an Android phone or a Windows computer, and many work with AirPlay from an iPhone.</p></details>
        {native.mirror && <><button class="btn" onClick={() => native!.mirror!()}><Icon n="tv" /> Mirror this phone instead</button>
        <details><summary>Older Chromecast</summary><p class="note">A Chromecast without apps needs a Cast app ID, which you get by registering the TV page with Google. The steps are in the Repboard guide.</p><label class="field" for="cast-id">Cast app ID<input id="cast-id" value={st.settings.castId} maxLength={8} autocomplete="off" onChange={(e) => { const v = e.currentTarget.value.trim().toUpperCase(); if (v === '' || /^[0-9A-F]{8}$/.test(v)) { setSettings({ castId: v }); native!.setCastId!(v); } }} /></label></details></>}</>}
      {canPresent && <button class="btn solid" onClick={present}><Icon n="tv" /> Cast to a Chromecast</button>}
      {canWindow && <button class="btn" onClick={openWindow}>{native ? 'Open the TV screen on a second display' : 'Open the TV screen in a new window'}</button>}
      {native?.tvMode && <><h3>Use this computer as the TV</h3><p class="note">Your phone can then find it as {native.device()}. Press Ctrl+T to come back.</p><button class="btn" onClick={() => native!.tvMode!(true)}><Icon n="tv" /> Turn on TV mode</button></>}
      {!native && <p class="note">{canPresent || canWindow ? 'On an iPhone or iPad, use AirPlay screen mirroring from Control Center.' : 'This preview runs inside another page, so it cannot reach a TV. Turn your phone sideways to see the TV layout, or mirror your screen with Google Cast or AirPlay.'}</p>}</>}
  </div></div>;
}
