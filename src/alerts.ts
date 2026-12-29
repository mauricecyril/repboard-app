// Keeps the device's notifications in step with the plans of everyone who uses it.
import { useEffect, useState } from 'preact/hooks';
import { nudges, type Nudge } from './engine/remind.ts';
import { onSave, peek, profiles } from './store.ts';
import { extra, native } from './tv/link.ts';
import { isReceiver } from './ui/env.ts';

const framed = (() => { try { return globalThis.self !== globalThis.top; } catch { return true; } })();
const web = !native?.remind && !framed && typeof Notification !== 'undefined';
export const canAlert = (!!native?.remind && !native.isTv()) || web;
/** The Android app hands its alerts to the system. Elsewhere they only appear while Repboard is open. */
export const needsOpen = !native?.remind;
let state: 'ok' | 'ask' | 'no' = web ? (({ granted: 'ok', denied: 'no', default: 'ask' }) as const)[Notification.permission] : 'ask';
let list: Nudge[] = []; const shown = new Set<string>(), subs = new Set<() => void>(), tell = () => subs.forEach((f) => f());
export function useAlerts() { const [, b] = useState(0); useEffect(() => { const f = () => b((n) => n + 1); subs.add(f); native?.remindCheck?.(); return () => { subs.delete(f); }; }, []); return { state, next: list[0] }; }
export async function askAlerts() { if (native?.remindAsk) native.remindAsk(); else if (web) { state = (await Notification.requestPermission()) === 'granted' ? 'ok' : 'no'; tell(); } }
extra.add((type, d) => { if (type === 'remind') { state = (d as { ok: boolean }).ok ? 'ok' : (d as { asked?: boolean }).asked ? 'no' : 'ask'; tell(); } });

function plan() {
  const p = profiles().list; list = p.flatMap((x) => { const s = peek(x.id); return s ? nudges(s, s.settings.alerts, p.length > 1 ? x.name : '') : []; }).sort((a, b) => a.at - b.at).slice(0, 60);
  native?.remind?.(JSON.stringify(list)); tell();
}
export function startAlerts() {
  if (!canAlert || isReceiver) return; let t: ReturnType<typeof setTimeout> | undefined; plan(); onSave(() => { clearTimeout(t); t = setTimeout(plan, 1500); }); if (!web) return;
  setInterval(() => {
    const now = Date.now(), due = list.filter((n) => n.at <= now && now - n.at < 6e5 && !shown.has(`${n.at}${n.title}`)); if (state === 'ok') for (const n of due) { shown.add(`${n.at}${n.title}`); try { const x = new Notification(n.title, { body: n.text, icon: './icon.png' }); x.onclick = () => { globalThis.focus(); x.close(); }; } catch { /* Android browsers only allow these from a service worker */ } }
    if (due.length || (list[0] && list[0].at < now - 6e5)) plan();
  }, 20000);
}
