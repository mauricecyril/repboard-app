// Finds a TV, sends it a workout and follows its clock. The TV keeps the time, so the phone can sleep.
import { useEffect, useState } from 'preact/hooks';
import { fromRoku, toRoku } from './roku.ts';
import { readFromTv, type FromTv, type ToTv } from './protocol.ts';

export interface Native {
  /** Windows and Linux. */ desktop?: boolean; on?(f: (type: string, data: unknown) => void): void; tvMode?(on: boolean): void; btPick?(id: string): void;
  isTv(): boolean; speak?(s: string): void; buzz?(ms: number): void; keepAwake(on: boolean): void; device(): string;
  startHost(): void; hostSend(json: string): void; scan(on: boolean): void; connect(id: string): void; disconnect(): void; linkSend(json: string): void; mirror?(): void; setCastId?(id: string): void;
  syncStart?(name: string): void; syncOpen?(peer: string): void; syncSend?(c: number, text: string): void; syncClose?(c: number): void; syncStop?(): void; remind?(json: string): void; remindAsk?(): void; remindCheck?(): void;
  healthCheck?(): void; scaleAsk?(): void; connectAsk?(read: boolean, write: boolean): void; bodyPull?(scale: string, connect: boolean): void; connectWrite?(json: string): void; heartAsk?(): void; heartPull?(json: string): void; healthAsk?(names: string): void; healthPull?(meals: boolean, others: boolean): void; healthSend?(json: string): void;
  saveFile?(name: string, mime: string, text: string): void; /** The same for a file that is not text, in base64. */ saveBytes?(name: string, mime: string, base64: string): void; /** Opens the calendar app with a new event filled in. Times are milliseconds since 1970. */ calendarAdd?(title: string, text: string, from: number, to: number): void; /** Presses a media button, for whichever app plays music. */ mediaKey?(k: 'toggle' | 'next' | 'prev'): void; /** Opens the system's print window for the page. */ printPage?(title: string): void;
  pulseScan?(on: boolean): void; pulseWatch?(json: string): void; antCheck?(): void;
}
/** Other parts of the app that listen to the shell around the page. */
export const extra = new Set<(type: string, d: unknown) => void>();
export const native = (globalThis as { RepNative?: Native }).RepNative;
export interface Tv { id: string; name: string; kind: 'app' | 'cast' | 'roku' }
interface LinkState { state: 'off' | 'connecting' | 'on'; name: string; tvs: Tv[]; error: string }
let link: LinkState = { state: 'off', name: '', tvs: [], error: '' };
const subs = new Set<() => void>(), heard = new Set<(m: FromTv) => void>(), hostHeard = new Set<(raw: unknown) => void>();
const update = (p: Partial<LinkState>) => { link = { ...link, ...p }; subs.forEach((f) => f()); };
export const linkState = () => link;
/** A Roku shows the workout but plays none of the built-in music. */
export const onRoku = () => roku;
export function useLink() { const [, b] = useState(0); useEffect(() => { const f = () => b((n) => n + 1); subs.add(f); return () => { subs.delete(f); }; }, []); return link; }
export const onTv = (f: (m: FromTv) => void) => { heard.add(f); return () => { heard.delete(f); }; };
export const onHost = (f: (raw: unknown) => void) => { hostHeard.add(f); return () => { hostHeard.delete(f); }; };
let roku = false;
const receive = (raw: unknown) => { if (roku && fromRoku(raw, (s) => native?.linkSend(s))) return; const m = readFromTv(raw); if (m) heard.forEach((f) => f(m)); };

/** The shell around the page calls this with events. */
const event = (type: string, data: unknown) => {
  const d = data as Record<string, unknown>;
  if (type === 'tvs') update({ tvs: data as Tv[] });
  else if (type === 'link') update({ state: d.state as LinkState['state'], name: String(d.name ?? ''), error: String(d.error ?? '') });
  else if (type === 'msg') receive(data);
  else if (type === 'host') hostHeard.forEach((f) => f(data));
  else extra.forEach((f) => f(type, data));
};
(globalThis as Record<string, unknown>).__rep = event; native?.on?.(event);

type Conn = { send(s: string): void; close(): void };
let web: Conn | null = null;
export function sendTv(m: ToTv) { if (native && !web && roku) { toRoku(m, (s) => native!.linkSend(s)); return; } const s = JSON.stringify(m); if (native && !web) native.linkSend(s); else web?.send(s); }

