// Keeps profiles, plans, history and sounds the same on every paired device, straight over the home network.
// There is no account and no server. The shell around the page finds devices and carries text. Pairing and encryption are in engine/secure.ts.
import { useEffect, useState } from 'preact/hooks';
import { allClips, loadClips, onClips, packClips, unpackClips } from './engine/clips.ts';
import { LOCAL } from './engine/merge.ts';
import { Channel, type Who } from './engine/secure.ts';
import { adopt, copyOf, idAll, joinProfile, nameFrom, onSave, printOf, profiles, takeCopy } from './store.ts';
import { extra, native } from './tv/link.ts';
import { isReceiver } from './ui/env.ts';

/** `joined` once both devices know which profiles belong together. `mine` when pairing was started here. */
export interface Peer { id: string; name: string; key: string; joined: boolean; mine: boolean; last?: number }
interface Saved { on: boolean; id: string; peers: Peer[]; /** Profiles and sounds removed here, which must not come back. */ gone: string[]; clips: string[] }
export interface Far { ids: string[]; name: string; named: number; n: number; p: string }
const KEY = 'repboard.sync', newId = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => (b % 36).toString(36)).join('');
export const canSync = !!native?.syncStart && !isReceiver && !!globalThis.crypto?.subtle;
let me: Saved = (() => { try { const s = JSON.parse(localStorage.getItem(KEY) ?? 'null'); if (s && typeof s.id === 'string' && Array.isArray(s.peers)) return { gone: [], clips: [], ...s }; } catch { /* start fresh */ } return { on: false, id: newId(), peers: [], gone: [], clips: [] }; })();
let near: Who[] = [], ask: { peer: Who; digits: string; said: boolean; ch: Channel } | null = null, match: { peer: Peer; far: Far[] } | null = null, wait = '', note = '', running = false;
const chans = new Map<number, Channel>(), live = new Map<string, { ch: Channel; c: number }>(), sent = new Map<string, string>(), names = new Map<string, string>(), dialing = new Set<string>(), subs = new Set<() => void>(), tell = () => subs.forEach((f) => f());
const save = (p: Partial<Saved>) => { me = { ...me, ...p }; try { localStorage.setItem(KEY, JSON.stringify(me)); } catch { /* private mode */ } tell(); };
const editPeer = (id: string, p: Partial<Peer>) => save({ peers: me.peers.map((x) => (x.id === id ? { ...x, ...p } : x)) }), peer = (id: string) => me.peers.find((p) => p.id === id);
export function useSync() { const [, b] = useState(0); useEffect(() => { const f = () => b((n) => n + 1); subs.add(f); return () => { subs.delete(f); }; }, []); return { on: me.on, peers: me.peers.map((p) => ({ ...p, here: live.has(p.id) })), near: near.filter((n) => !peer(n.id)?.key), ask, match, wait, note }; }

