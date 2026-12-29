// The safety notice and the no-warranty notice. The text stands here once, for Settings and for the first visit.
import { setSettings, useStore } from '../store.ts';

export const SAFETY = 'Exercise can cause injury. Repboard gives general fitness information, not medical advice, and it cannot see you move. Use caution, choose loads and moves that you can control, and stop if something hurts.';
export function SafetySettings() {
  return <><h2 id="safety">Safety and no warranty</h2><div class="safety"><p>{SAFETY}</p>
    <p><b>Talk to a doctor, midwife or physiotherapist first</b> if you are pregnant or gave birth recently, have an injury or a surgery behind you, live with a disability, a missing limb or limited movement, have a heart, lung or blood pressure condition, or are new to hard exercise. What they tell you comes before anything this app shows.</p>
    <p><b>Stop and get medical help</b> for chest pain or pressure, fainting or dizziness, trouble breathing that does not settle, sudden weakness or numbness, a bad headache, or sharp pain. If you are pregnant, also for bleeding, fluid leaking, regular painful contractions, or calf pain or swelling.</p>
    <p>Check benches, bars, straps, bands and floors before you load them, keep space around you, and do not lift heavy weights alone without safety arms or a spotter.</p>
    <p>Calories, heart rate zones, body composition and coaching tips are estimates.</p>
    <p><b>No warranty.</b> Repboard is provided as it is, without warranty of any kind, stated or implied. You use it at your own risk, and as far as the law allows its makers are not liable for injury, loss or damage from using it.</p></div></>;
}
/** Shown on the first visit until it is closed. */
export function SafetyNote({ settings }: { settings(): void }) {
  const s = useStore().settings; if (s.care) return null;
  return <aside class="carenote" aria-label="Before you start"><p><b>Before you start.</b> {SAFETY} Repboard comes with no warranty.</p><div><button class="btn" onClick={() => setSettings({ care: true })}>I understand</button><button class="link" onClick={settings}>Read all safety notes</button></div></aside>;
}
