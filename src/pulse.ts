// Live heart rate from watches, bands and chest straps, over the standard Bluetooth heart rate service or ANT+.
// ANT+ sensors have ids that start with "ant:" and only the Android app can hear them.
// The Android app listens to several at once. Chrome can connect to them one at a time through Web Bluetooth.
import { useEffect, useState } from 'preact/hooks';
import { zoneOf } from './engine/zones.ts';
import { extra, native } from './tv/link.ts';

/** `me` is the profile this person logs to. Guests leave it empty. */
export interface Person { id: string; name: string; sensor: { id: string; name: string }; on: boolean; age?: number; max?: number; me?: string }
export interface Live { id: string; name: string; /** 0 while there is no signal. */ bpm: number; max: number }
/** `z` is seconds in each of the five zones. */
export interface HeartLog { avg: number; max: number; z: number[]; src: 'live' | 'connect' }
export interface Sensor { id: string; name: string }

export const HEART = [{ name: 'Very light', color: '#b4bac4' }, { name: 'Light', color: '#6fa0ff' }, { name: 'Moderate', color: '#3fce7c' }, { name: 'Hard', color: '#ff9d3f' }, { name: 'Maximum', color: '#ff6464' }] as const;
export { zoneOf } from './engine/zones.ts';
/** Tanaka, Monahan and Seals 2001: 208 minus 0.7 times age. Without an age, 180 stands in. */
export const maxOf = (p: { age?: number; max?: number } = {}) => p.max || (p.age ? Math.round(208 - 0.7 * p.age) : 180);
export const MOST = 8;
/** Most sensors send every second. A PineTime sends only when the rate changes, so its last reading counts for longer. */
const STALE = 7000, HELD = 60000, KEY = 'repboard.pulse';

const readPeople = (): Person[] => { try { const l = JSON.parse(localStorage.getItem(KEY) ?? '[]'); return Array.isArray(l) ? l.filter((p) => p && typeof p.id === 'string' && p.sensor && typeof p.sensor.id === 'string') : []; } catch { return []; } };
/** Sensors the desktop app has found while the user chooses one. A browser shows its own list. */
let choices: Sensor[] | null = null;
let people = readPeople(), found: Sensor[] = [], note = '', scanning = false, users = 0;
const last = new Map<string, { bpm: number; at: number; hold: boolean }>(), subs = new Set<() => void>();
let far: { at: number; list: Live[] } = { at: 0, list: [] };
const tell = () => subs.forEach((f) => f());
const useAll = (every?: number) => { const [, b] = useState(0); useEffect(() => { const f = () => b((n) => n + 1); subs.add(f); const t = every ? setInterval(f, every) : undefined; return () => { subs.delete(f); clearInterval(t); }; }, []); };

/** Which parts of ANT+ are in place. `usb` is only needed for a stick, and `built` means the radio is inside the phone. */
export interface AntState { plugins: boolean; radio: boolean; usb: boolean; built: boolean; stick: boolean; state: string }
let ant: AntState | null = null;
export const canAnt = !!native?.antCheck;
/** An empty id closes the list. */
export const choose = (id: string) => native?.btPick?.(id);
export const checkAnt = () => native?.antCheck?.();
/** The one thing to do next, worked out from what is already there. */
export function antStep(a: AntState): 'apps' | 'stick' | 'full' | 'failed' | 'ready' {
  if (!a.plugins || !a.radio || (!a.built && !a.usb)) return 'apps';
  if (a.state === 'full' || a.state === 'failed') return a.state;
  return a.state === 'none' || (!a.built && !a.stick) ? 'stick' : 'ready';
}

export const canPulse = !!native?.pulseWatch;
type Chr = EventTarget & { startNotifications(): Promise<Chr>; value?: DataView };
type Dev = EventTarget & { id: string; name?: string; gatt: { connected: boolean; connect(): Promise<{ getPrimaryService(s: string): Promise<{ getCharacteristic(c: string): Promise<Chr> }> }>; disconnect(): void } };
const web = (globalThis.navigator as unknown as { bluetooth?: { requestDevice(o: object): Promise<Dev> } } | undefined)?.bluetooth;
export const canWeb = !canPulse && !!web && !!globalThis.isSecureContext;
const devs = new Map<string, Dev>();

/** Bluetooth heart rate measurement: the first bit of the flags says if the rate takes one byte or two. */
export const readRate = (v: DataView) => (v.byteLength < 2 ? 0 : v.getUint8(0) & 1 ? (v.byteLength < 3 ? 0 : v.getUint16(1, true)) : v.getUint8(1));
/** With `hold`, 0 means the sensor lost the pulse or the connection. */
export function heard(sensor: string, bpm: number, at = Date.now(), hold = false) { if (bpm >= 25 && bpm <= 250) last.set(sensor, { bpm: Math.round(bpm), at, hold }); else if (hold && !bpm) last.delete(sensor); tell(); }
const pine = (name?: string) => /^(infinitime|pinetime)/i.test(name ?? '');