const shared = (a: string[] = [], b: string[] = []) => a.some((x) => b.includes(x)), strs = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string' && x.length < 40).slice(0, 80) : []);
function who(ch: Channel) { ch.send({ k: 'who', list: idAll().map((p) => ({ ids: p.ids, name: p.name, named: p.named ?? 0, n: copyOf(p.id).state.history.length, p: printOf(p.id) })), clips: allClips().map((c) => c.id) }); }
function doc(to: string, id: string) {
  const l = live.get(to), p = profiles().list.find((x) => x.id === id); if (!l || !p) return; const c = copyOf(id), print = printOf(id), k = `${to} ${id}`; if (sent.get(k) === print) return; sent.set(k, print);
  const { draft: _, ...state } = c.state; l.ch.send({ k: 'doc', ids: p.ids, name: p.name, named: p.named ?? 0, p: print, state: { ...state, settings: Object.fromEntries(Object.entries(state.settings).filter(([x]) => !LOCAL.has(x))) }, stamps: c.stamps });
}
const docs = (to: string) => { for (const p of idAll()) doc(to, p.id); };
function heard(from: Who, m: Record<string, unknown>) {
  const p = peer(from.id), l = live.get(from.id); if (!p || !l) return;
  if (m.k === 'who') {
    const far: Far[] = (Array.isArray(m.list) ? m.list : []).slice(0, 40).map((x) => ({ ids: strs(x?.ids), name: String(x?.name ?? '').slice(0, 30), named: Number(x?.named) || 0, n: Number(x?.n) || 0, p: String(x?.p) })), want = strs(m.clips).filter((id) => !me.clips.includes(id) && !allClips().some((c) => c.id === id)); if (want.length) l.ch.send({ k: 'want', ids: want });
    if (p.joined) { for (const x of idAll()) if (far.find((f) => shared(f.ids, x.ids))?.p !== printOf(x.id)) { sent.delete(`${p.id} ${x.id}`); doc(p.id, x.id); } editPeer(p.id, { last: Date.now() }); }
    else if (p.mine) { const mine = idAll(); if (mine.length === 1 && far.length === 1 && (mine[0].name === far[0].name ? mine[0].name !== 'My profile' || !far[0].n || !copyOf(mine[0].id).state.history.length : false)) { match = { peer: p, far }; matched([mine[0].id]); } else { match = { peer: p, far }; tell(); } }
  } else if (m.k === 'same' && !p.joined && Array.isArray(m.map)) {
    for (const [here, there] of m.map as [unknown, unknown][]) { const x = idAll().find((q) => shared(q.ids, strs(here))); if (x) adopt(x.id, strs(there)); }
    editPeer(p.id, { joined: true, last: Date.now() }); docs(p.id);
  } else if (m.k === 'doc' && p.joined && m.state && typeof m.state === 'object') {
    const ids = strs(m.ids); if (!ids.length || shared(ids, me.gone)) return; const named = Number(m.named) || 0, name = String(m.name ?? ''); let x = idAll().find((q) => shared(q.ids, ids))?.id; if (!x) x = joinProfile(name, ids, named); else if (ids.some((i) => !profiles().list.find((q) => q.id === x)!.ids!.includes(i))) adopt(x, ids);
    nameFrom(x, name, named); const changed = takeCopy(x, { state: m.state, stamps: m.stamps }); if (printOf(x) !== m.p) doc(p.id, x); else sent.set(`${p.id} ${x}`, String(m.p)); editPeer(p.id, { last: Date.now() }); if (changed) for (const o of live.keys()) if (o !== p.id && peer(o)?.joined) doc(o, x);
  } else if (m.k === 'want') { const ids = strs(m.ids); for (const c of packClips()) if (ids.includes(c.id)) l.ch.send({ k: 'clip', c }); }
  else if (m.k === 'clip') { const id = (m.c as { id?: string })?.id; if (id && !me.clips.includes(id)) void unpackClips([m.c]); }
}
/** Who is who: for each of their profiles, the id of the same person here, or an empty string to add them. */
export function matched(to: string[]) {
  if (!match) return; const { peer: p, far } = match, map: [string[], string[]][] = []; match = null; far.forEach((f, i) => { const x = to[i] && idAll().find((q) => q.id === to[i]); if (x) { map.push([f.ids, x.ids!]); adopt(x.id, f.ids); } }); live.get(p.id)?.ch.send({ k: 'same', map }); editPeer(p.id, { joined: true, last: Date.now() }); docs(p.id); tell();
}
export function answer(ok: boolean) { if (!ask) return; const a = ask; if (ok) ask = { ...a, said: true }; else ask = null; void a.ch.confirm(ok); tell(); }

