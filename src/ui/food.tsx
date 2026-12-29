// Calories and macros in the journal: what was eaten on a day, daily targets, and a food search that works offline.
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { addAte, AIMS, burnedOn, findFoods, fromProduct, isMine, lacks, MEALS, MOVES, ownFood, portion, target, total, unpackFoods, type Aim, type Ate, type Eat, type Food, type Macros, type Meal, type Moves, type Person } from '../engine/food.ts';
import { fromIso, isoDay } from '../engine/plan.ts';
import { toKg } from '../engine/log.ts';
import { canHealth, feed, keep, pullMeals, useHealth } from '../health.ts';
import { get, set, setSettings, useStore, type State } from '../store.ts';
import { Switch } from './build.tsx';

import { Icon } from './icons.tsx';

const uid = () => `a${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`, big = (n: number) => Math.round(n).toLocaleString();
export const setEat = (p: Partial<Eat>) => setSettings({ eat: { ...get().settings.eat, ...p } });
export const personOf = (s: State): Person => ({ kg: s.body[0]?.kg, cm: s.settings.health.height, age: s.settings.health.age, sex: s.settings.health.sex, able: s.settings.able });
/** The targets the user typed, or the ones worked out for them. */
export const goalOf = (s: State): Macros | undefined => s.settings.eat.own ?? target(personOf(s), s.settings.eat);
let stock: Food[] | null = null;
/** The built-in foods load the first time someone searches. */
const loadFoods = async () => (stock ??= unpackFoods((await import('../data/foods.txt?raw')).default));
const say = (m: Macros) => `${m.p} g protein, ${m.c} g carbs, ${m.f} g fat`;

const Bar = ({ name, v, of, unit, tone }: { name: string; v: number; of?: number; unit: string; tone: string }) => <div class="macro"><span>{name}</span><b>{big(v)}{of ? <small> of {big(of)} {unit}</small> : <small> {unit}</small>}</b><i role="img" aria-label={of ? `${Math.round((v / of) * 100)}% of the target` : ''}><u style={{ width: `${of ? Math.min(100, (v / of) * 100) : 0}%`, background: tone }} /></i></div>;

/** The food part of one day in the journal. */
export function FoodDay({ d }: { d: string }) {
  const st = useStore(), e = st.settings.eat, [add, setAdd] = useState<Meal | null>(null), [edit, setEdit] = useState<Ate | null>(null), [set2, setSet] = useState(false);
  useEffect(() => { if (e.on) pullMeals(); }, [e.on]);
  if (!e.on) return <div class="foodoff"><h3>Food</h3><p class="note">Track calories, protein, carbs and fat next to your workouts. Off until you turn it on.</p><button class="btn" onClick={() => { setEat({ on: true }); setSet(true); }}>Track calories and macros</button>{set2 && <FoodSettings close={() => setSet(false)} />}</div>;
  const l = st.food.filter((x) => x.d === d), t = total(l), g = goalOf(st), kg = st.body[0]?.kg, burn = burnedOn(st.history, d, kg, st.settings.able.chair), plus = e.plus ? burn : 0, max = g ? g.k + plus : undefined, left = max === undefined ? 0 : max - t.k;
  const day0 = fromIso(d); day0.setDate(day0.getDate() - 1); const y = isoDay(day0), before = st.food.filter((x) => x.d === y && !x.src);
  return <div class="food"><div class="foodhead"><h3>Food</h3><button class="link" onClick={() => setSet(true)}>Targets</button></div>
    <p class="eaten"><b>{big(t.k)}</b> {max ? `of ${big(max)} kcal` : 'kcal'}<small>{max ? (left >= 0 ? `${big(left)} left` : `${big(-left)} over`) : ''}</small></p>
    {max !== undefined && <i class="energy" role="img" aria-label={`${Math.round((t.k / max) * 100)}% of the day’s calories`}><u style={{ width: `${Math.min(100, (t.k / max) * 100)}%` }} /></i>}
    <div class="macros"><Bar name="Protein" v={t.p} of={g?.p} unit="g" tone="var(--c-strength)" /><Bar name="Carbs" v={t.c} of={g?.c} unit="g" tone="var(--c-lean)" /><Bar name="Fat" v={t.f} of={g?.f} unit="g" tone="var(--c-cardio)" /></div>
    {burn > 0 && <p class="note">{e.plus && g ? `Includes about ${big(burn)} kcal for your workout.` : `Your workout used about ${big(burn)} kcal more than resting.`}</p>}
    {!g && <p class="note">Set your targets to see how much is left. <button class="link" onClick={() => setSet(true)}>Set targets</button></p>}
    {MEALS.map((name, m) => { const x = l.filter((q) => q.m === m); return <section class="meal" key={name}><div><b>{name}</b>{x.length > 0 && <small>{big(total(x).k)} kcal</small>}<button class="ib" aria-label={`Add to ${name.toLowerCase()}`} onClick={() => setAdd(m as Meal)}><Icon n="plus" s={18} /></button></div>
      {x.length > 0 && <ul>{x.map((q) => <li key={q.id}><button class="ate" onClick={() => setEdit(q)}><span><b>{q.n}</b><small>{q.g ? `${big(q.g)} g, ` : ''}{say(q)}{q.src === 'connect' ? ', from Health Connect' : ''}</small></span><time>{big(q.k)}</time></button></li>)}</ul>}</section>; })}
    {l.length === 0 && before.length > 0 && <button class="btn" onClick={() => put(before.map((x) => ({ ...x, id: uid(), d })))}>Copy the day before</button>}
    {add !== null && <AddFood d={d} m={add} close={() => setAdd(null)} />}{edit && <EditFood a={edit} close={() => setEdit(null)} />}{set2 && <FoodSettings close={() => setSet(false)} />}</div>;
}
function put(l: Ate[]) { set({ food: addAte(get().food, l) }); feed(l); }

