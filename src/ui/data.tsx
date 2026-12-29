import { useEffect, useMemo, useState } from 'preact/hooks';
import { strongCsv, tcx } from '../engine/bring.ts';
import { importFile } from '../health.ts';
import { startOf } from '../engine/remind.ts';
import { bodyCsv, sizesCsv, foodCsv, ics, journalCsv, readBackup, setsCsv, type Backup } from '../engine/export.ts';
import { unpackClips } from '../engine/clips.ts';
import { journal } from '../engine/journal.ts';
import { isoDay } from '../engine/plan.ts';
import { everyone, matchOf, profiles, restore, useSettings, useStore } from '../store.ts';
import { dropSnap, fullBackup, readSnap, snaps, takeSnap, type Snap } from '../snaps.ts';
import { native } from '../tv/link.ts';
import { isTv, plural } from './env.ts';

type Downloads = { save(f: { filename: string; data: string | Blob }): Promise<unknown> };
/** Set only when the app runs inside a hosting page that hands over files itself and does not print. */
export const host = (globalThis as { claude?: { use?(n: string): Promise<Downloads | null> } }).claude;
/** Resolves to what to tell the user. */
export async function save(name: string, mime: string, text: string | Uint8Array<ArrayBuffer>): Promise<string> {
  if (typeof text !== 'string' && native?.saveBytes) { let s = ''; for (let i = 0; i < text.length; i += 8192) s += String.fromCharCode(...text.subarray(i, i + 8192)); native.saveBytes(name, mime, btoa(s)); return ''; }
  if (typeof text === 'string' && native?.saveFile) { native.saveFile(name, mime, text); return ''; }
  if (host?.use) { try { const d = await host.use('downloads'); if (!d) return 'This preview cannot save files. Use the Repboard app instead.'; await d.save({ filename: name, data: typeof text === 'string' ? text : new Blob([text], { type: mime }) }); return `${name} was saved.`; } catch { return 'The file was not saved.'; } }
  const u = URL.createObjectURL(new Blob([text], { type: mime })), a = document.createElement('a'); a.href = u; a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 30000);
  return `${name} was sent to your downloads.`;
}
/** Every record in open formats, and a way back in. */
export function DataSettings() {
  const st = useStore(), [note, setNote] = useState(''), who = profiles(), name = who.list.find((x) => x.id === who.active)!.name, j = useMemo(() => journal(st), [st.plan, st.plans, st.booked, st.history]), tag = `${name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'profile'}-${isoDay(new Date())}`;
  if (isTv) return <><h2>Your data</h2><p class="note">Open Repboard on your phone to export your data.</p></>;
  const ways: [string, string, string, string, () => string | Promise<string>][] = [
    ['Workout sets', 'CSV for any spreadsheet: every set with reps and weight', `repboard-sets-${tag}.csv`, 'text/csv', () => setsCsv(st.history)],
    ['Journal', 'CSV: planned, done, skipped and extra days, with notes and heart rate', `repboard-journal-${tag}.csv`, 'text/csv', () => journalCsv(j)],
    ['Weigh-ins', 'CSV: every weigh-in with all its measurements', `repboard-weight-${tag}.csv`, 'text/csv', () => bodyCsv(st.body)],
    ...(st.sizes.length ? [['Body measurements', 'CSV: waist, arms, legs and the rest, by day', `repboard-measurements-${tag}.csv`, 'text/csv', () => sizesCsv(st.sizes)] as [string, string, string, string, () => string]] : []),
    ...(st.food.length ? [['Food diary', 'CSV: every food with calories and macros', `repboard-food-${tag}.csv`, 'text/csv', () => foodCsv(st.food)] as [string, string, string, string, () => string]] : []),
    ['For strength apps', 'CSV in the layout of the Strong app, which Hevy and many open source loggers read', `repboard-strong-${tag}.csv`, 'text/csv', () => strongCsv(st.history, st.settings.bodyUnit)],
    ['For sport apps', 'TCX with time, heart rate and estimated calories, for Garmin Connect, Strava and others', `repboard-workouts-${tag}.tcx`, 'application/vnd.garmin.tcx+xml', () => tcx(st.history, st.body[0]?.kg, st.settings.able.chair)],
    ['Calendar', 'iCalendar file for Google Calendar, Apple Calendar or Outlook', `repboard-calendar-${tag}.ics`, 'text/calendar', () => ics(j, true, new Date(), { start: (d) => startOf(st.settings.alerts, d), alarm: st.settings.alerts.before })],
    ['This profile', 'JSON backup of settings, plans, workouts, measurements and sounds', `repboard-backup-${tag}.json`, 'application/json', () => fullBackup([who.active])],
    ['Settings only', 'JSON with equipment, options, weights and built workouts, but no history', `repboard-settings-${tag}.json`, 'application/json', () => fullBackup([who.active], 'settings')],
  ];
  return <><h2>Your data</h2><p class="note">Your records stay on this device. A full backup holds every profile and opens in Repboard on any phone, tablet, computer or TV, in this version and later ones.</p>
    <p><button class="btn solid" onClick={() => void fullBackup().then((x) => save(`repboard-everything-${isoDay(new Date())}.json`, 'application/json', x)).then(setNote)}>Back up everything</button></p>{note && <p class="warn" role="status">{note}</p>}
    <Restore said={setNote} />
    <h3>Bring in data from another app</h3><p class="note">Export a file from the other app and open it here. Repboard reads strength logs as CSV (Strong, Hevy, FitNotes and others with the same columns), runs and rides as GPX or TCX (OpenTracks, FitoTrack, Gadgetbridge, Garmin, Strava), food diaries and weigh-ins as CSV. Nothing is added twice.</p><label class="btn file" for="bring">Choose a file<input id="bring" type="file" accept=".csv,.txt,.tsv,.gpx,.tcx,.xml,text/csv,text/plain,application/gpx+xml" onChange={(e) => { const f = e.currentTarget.files?.[0]; e.currentTarget.value = ''; if (f) void importFile(f).then(setNote); }} /></label>
    <Copies said={setNote} />
    <h3>Export {name} in open formats</h3><ul class="exports">{ways.map(([n, t, f, m, make]) => <li key={n}><span><b>{n}</b><small>{t}</small></span><button class="btn" aria-label={`Export ${n.toLowerCase()}`} onClick={() => { void Promise.resolve(make()).then((x) => save(f, m, x)).then(setNote); }}>Export</button></li>)}</ul>
  </>;
}
const count = (b: Backup) => b.profiles.reduce((a, p) => a + (Array.isArray(p.data.history) ? p.data.history.length : 0), 0), on = (t: number | string) => new Date(t).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
/** What to do with the profiles in a backup. */
function Choose({ b, done, close }: { b: Backup; done(s: string): void; close(): void }) {
  const [sure, setSure] = useState(false), here = everyone(), known = b.profiles.filter((p) => matchOf(p)).length, n = b.profiles.length;
  const go = (how: 'join' | 'add' | 'replace') => void takeSnap('before').then((kept) => { if (how === 'replace' && !kept && !sure) { setSure(true); return; } restore(b.profiles, how); void unpackClips(b.sounds); close(); done(`Restored ${b.profiles.map((p) => p.name).join(', ')}.${kept ? ' A copy of how things were is under Copies on this device.' : ''}`); });
  if (b.kind === 'settings') return <div class="found"><p><b>Settings from {b.profiles[0].name}</b></p><button class="btn solid" onClick={() => void takeSnap('before').then(() => { useSettings(b.profiles[0].data); close(); done('Settings restored. Your history is unchanged.'); })}>Use them for {here.find((p) => p.active)!.name}</button> <button class="btn" onClick={close}>Cancel</button></div>;
  return <div class="found"><p><b>{b.profiles.map((p) => p.name).join(', ')}</b><br />{plural(count(b), 'workout')}{b.made && !Number.isNaN(Date.parse(b.made)) ? `, saved ${on(b.made)}` : ''}</p>
    <ul class="ways">{known > 0 && <li><button class="btn solid" onClick={() => go('join')}>Combine</button><span>Adds what is missing to {known === n ? 'the same people' : `${known} of ${n} people`} here{known < n ? ' and brings in the rest' : ''}. The newer change wins, and nothing is counted twice.</span></li>}
      <li><button class={`btn ${known ? '' : 'solid'}`} onClick={() => go('add')}>Add as new {n === 1 ? 'profile' : 'profiles'}</button><span>Keeps everything here as it is.</span></li>
      <li><button class="btn" onClick={() => (sure ? go('replace') : setSure(true))}>{sure ? 'Yes, replace everything' : 'Replace everything'}</button><span>{sure ? `This removes ${here.map((p) => p.name).join(', ')} from this device first.` : 'Best for a new device. Only the backup is left.'}</span></li>
      <li><button class="btn" onClick={close}>Cancel</button></li></ul></div>;
}
function Restore({ said }: { said(s: string): void }) {
  const [b, setB] = useState<Backup | null>(null);
  return <><h3>Restore a backup</h3>{b ? <Choose b={b} done={said} close={() => setB(null)} /> : <><p class="note">You choose what happens before anything changes. Backups from older versions work too.</p><label class="btn file" for="restore">Choose a backup<input id="restore" type="file" accept=".json,application/json" onChange={(e) => { const f = e.currentTarget.files?.[0]; e.currentTarget.value = ''; if (f) void f.text().then((t) => { const x = f.size < 1.5e8 ? readBackup(t) : null; if (x) { said(''); setB(x); } else said('That file is not a Repboard backup.'); }); }} /></label></>}</>;
}
/** The copies Repboard keeps by itself. */
function Copies({ said }: { said(s: string): void }) {
  const [list, setList] = useState<Snap[]>([]), [b, setB] = useState<Backup | null>(null), st = useStore(), s = st.settings.screen, load = () => void snaps().then(setList); useEffect(load, [b, s.keep]);
  return <details class="tune"><summary><b>Copies on this device</b><span>{list.length ? `${plural(list.length, 'copy').replace('copys', 'copies')}, newest ${on(list[0].at)}` : 'None yet'}</span></summary>{b ? <Choose b={b} done={said} close={() => setB(null)} /> : <>
    <p class="note">{s.copies === 'off' ? 'Automatic copies are off.' : `Repboard keeps a copy every ${s.copies}, and one before each restore.`} They go away if you remove the app, so back up to a file now and then as well. Your own sounds are only in the file.</p>
    <ul class="exports">{list.map((x) => <li key={x.at}><span><b>{on(x.at)}</b><small>{plural(x.n, 'workout')}, {plural(x.people, 'profile')}{x.why === 'before' ? ', before a restore' : ''}</small></span><span class="pair"><button class="btn" onClick={() => { const r = readSnap(x); if (r) setB(r); else said('That copy is damaged.'); }}>Restore</button><button class="link" aria-label={`Delete the copy from ${on(x.at)}`} onClick={() => void dropSnap(x.at).then(load)}>Delete</button></span></li>)}</ul>
    <button class="btn" onClick={() => void takeSnap('mine').then((ok) => { said(ok ? '' : 'This browser cannot keep copies. Back up to a file instead.'); load(); })}>Make a copy now</button></>}</details>;
}