function meet(c: number, out: boolean, name: string) {
  const id = idOf(name), start = out && wait === id;
  const ch = new Channel(out, (s) => native!.syncSend!(c, s), { id: me.id, name: native!.device() }, {
    keyOf: (x) => peer(x)?.key || undefined,
    stranger: (p, know) => { if (peer(p.id) && !know) { save({ peers: me.peers.map((x) => (x.id === p.id ? { ...x, key: '', joined: false } : x)) }); note = `${p.name} no longer knows this device. Pair them again.`; tell(); } if (start) void ch.pair(); },
    code: (p, digits) => { if (ask) { void ch.confirm(false); return; } ask = { peer: p, digits, said: false, ch }; wait = ''; note = ''; tell(); },
    paired: (p, key) => { ask = null; const old = peer(p.id), n: Peer = { id: p.id, name: p.name, key, joined: false, mine: out }; save({ peers: old ? me.peers.map((x) => (x.id === p.id ? n : x)) : [...me.peers, n] }); },
    ready: (p) => {
      const was = live.get(p.id), best = (x: Channel) => x.outgoing === me.id < p.id; if (was && was.c !== c && was.ch.open && !best(ch)) { native!.syncClose!(c); return; } live.set(p.id, { ch, c }); if (was && was.c !== c) native!.syncClose!(was.c);
      for (const k of sent.keys()) if (k.startsWith(`${p.id} `)) sent.delete(k); if (peer(p.id)?.name !== p.name) editPeer(p.id, { name: p.name }); void loadClips().then(() => who(ch)); tell();
    },
    message: heard, failed: (p, why) => { if (ask?.ch === ch) ask = null; if (wait === id) wait = ''; if (why === 'stopped') note = 'Pairing was stopped.'; else if (p && !peer(p.id)) note = 'Pairing did not work. Try again.'; native!.syncClose!(c); tell(); },
  });
  chans.set(c, ch);
}
/** Devices announce themselves as "name~id". */
const idOf = (n: string) => /~([a-z0-9]{8,24})/.exec(n)?.[1] ?? '', nice = (n: string) => n.replace(/~[a-z0-9]{8,24}.*$/, '');
function dial(id: string) { const n = names.get(id); if (!n || dialing.has(id)) return; dialing.add(id); setTimeout(() => dialing.delete(id), 8000); native!.syncOpen!(n); }
export function pairWith(id: string) { wait = id; note = ''; tell(); dialing.delete(id); dial(id); setTimeout(() => { if (wait === id) { wait = ''; note = 'That device did not answer. Open Repboard on it and try again.'; tell(); } }, 12000); }
export function forget(id: string) { const l = live.get(id); if (l) native!.syncClose!(l.c); live.delete(id); save({ peers: me.peers.filter((p) => p.id !== id) }); if (match?.peer.id === id) { match = null; tell(); } }

function look() { for (const p of me.peers) if (p.key && names.has(p.id) && !live.has(p.id)) { if (me.id < p.id) dial(p.id); else setTimeout(() => { if (me.on && !live.has(p.id)) dial(p.id); }, 5000); } }
extra.add((type, d) => {
  if (type !== 'sync' || !canSync) return; const e = d as { t: string; c: number; out?: boolean; peer?: string; d?: string; list?: string[] };
  if (e.t === 'peers') { names.clear(); for (const n of e.list ?? []) if (idOf(n) && idOf(n) !== me.id) names.set(idOf(n), n); near = [...names].map(([id, n]) => ({ id, name: nice(n) })); look(); tell(); }
  else if (e.t === 'open') meet(e.c, !!e.out, e.peer ?? '');
  else if (e.t === 'msg') void chans.get(e.c)?.receive(String(e.d));
  else if (e.t === 'close') { const ch = chans.get(e.c); chans.delete(e.c); ch?.end(); if (e.peer) dialing.delete(idOf(e.peer)); for (const [id, l] of live) if (l.c === e.c) live.delete(id); if (ask && ask.ch === ch) { ask = null; note = 'The other device left.'; } tell(); }
});
function run() { if (running === me.on) return; running = me.on; if (me.on) { idAll(); native!.syncStart!(`${native!.device().replace(/~/g, '-').slice(0, 34)}~${me.id}`); } else { native!.syncStop!(); near = []; names.clear(); chans.clear(); live.clear(); } tell(); }
export function turn(on: boolean) { save({ on }); run(); }
export function startSync() {
  if (!canSync) return; run(); let t: ReturnType<typeof setTimeout> | undefined, had = new Set(profiles().list.flatMap((p) => p.ids ?? [])), sounds = new Set<string>();
  onSave(() => {
    const now = new Set(profiles().list.flatMap((p) => p.ids ?? [])), left = [...had].filter((x) => !now.has(x)); had = now; if (left.length) save({ gone: [...me.gone, ...left].slice(-200) });
    if (!me.on) return; clearTimeout(t); t = setTimeout(() => { for (const id of live.keys()) if (peer(id)?.joined) docs(id); }, 2000);
  });
  onClips(() => { const now = new Set(allClips().map((c) => c.id)), left = [...sounds].filter((x) => !now.has(x)), more = [...now].some((x) => !sounds.has(x)); sounds = now; if (left.length) save({ clips: [...me.clips, ...left].slice(-300) }); if (more && me.on) for (const { ch } of live.values()) who(ch); });
  // Devices come and go with the Wi-Fi, so paired ones are tried again now and then.
  setInterval(() => { if (me.on) look(); }, 30000);
}