function Box({ name, close, children }: { name: string; close(): void; children: preact.ComponentChildren }) {
  const ref = useRef<HTMLDivElement>(null); useEffect(() => { const was = document.activeElement as HTMLElement | null, key = (e: KeyboardEvent) => { if (e.key === 'Escape') close(); }; addEventListener('keydown', key); ref.current?.querySelector<HTMLElement>('[data-first]')?.focus(); return () => { removeEventListener('keydown', key); was?.focus?.(); }; }, []);
  return <div class="veil" role="dialog" aria-modal="true" aria-label={name} onClick={(x) => x.target === x.currentTarget && close()}><div class="dialog foodbox" ref={ref}><button class="ib x" aria-label="Close" onClick={close}><Icon n="close" /></button><h2>{name}</h2>{children}</div></div>;
}
const Meals = ({ m, set: go }: { m: Meal; set(m: Meal): void }) => <div class="chips" role="radiogroup" aria-label="Meal">{MEALS.map((n, i) => <button key={n} role="radio" aria-checked={m === i} class={`chip ${m === i ? 'on' : ''}`} onClick={() => go(i as Meal)}>{n}</button>)}</div>;
const num = (s: string) => { const n = parseFloat(s.replace(',', '.')); return n >= 0 && n < 20000 ? n : NaN; };

