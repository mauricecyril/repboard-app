import { native } from '../tv/link.ts';
const q = new URLSearchParams(location.search);
/** This screen is a TV: the Google TV app, a Cast receiver, or a page opened as the TV screen. */
export const isReceiver = q.has('tv') || /CrKey/.test(navigator.userAgent);
export const isTv = isReceiver || !!native?.isTv() || q.has('tvapp');
export const fmt = (s: number) => { const v = Math.max(0, Math.ceil(s - 1e-6)); return `${Math.floor(v / 60)}:${String(v % 60).padStart(2, '0')}`; };
export const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? '' : 's'}`;
let lock: { release(): Promise<void> } | null = null;
export async function keepAwake(on: boolean) {
  if (native) { native.keepAwake(on); return; }
  try { if (on && !lock) lock = await (navigator as unknown as { wakeLock: { request(t: string): Promise<{ release(): Promise<void> }> } }).wakeLock.request('screen'); else if (!on && lock) { await lock.release(); lock = null; } } catch { lock = null; }
}