interface PConn extends EventTarget { state: string; send(s: string): void; terminate(): void; onmessage: ((e: MessageEvent) => void) | null; onconnect: (() => void) | null; onclose: (() => void) | null; onterminate: (() => void) | null }
type PReq = new (urls: string[]) => { start(): Promise<PConn> };
const PR = (globalThis as { PresentationRequest?: PReq }).PresentationRequest;
const framed = (() => { try { return globalThis.self !== globalThis.top; } catch { return true; } })();
export const canPresent = !!PR && !native && !framed && globalThis.isSecureContext;
export const canWindow = (!native || !!native.desktop) && !framed;
const tvUrl = () => { const u = new URL(location.href); u.search = '?tv=1'; u.hash = ''; return u.href; };

/** Chrome's own cast picker: shows this page's TV screen on any Chromecast or Cast-enabled TV. */
export async function present() {
  if (!PR) return;
  update({ state: 'connecting', name: 'TV', error: '' });
  try {
    const c = await new PR([tvUrl()]).start(), up = () => update({ state: 'on', name: 'Your TV' }), down = () => { web = null; update({ state: 'off' }); };
    web = { send: (s) => { if (c.state === 'connected') c.send(s); }, close: () => c.terminate() };
    c.onmessage = (e) => receive(e.data); c.onconnect = up; c.onclose = down; c.onterminate = down; if (c.state === 'connected') up();
  } catch { update({ state: 'off', error: 'No TV was chosen.' }); }
}
/** A second window for a monitor, an HDMI cable or a mirrored tab. */
export function openWindow() {
  const w = window.open(tvUrl() + '&win=1', 'repboard-tv', 'width=1280,height=720');
  if (!w) { update({ error: 'Your browser blocked the window. Allow pop-ups and try again.' }); return; }
  const ch = new BroadcastChannel('repboard-tv'); ch.onmessage = (e) => { if (e.data?.from === 'tv') { if (link.state !== 'on') update({ state: 'on', name: 'TV window' }); receive(e.data.m); } };
  update({ state: 'connecting', name: 'TV window', error: '' });
  web = { send: (s) => ch.postMessage({ from: 'phone', m: s }), close: () => { ch.close(); w.close(); } };
  const poll = setInterval(() => { if (w.closed) { clearInterval(poll); ch.close(); web = null; update({ state: 'off' }); } }, 1000);
}
export const scan = (on: boolean) => native?.scan(on);
export function connect(tv: Tv) { roku = tv.kind === 'roku'; update({ state: 'connecting', name: tv.name, error: '' }); native?.connect(tv.id); }
export function disconnect() { if (web) { try { web.close(); } catch { /* already gone */ } web = null; } else native?.disconnect(); update({ state: 'off' }); }

/* ---- TV side ---- */
export interface Host { send(m: FromTv): void }
/** Listens on every channel that can deliver a workout to this screen. */
export function startHost(): Host {
  const outs: ((s: string) => void)[] = [], got = (raw: unknown) => hostHeard.forEach((f) => f(raw));
  if (native) { native.startHost(); outs.push((s) => native!.hostSend(s)); }
  if (new URLSearchParams(location.search).has('win')) { const ch = new BroadcastChannel('repboard-tv'); ch.onmessage = (e) => { if (e.data?.from === 'phone') got(e.data.m); }; outs.push((s) => ch.postMessage({ from: 'tv', m: s })); }
  const rec = (navigator as { presentation?: { receiver?: { connectionList: Promise<{ connections: PConn[]; onconnectionavailable: ((e: { connection: PConn }) => void) | null }> } } }).presentation?.receiver;
  if (rec) void rec.connectionList.then((l) => { const add = (c: PConn) => { c.onmessage = (e) => got(e.data); outs.push((s) => { if (c.state === 'connected') c.send(s); }); }; l.connections.forEach(add); l.onconnectionavailable = (e) => add(e.connection); });
  if (/CrKey|\bAndroid TV.*Cast/i.test(navigator.userAgent) && !native) {
    const el = document.createElement('script'); el.src = 'https://www.gstatic.com/cast/sdk/libs/caf_receiver/v3/cast_receiver_framework.js';
    el.onload = () => {
      type Ctx = { addCustomMessageListener(ns: string, f: (e: { data: unknown }) => void): void; sendCustomMessage(ns: string, to: string | undefined, d: unknown): void; start(o: object): void };
      const F = (globalThis as unknown as { cast: { framework: { CastReceiverContext: { getInstance(): Ctx } } } }).cast.framework, ctx = F.CastReceiverContext.getInstance(), ns = 'urn:x-cast:app.repboard';
      ctx.addCustomMessageListener(ns, (e) => got(e.data)); outs.push((s) => ctx.sendCustomMessage(ns, undefined, JSON.parse(s)));
      // There is no media element, so the default idle timer would end the class early.
      ctx.start({ disableIdleTimeout: true, customNamespaces: { [ns]: 'JSON' } });
    };
    document.head.append(el);
  }
  return { send: (m) => { const s = JSON.stringify(m); outs.forEach((o) => { try { o(s); } catch { /* that screen left */ } }); } };
}