function AddFood({ d, m: first, close }: { d: string; m: Meal; close(): void }) {
  const st = useStore(), [m, setM] = useState(first), [q, setQ] = useState(''), [list, setList] = useState(stock), [food, setFood] = useState<Food | null>(null), [own, setOwn] = useState(false), [mine, setMine] = useState(false), [note, setNote] = useState('');
  useEffect(() => { if (!list) void loadFoods().then(setList); }, []);
  const recent = useMemo(() => { const seen = new Set<string>(); return st.food.filter((x) => x.src !== 'connect' && !seen.has(x.n) && seen.add(x.n)).slice(0, 12); }, [st.food]), code = q.trim().match(/^\d{8,14}$/)?.[0], hits = useMemo(() => (code ? st.foods.filter((f) => f.id === `off-${code}`) : findFoods([...st.foods, ...(list ?? [])], q)), [q, list, st.foods]);
  const look = async () => {
    setNote('Looking it up…'); try { const r = await fetch(`https://world.openfoodfacts.org/api/v2/product/${code}.json?fields=product_name,brands,nutriments,serving_size,serving_quantity&app_name=Repboard`), j = await r.json(), f = fromProduct(j?.product, code!); if (!f) { setNote('That product is not in Open Food Facts, or has no calories listed. Type its label instead.'); return; } set({ foods: [f, ...get().foods.filter((x) => x.id !== f.id)].slice(0, 500) }); setNote(''); setFood(f); } catch { setNote('Open Food Facts could not be reached. Check the connection, or type the label instead.'); }
  };
  const done = (a: Omit<Ate, 'id' | 'd' | 'm'>) => { put([{ ...a, id: uid(), d, m }]); close(); };
  if (mine) return <MyFoods pick={(f) => { setMine(false); setFood(f); }} back={() => setMine(false)} close={close} />;
  if (food) return <Box name={food.n} close={close}><Meals m={m} set={setM} /><Amount f={food} add={(g, x) => done({ n: food.n, ...(g ? { g } : {}), ...x })} /><button class="link" onClick={() => setFood(null)}>Back to search</button></Box>;
  if (own) return <Box name="Type the numbers" close={close}><Meals m={m} set={setM} /><Numbers save={(n, x, kept) => { if (kept) set({ foods: [ownFood(uid(), n, x, kept.s, kept.g), ...get().foods].slice(0, 500) }); done({ n, ...x, ...(kept?.g ? { g: kept.g } : {}) }); }} keep /><button class="link" onClick={() => setOwn(false)}>Back to search</button></Box>;
  return <Box name="Add food" close={close}><Meals m={m} set={setM} />
    <div class="search"><input type="search" data-first placeholder={st.settings.eat.online ? 'Search foods or type a barcode' : 'Search foods'} aria-label="Search foods" value={q} onInput={(e) => { setQ(e.currentTarget.value); setNote(''); }} /></div>
    {code && (st.settings.eat.online ? <button class="btn solid" onClick={() => void look()}>Look up barcode {code}</button> : <p class="note">Barcodes need Open Food Facts, which you can turn on under Targets.</p>)}{note && <p class="warn" role="status">{note}</p>}
    {q.trim() ? hits.length ? <ul class="finds">{hits.map((f) => <li key={f.id}><button onClick={() => setFood(f)}><span><b>{f.n}</b><small>{f.s && f.g ? `${f.s}: ${big((f.k * f.g) / 100)} kcal, ${Math.round((f.p * f.g) / 100)} g protein` : `100 g: ${big(f.k)} kcal, ${f.p} g protein`}</small></span></button></li>)}</ul> : !code && <p class="note">{list ? 'Nothing matches. Try fewer words, or type the numbers from the label.' : 'Loading foods…'}</p>
      : recent.length > 0 && <><h3>Recent</h3><ul class="finds">{recent.map((x) => <li key={x.id}><button onClick={() => done({ n: x.n, k: x.k, p: x.p, c: x.c, f: x.f, ...(x.b ? { b: x.b } : {}), ...(x.g ? { g: x.g } : {}) })}><span><b>{x.n}</b><small>{x.g ? `${big(x.g)} g, ` : ''}{big(x.k)} kcal, {x.p} g protein</small></span><Icon n="plus" s={18} /></button></li>)}</ul></>}
    <div class="row"><button class="btn" onClick={() => setOwn(true)}>Type the numbers myself</button><button class="btn" onClick={() => setMine(true)}>My foods</button></div></Box>;
}
/** Foods and portions the user made: add, change, remove, or eat one. */
function MyFoods({ pick, back, close }: { pick(f: Food): void; back(): void; close(): void }) {
  const list = useStore().foods.filter(isMine).sort((a, b) => a.n.localeCompare(b.n)), [edit, setEdit] = useState<Food | 'new' | null>(null), old = edit && edit !== 'new' ? edit : undefined;
  const drop = (f: Food) => get().foods.filter((x) => x.id !== f.id);
  if (edit) return <Box name={old ? old.n : 'New food'} close={close}><Numbers key={old?.id ?? 'new'} food={old} keep="always" save={(n, x, kept) => { const f = ownFood(old?.id ?? uid(), n, { ...x, ...(old?.b ? { b: portion(old, old.g ?? 100).b } : {}) }, kept!.s, kept!.g); set({ foods: [f, ...(old ? drop(old) : get().foods)].slice(0, 500) }); setEdit(null); }} /><div class="row"><button class="link" onClick={() => setEdit(null)}>Back to my foods</button>{old && <button class="link" onClick={() => { set({ foods: drop(old) }); setEdit(null); }}>Remove this food</button>}</div></Box>;
  return <Box name="My foods" close={close}>{list.length ? <ul class="finds mine">{list.map((f) => { const m = portion(f, f.g ?? 100); return <li key={f.id}><button onClick={() => pick(f)}><span><b>{f.n}</b><small>{f.s}{f.id[0] === 'm' ? ` (${big(f.g!)} g)` : ''}: {big(m.k)} kcal, {say(m)}</small></span></button><button class="ib" aria-label={`Change ${f.n}`} onClick={() => setEdit(f)}><Icon n="edit" s={18} /></button></li>; })}</ul> : <p class="note">Add foods and meals you eat often, with your own portion, calories and macros. They come first in search.</p>}
    <div class="row"><button class="btn solid" data-first onClick={() => setEdit('new')}>New food</button><button class="link" onClick={back}>Back to search</button></div></Box>;
}
/** How much of a food: servings, grams or ounces. */
function Amount({ f, add }: { f: Food; add(g: number | undefined, m: Macros): void }) {
  /* A food the user typed in has servings but no known weight. */ const loose = f.id[0] === 'a', has = !!(f.s && f.g), [u, setU] = useState<'s' | 'g' | 'oz'>(has ? 's' : 'g'), [v, setV] = useState(has ? '1' : '100'), g = num(v) * (u === 's' ? f.g! : u === 'oz' ? 28.35 : 1), x = g > 0 && g < 20000 ? portion(f, g) : null;
  const to = (n: typeof u) => { const by = n === 's' ? f.g! : n === 'oz' ? 28.35 : 1; if (g > 0) setV(String(Math.round((g / by) * 100) / 100)); setU(n); };
  return <form onSubmit={(e) => { e.preventDefault(); if (x) add(loose ? undefined : Math.round(g * 10) / 10, x); }}><div class="chips" role="radiogroup" aria-label="Measure">{has && <button type="button" role="radio" aria-checked={u === 's'} class={`chip ${u === 's' ? 'on' : ''}`} onClick={() => to('s')}>{f.s} {loose ? '' : `(${big(f.g!)} g)`}</button>}{!loose && <><button type="button" role="radio" aria-checked={u === 'g'} class={`chip ${u === 'g' ? 'on' : ''}`} onClick={() => to('g')}>Grams</button><button type="button" role="radio" aria-checked={u === 'oz'} class={`chip ${u === 'oz' ? 'on' : ''}`} onClick={() => to('oz')}>Ounces</button></>}</div>
    <div class="fields"><label class="field">How many<input data-first type="text" inputMode="decimal" value={v} onFocus={(e) => e.currentTarget.select()} onInput={(e) => setV(e.currentTarget.value)} /></label><button class="btn solid" disabled={!x}>Add</button></div>
    <p class="eaten"><b>{x ? big(x.k) : 0}</b> kcal<small>{x ? say(x) : 'Type an amount'}</small></p></form>;
}
const FIELDS: [keyof Macros, string][] = [['k', 'Calories (kcal)'], ['p', 'Protein (g)'], ['c', 'Carbs (g)'], ['f', 'Fat (g)']];
/** The numbers for one portion. A food that is kept also has a portion name, and a weight when the user knows it. */
function Numbers({ from: ate, food, save, keep: can }: { from?: Ate; food?: Food; save(n: string, m: Macros, kept?: { s: string; g?: number }): void; keep?: boolean | 'always' }) {
  const from: (Macros & { n: string }) | undefined = ate ?? (food && { n: food.n, ...portion(food, food.g ?? 100) }), [s, setS] = useState(food?.s ?? ''), [g, setG] = useState(food?.id[0] === 'm' ? String(food.g) : '');
  const [n, setN] = useState(from?.n ?? ''), [v, setV] = useState<Record<string, string>>(Object.fromEntries(FIELDS.map(([k]) => [k, from ? String(from[k] ?? 0) : '']))), [mine, setMine] = useState(can === 'always'), x = Object.fromEntries(FIELDS.map(([k]) => [k, v[k].trim() ? num(v[k]) : 0])) as unknown as Macros, guess = Math.round(x.p * 4 + x.c * 4 + x.f * 9), k = v.k.trim() ? x.k : guess, bad = Number.isNaN(k + x.p + x.c + x.f) || !k || (mine && !!g.trim() && !(num(g) > 0 && num(g) < 20000 && (k * 100) / num(g) <= 1000));
  return <form onSubmit={(e) => { e.preventDefault(); if (!bad) save(n.trim() || 'Food', { ...x, k: Math.round(k), ...(from?.b ? { b: from.b } : {}) }, mine ? { s: s.trim(), ...(g.trim() ? { g: num(g) } : {}) } : undefined); }}><label class="field">Name<input data-first type="text" maxLength={120} value={n} placeholder="Food" onInput={(e) => setN(e.currentTarget.value)} /></label>
    <div class="fields">{FIELDS.map(([q, t]) => <label class="field" key={q}>{t}<input type="text" inputMode="decimal" value={v[q]} placeholder={q === 'k' && guess > 0 ? String(guess) : '0'} onInput={(e) => setV({ ...v, [q]: e.currentTarget.value })} /></label>)}</div>
    {can === true && <Switch id="keepfood" on={mine} set={setMine} label="Save to my foods" sub="So you can find it in search next time" />}
    {mine && <><p class="note">The numbers above are for one portion. With a weight, you can also log it in grams or ounces.</p><div class="fields"><label class="field">Portion name<input type="text" maxLength={60} value={s} placeholder="1 serving" onInput={(e) => setS(e.currentTarget.value)} /></label><label class="field">Its weight in grams, if you know it<input type="text" inputMode="decimal" value={g} onInput={(e) => setG(e.currentTarget.value)} /></label></div></>}
    <button class="btn solid" disabled={bad}>{from || can === 'always' ? 'Save' : 'Add'}</button></form>;
}
function EditFood({ a, close }: { a: Ate; close(): void }) {
  const [m, setM] = useState(a.m), gone = () => { set({ food: get().food.filter((x) => x.id !== a.id) }); if (!a.src) feed([], [a.id]); close(); };
  if (a.src === 'connect') return <Box name={a.n} close={close}><p>{big(a.k)} kcal, {say(a)}.</p><p class="note">This comes from another app through Health Connect. Change it there.</p></Box>;
  return <Box name={a.n} close={close}><Meals m={m} set={setM} /><Numbers from={a} save={(n, x) => { const next = { ...a, ...x, n, m, ...(x.k !== a.k ? { g: undefined } : {}) }; put([JSON.parse(JSON.stringify(next)) as Ate]); close(); }} /><button class="link" onClick={gone}>Remove</button></Box>;
}