const save = (l: Person[]) => { people = l; try { localStorage.setItem(KEY, JSON.stringify(l)); } catch { /* private mode */ } watch(); tell(); };
export const getPeople = () => people;
export const editPerson = (id: string, p: Partial<Person>) => save(people.map((x) => (x.id === id ? { ...x, ...p } : x)));
export function removePerson(id: string) { const p = people.find((x) => x.id === id); if (p) devs.get(p.sensor.id)?.gatt.disconnect(); save(people.filter((x) => x.id !== id)); }
export function addPerson(s: Sensor, name: string, me?: string) { if (people.some((p) => p.sensor.id === s.id)) return; found = found.filter((x) => x.id !== s.id); save([...people, { id: Math.random().toString(36).slice(2, 10), name, sensor: s, on: people.filter((p) => p.on).length < MOST, me }]); }

const watch = () => native?.pulseWatch?.(JSON.stringify(users || scanning ? people.filter((p) => p.on).slice(0, MOST).map((p) => p.sensor) : []));
/** Sensors stay connected only while a screen needs them. */
export function hold() { users++; watch(); return () => { users--; watch(); }; }
export function look(on: boolean) { if (!canPulse) return; scanning = on; if (on) { found = []; note = ''; } native!.pulseScan!(on); watch(); tell(); }

/** Chrome shows its own list of nearby sensors. */
export async function pick(want?: Person): Promise<Sensor | null> {
  if (!web) return null; note = ''; if (native?.btPick) { choices = []; tell(); }
  try {
    const d = await web.requestDevice({ filters: [{ services: ['heart_rate'] }] }).finally(() => { choices = null; tell(); }), s = { id: d.id, name: pine(d.name) ? 'PineTime' : d.name || 'Heart rate sensor' };
    if (want && want.sensor.id !== s.id) editPerson(want.id, { sensor: s });
    devs.set(s.id, d); d.addEventListener('gattserverdisconnected', () => { if (pine(d.name)) heard(s.id, 0, undefined, true); setTimeout(() => { if (people.some((p) => p.on && p.sensor.id === s.id)) void open(d).catch(() => undefined); }, 1500); });
    await open(d); return s;
  } catch (e) { note = (e as Error).name === 'NotFoundError' ? 'No sensor was chosen.' : 'That sensor did not connect. Check that it is sharing heart rate and is not connected to another device.'; tell(); return null; }
}
async function open(d: Dev) {
  const c = await (await (await d.gatt.connect()).getPrimaryService('heart_rate')).getCharacteristic('heart_rate_measurement');
  c.addEventListener('characteristicvaluechanged', () => { if (c.value) heard(d.id, readRate(c.value), undefined, pine(d.name)); }); await c.startNotifications();
}

extra.add((type, d) => {
  if (type === 'rate') { const x = d as { id: string; bpm: number; hold?: boolean }; heard(String(x.id), Number(x.bpm), undefined, !!x.hold); }
  else if (type === 'sensors' && Array.isArray(d)) { found = (d as Sensor[]).filter((s) => !people.some((p) => p.sensor.id === s.id)); tell(); }
  else if (type === 'bt' && Array.isArray(d)) { if (choices) { choices = d as Sensor[]; tell(); } }
  else if (type === 'ant') { ant = d as AntState; tell(); }
  else if (type === 'pulse') { note = { denied: 'Repboard needs the Nearby devices permission to find heart rate sensors.', off: 'Turn on Bluetooth, then look again.', none: 'This device has no Bluetooth for sensors.' }[(d as { state: string }).state] ?? ''; tell(); }
});

const fresh = (id: string, now: number) => { const r = last.get(id); return r && now - r.at < (r.hold ? HELD : STALE) ? r.bpm : 0; };
export function live(now = Date.now()): Live[] {
  if (now - far.at < STALE) return far.list;
  return people.filter((p) => p.on).slice(0, MOST).map((p) => ({ id: p.id, name: p.name, bpm: fresh(p.sensor.id, now), max: maxOf(p) }));
}
/** On a TV: what the phone last sent. */
export const fromPhone = (list: Live[]) => { far = { at: Date.now(), list }; tell(); };
export function useLive() { useAll(1000); return live(); }
export function usePeople() { useAll(1000); return { people, found, choices, note, scanning, ant, bpm: (p: Person) => fresh(p.sensor.id, Date.now()) }; }

/* Recording for the workout log */
export function summary(samples: [sec: number, bpm: number][], max: number, src: HeartLog['src']): HeartLog | undefined {
  const s = samples.filter((x) => x[1] >= 25 && x[1] <= 250).sort((a, b) => a[0] - b[0]); if (s.length < 2) return undefined;
  const z = [0, 0, 0, 0, 0]; let sum = 0, all = 0;
  // Each reading lasts until the next one, up to two minutes, so gaps in the data do not count.
  s.forEach(([t, b], i) => { const d = i + 1 < s.length ? Math.min(120, s[i + 1][0] - t) : 0; z[zoneOf(b, max)] += d; sum += b * d; all += d; });
  return all ? { avg: Math.round(sum / all), max: Math.max(...s.map((x) => x[1])), z: z.map(Math.round), src } : undefined;
}
let tape: [number, number][] = [], timer: ReturnType<typeof setInterval> | undefined;
export function record(profile: string) {
  tape = []; clearInterval(timer);
  timer = setInterval(() => { const p = people.find((x) => x.on && x.me === profile), b = p && fresh(p.sensor.id, Date.now()); if (b) tape.push([Date.now() / 1000, b]); }, 1000);
}
export function stopRecord(profile: string) { clearInterval(timer); const s = summary(tape, maxOf(people.find((x) => x.me === profile)), 'live'); tape = []; return s && s.z.reduce((a, b) => a + b, 0) >= 30 ? s : undefined; }
