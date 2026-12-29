// Puts one workout or a whole plan into the calendar the user already has.
import { useState } from 'preact/hooks';
import { googleEvent, ics, icsOne } from '../engine/export.ts';
import type { Workout } from '../engine/generate.ts';
import type { Mark } from '../engine/journal.ts';
import { fromIso } from '../engine/plan.ts';
import { startOf } from '../engine/remind.ts';
import { native } from '../tv/link.ts';
import { useStore } from '../store.ts';
import { host, save } from './data.tsx';
import { isTv } from './env.ts';
import { Icon } from './icons.tsx';

const hhmm = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
/** Everything still to come in the journal. */
export function PlanToCalendar({ j }: { j: Map<string, Mark[]> }) {
  const a = useStore().settings.alerts, [note, setNote] = useState(''); if (isTv) return null;
  return <><button class="btn" onClick={() => void save('repboard-plan.ics', 'text/calendar', ics(j, false, new Date(), { start: (d) => startOf(a, d), alarm: a.before })).then((t) => setNote(`${t} Open the file to add the workouts to Google Calendar, Apple Calendar or Outlook.`.trim()))}><Icon n="calendar" /> Add to calendar</button>{note && <p class="note" role="status">{note}</p>}</>;
}
export function ToCalendar({ w, date, id }: { w: Workout; date: string; id: string }) {
  const a = useStore().settings.alerts, [open, setOpen] = useState(false), [at, setAt] = useState(hhmm(startOf(a, date))), [note, setNote] = useState(''), [h, m] = at.split(':').map(Number), start = h * 60 + m, title = `${w.title} (Repboard)`, text = `${w.format}, ${w.minutes} minutes. ${w.why}`; if (isTv) return null;
  const add = () => { const d = fromIso(date); d.setMinutes(start); native!.calendarAdd!(title, text, +d, +d + w.minutes * 6e4); };
  return <><button class="btn" aria-expanded={open} onClick={() => setOpen(!open)}><Icon n="calendar" /> Add to calendar</button>{open && <div class="tocal"><label class="field own">Starts at<input type="time" value={at} onChange={(e) => { if (/^\d\d:\d\d$/.test(e.currentTarget.value)) setAt(e.currentTarget.value); }} /></label>
    <div class="row">{native?.calendarAdd && <button class="btn solid" onClick={add}>My calendar app</button>}<a class="btn" href={googleEvent(title, text, date, start, w.minutes)} target="_blank" rel="noreferrer">Google Calendar</a><button class="btn" onClick={() => void save(`repboard-${date}.ics`, 'text/calendar', icsOne(id.replace(/[^\w-]/g, '-'), title, text, date, start, w.minutes, a.before)).then(setNote)}>{host ? 'Calendar file' : 'Apple Calendar, Outlook or other'}</button></div>{note && <p class="note" role="status">{note}</p>}</div>}</>;
}