export function FoodSettings({ close }: { close(): void }) {
  const st = useStore(), s = st.settings, e = s.eat, h = s.health, hs = useHealth(), u = s.bodyUnit, p = personOf(st), auto = target(p, e), need = lacks(p), [kg, setKg] = useState(''), num2 = (v: string, lo: number, hi: number) => { const n = parseFloat(v); return n >= lo && n <= hi ? n : undefined; }, putH = (x: Partial<typeof h>) => setSettings({ health: { ...h, ...x } }), inch = h.height ? Math.round(h.height / 2.54) : 0;
  const own = (k: keyof Macros, v: string) => { const n = num2(v, 0, 20000); setEat({ own: { ...(e.own ?? auto ?? { k: 2000, p: 100, c: 250, f: 65 }), [k]: n ?? 0 } }); };
  return <Box name="Food tracking" close={close}><Switch id="eat-on" on={e.on} set={(v) => setEat({ on: v })} label="Track calories and macros" sub="In your journal and summaries. It stays on your devices" />
    {e.on && <><h3>What are you after?</h3><div class="chips" role="radiogroup" aria-label="Aim">{(Object.keys(AIMS) as Aim[]).map((k) => <button key={k} role="radio" aria-checked={e.aim === k} class={`chip ${e.aim === k ? 'on' : ''}`} onClick={() => setEat({ aim: k })}>{AIMS[k]}</button>)}</div>
      <h3>A normal day, without workouts</h3><div class="chips" role="radiogroup" aria-label="Activity">{(Object.keys(MOVES) as Moves[]).map((k) => <button key={k} role="radio" aria-checked={e.moves === k} class={`chip ${e.moves === k ? 'on' : ''}`} onClick={() => setEat({ moves: k })}>{MOVES[k][0]}</button>)}</div>
      <h3>About you</h3><div class="fields">{u === 'lb' ? <><label class="field">Height, feet<input type="number" min="3" max="7" value={inch ? Math.floor(inch / 12) : ''} onChange={(x) => { const n = num2(x.currentTarget.value, 3, 7); if (n) putH({ height: Math.round((n * 12 + (inch % 12)) * 2.54) }); }} /></label><label class="field">Inches<input type="number" min="0" max="11" value={inch ? inch % 12 : ''} onChange={(x) => { const n = num2(x.currentTarget.value, 0, 11); if (n !== undefined && inch) putH({ height: Math.round((Math.floor(inch / 12) * 12 + n) * 2.54) }); }} /></label></> : <label class="field">Height in cm<input type="number" min="90" max="230" value={h.height ?? ''} onChange={(x) => putH({ height: num2(x.currentTarget.value, 90, 230) })} /></label>}
        <label class="field">Age<input type="number" min="8" max="100" value={h.age ?? ''} onChange={(x) => putH({ age: num2(x.currentTarget.value, 8, 100) })} /></label>
        {!p.kg && <label class="field">Weight ({u})<input type="number" value={kg} onInput={(x) => setKg(x.currentTarget.value)} onChange={(x) => { const n = toKg(parseFloat(x.currentTarget.value), u); if (n >= 20 && n <= 400) keep([{ at: new Date().toISOString(), kg: n, src: 'you' }]); }} /></label>}
        <label class="field limb">Sex, for the formula<select value={h.sex ?? ''} onChange={(x) => putH({ sex: (x.currentTarget.value || undefined) as 'm' | 'f' | undefined })}><option value="">In between</option><option value="f">Female</option><option value="m">Male</option></select></label></div>
      <h3>Daily targets</h3>{auto ? <p class="note">Worked out for you: <b>{big(auto.k)} kcal</b>, {say(auto)}. Your body uses about {big(auto.day)} kcal on a normal day.{auto.why === 'young' ? ' Under 18, targets never go below what you use.' : auto.why === 'preg' ? ' During pregnancy and after birth, targets never go below what you use. Breastfeeding needs more, so ask your midwife or doctor.' : ''}</p> : <p class="note">Add your {need.join(' and ')} to have targets worked out, or type your own.</p>}
      <div class="fields">{FIELDS.map(([k, t]) => <label class="field" key={k}>{t}<input type="number" min="0" value={(e.own ?? auto)?.[k] ?? ''} onChange={(x) => own(k, x.currentTarget.value)} /></label>)}</div>{e.own && <button class="link" onClick={() => setEat({ own: undefined })}>{auto ? 'Use the worked out targets' : 'Clear my targets'}</button>}
      <Switch id="eat-plus" on={e.plus} set={(v) => setEat({ plus: v })} label="Add workout calories" sub="Raises that day’s target by an estimate of what the workout used" />
      <Switch id="eat-net" on={e.online} set={(v) => setEat({ online: v })} label="Look up barcodes online" sub="Sends the barcode you type to Open Food Facts, a free and open database. Nothing else is sent" />
      {canHealth && hs.connect === 'ok' ? <><Switch id="eat-hc" on={!!h.meals && hs.canMeals} set={(v) => { putH({ meals: v }); if (v) pullMeals(true); }} label="Read meals from Health Connect" sub="From MyFitnessPal, and any other food app that shares there" />{h.meals && <p class="note">In MyFitnessPal, turn on Health Connect under More, Apps and Devices. Log each meal in one app only, or it counts twice.</p>}</> : <p class="note">Meals from MyFitnessPal come in through Health Connect in the Android app. You can also import a food diary file under Your data in Settings.</p>}
      <div class="safety"><p>Targets are estimates for healthy adults, not a diet plan. Ask a doctor or dietitian first if you are pregnant, breastfeeding, under 18, live with diabetes, kidney disease or another condition, or have had an eating disorder. If counting makes you anxious, turn this off.</p></div></>}
    <button class="btn solid" data-first onClick={close}>Done</button></Box>;
}

