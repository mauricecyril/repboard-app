import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { addHistory, matchMove, minutesOf, readSetsCsv, readTrack, strongCsv, tcx } from '../src/engine/bring.ts';
import { ABLE } from '../src/engine/able.ts';
import { foodCsv } from '../src/engine/export.ts';
import { addAte, burned, dayOf, EAT, findFoods, fromProduct, ownFood, portion, readFoods, readAte, readFoodCsv, target, total, unpackFoods } from '../src/engine/food.ts';
import type { Entry } from '../src/engine/log.ts';
import { bringIn } from '../src/health.ts';
import { get, set } from '../src/store.ts';

const foods = unpackFoods(readFileSync('src/data/foods.txt', 'utf8')), me = { kg: 80, cm: 180, age: 30, sex: 'm' as const };
describe('food', () => {
  it('has sound numbers for every food', () => {
    expect(foods.length).toBeGreaterThan(4000);
    for (const f of foods) { expect(Number.isFinite(f.k + f.p + f.c + f.f), f.n).toBe(true); expect(f.k, f.n).toBeLessThanOrEqual(905); expect(f.p + f.c + f.f, f.n).toBeLessThan(103); }
  });
  it('finds everyday foods first', () => {
    const top = (q: string) => findFoods(foods, q, 5).map((f) => f.n).join(' | '); for (const [q, want] of [['banana', 'Banana'], ['egg', 'Egg'], ['chicken breast', 'Chicken breast, cooked'], ['rice', 'Rice, white'], ['oatmeal', 'Oatmeal'], ['milk', 'Milk,'], ['apple', 'Apple'], ['bread', 'Bread, white'], ['olive oil', 'Olive oil'], ['black beans', 'Black beans'], ['tomatoes', 'Tomato']]) expect(top(q).startsWith(want), `${q}: ${top(q)}`).toBe(true); /*, 'egg', 'chicken breast', 'rice', 'oatmeal', 'milk', 'apple', 'salmon', 'peanut butter', 'bread', 'potato', 'coffee', 'olive oil', 'cheddar', 'black beans', 'greek yogurt'].map((q) => `${q}: ${top(q)}`).join('\n')); */
    expect(findFoods(foods, 'zzz')).toEqual([]); expect(findFoods(foods, ' ')).toEqual([]);
  });
  it('sums portions', () => { const f = { id: 'x', n: 'X', k: 200, p: 10, c: 20, f: 5 }; expect(portion(f, 150)).toEqual({ k: 300, p: 15, c: 30, f: 7.5 }); expect(total([portion(f, 100), portion(f, 50)])).toEqual({ k: 300, p: 15, c: 30, f: 7.5, b: 0 }); });
  it('works out targets, and never a deficit for some bodies', () => {
    const keep = target(me, EAT)!; expect(keep.rest).toBe(1780); expect(keep.day).toBe(2450); expect(keep.k).toBe(2450); expect(Math.abs(keep.p * 4 + keep.c * 4 + keep.f * 9 - keep.k)).toBeLessThan(60);
    const lose = target(me, { ...EAT, aim: 'lose' })!; expect(lose.k).toBeLessThan(keep.k); expect(lose.k).toBeGreaterThanOrEqual(lose.rest); expect(lose.p).toBeGreaterThan(keep.p); expect(target(me, { ...EAT, aim: 'gain' })!.k).toBeGreaterThan(keep.k);
    for (const p of [{ ...me, age: 15 }, { ...me, able: { ...ABLE, preg: 2 as const } }, { ...me, kg: 55 }]) { const t = target(p, { ...EAT, aim: 'lose' })!; expect(t.k).toBe(target(p, EAT)!.k); expect(t.aim).toBe('keep'); }
    expect(target({ ...me, able: { ...ABLE, preg: 3 } }, EAT)!.day - keep.day).toBeGreaterThan(440); expect(target({ kg: 80 }, EAT)).toBeUndefined(); expect(target({ ...me, kg: 60, moves: 'sit' } as never, { ...EAT, aim: 'lose', moves: 'sit' })!.k).toBeGreaterThanOrEqual(1580);
  });
  it('estimates workouts', () => { const e = { focus: 'hiit' as const, minutes: 30 }; expect(burned(e, 80)).toEqual({ all: 280, extra: 240 }); expect(burned({ ...e, ill: 'ill' }, 80)!.all).toBeLessThan(280); expect(burned(e, 80, true)!.all).toBe(112); expect(burned(e)).toBeUndefined(); });
  it('drops broken entries', () => { expect(readAte([{ id: 'a', d: '2026-01-01', k: 10 }, { id: 'b', d: 'x', k: 1 }, { d: '2026-01-01', k: 1 }, { id: 'c', d: '2026-01-01', k: -1 }, null, 3])).toEqual([{ id: 'a', d: '2026-01-01', m: 3, n: 'Food', k: 10, p: 0, c: 0, f: 0 }]); });
  it('reads a product', () => { expect(fromProduct({ product_name: 'Oats', brands: 'Acme, B', nutriments: { 'energy-kcal_100g': 370, proteins_100g: 13.04, carbohydrates_100g: '60', fat_100g: 7 }, serving_size: '40 g', serving_quantity: '40' }, '123')).toEqual({ id: 'off-123', n: 'Oats, Acme', k: 370, p: 13, c: 60, f: 7, s: '40 g', g: 40 }); expect(fromProduct({ nutriments: { energy_100g: 418.4 } }, '1')!.k).toBe(100); expect(fromProduct({}, '1')).toBeUndefined(); expect(fromProduct(undefined, '1')).toBeUndefined(); });
  it('reads food diaries, and its own file again', () => {
    const l = readFoodCsv('Date,Meal,Calories,Fat (g),Saturated Fat,Carbohydrates (g),Fiber,Protein (g)\n2026-12-01,Breakfast,"1,200",10,3,20,4,30\n2026-12-01,Snacks,100,1,0,2,0,3\n'); expect(l.map((x) => [x.d, x.m, x.n, x.k, x.p, x.c, x.f, x.b])).toEqual([['2026-12-01', 0, 'Breakfast', 1200, 30, 20, 10, 4], ['2026-12-01', 3, 'Snacks', 100, 3, 2, 1, undefined]]);
    expect(addAte(l, l)).toHaveLength(2); expect(readFoodCsv('Datum;Lebensmittel;kJ;Protein\n31.12.2026;Brot;418,4;3,5')[0]).toMatchObject({ d: '2026-12-31', n: 'Brot', k: 100, p: 3.5 });
    const own = readAte([{ id: 'q', d: '2026-12-02', m: 1, n: 'Rice, "white"', g: 150, k: 195, p: 4, c: 42, f: 0.4 }]); expect(readFoodCsv(foodCsv(own))[0]).toMatchObject({ d: '2026-12-02', m: 1, n: 'Rice, "white"', g: 150, k: 195, c: 42 });
    expect([dayOf('12/31/2026'), dayOf('31/12/2026', false), dayOf('5/6/2026', true), dayOf('5/6/2026', false), dayOf('nope'), dayOf('2026-13-01')]).toEqual(['2026-12-31', '2026-12-31', '2026-05-06', '2026-06-05', undefined, undefined]);
  });
});
describe('files from other apps', () => {
  const strong = 'Date,Workout Name,Duration,Exercise Name,Set Order,Weight,Reps,Distance,Seconds,Notes,Workout Notes,RPE\n2026-05-11 18:30:00,Upper A,1h 2m,Bench Press (Barbell),1,185,8,0,0,,Felt strong,8\n2026-05-11 18:30:00,Upper A,1h 2m,Bench Press (Barbell),2,185,7,0,0,,Felt strong,8\n2026-05-11 18:30:00,Upper A,1h 2m,Some Odd Machine,1,70,10,0,0,,Felt strong,7\n2026-05-13 07:00:00,Core,20m,Plank,1,0,0,0,60,,,\n';
  it('reads strength logs', () => {
    const { list, unknown } = readSetsCsv(strong, 'lb'); expect(unknown).toEqual(['Some Odd Machine']); expect(list.map((e) => [e.title, e.minutes, e.focus])).toEqual([['Core', 20, 'abs'], ['Upper A', 62, 'strength']]);
    expect(list[1].log).toEqual([{ id: 'bb-bench', sets: [{ r: 8, v: 185, u: 'lb' }, { r: 7, v: 185, u: 'lb' }] }]); expect(list[1].notes).toBe('Felt strong\nAlso: Some Odd Machine'); expect(list[0].log![0].sets).toEqual([{ s: 60 }]);
    const hevy = readSetsCsv('"title","start_time","end_time","description","exercise_title","superset_id","exercise_notes","set_index","set_type","weight_kg","reps","distance_km","duration_seconds","rpe"\n"Legs","28 Mar 2026, 17:29","28 Mar 2026, 18:29","","Squat (Barbell)",,"",0,"normal",100,5,,,\n', 'lb').list; expect(hevy[0]).toMatchObject({ title: 'Legs', minutes: 60, log: [{ id: 'bb-squat', sets: [{ r: 5, v: 100, u: 'kg' }] }] });
    expect(readSetsCsv('Date,Exercise,Category,Weight,Weight Unit,Reps,Distance,Distance Unit,Time\n2026-01-02,Pull Ups,Back,10,kgs,6,,,\n', 'lb').list[0].log).toEqual([{ id: 'pull-up', sets: [{ r: 6, v: 10, u: 'kg' }] }]);
  });
  it('knows common names', () => { for (const [a, b] of [['Push-ups', 'pushup'], ['Pull Up', 'pull-up'], ['Bicep Curl (Dumbbell)', 'curl'], ['Lateral Raise (Dumbbell)', 'lateral-raise'], ['Goblet Squat', 'goblet-squat'], ['Hammer Curl (Dumbbell)', 'hammer-curl']]) expect(matchMove(a), a).toBe(b); expect(matchMove('Zercher thing')).toBeUndefined(); expect([minutesOf('1h 5m'), minutesOf('01:05:00'), minutesOf('90'), minutesOf('45m'), minutesOf('x')]).toEqual([65, 65, 1.5, 45, undefined]); });
  const e: Entry = { at: '2026-12-01T18:30:00.000Z', title: 'A & B', focus: 'strength', minutes: 30, ex: ['curl'], lifts: {}, log: [{ id: 'curl', sets: [{ r: 10, v: 20, u: 'lb' }] }], heart: { avg: 120, max: 150, z: [0, 0, 0, 0, 0], src: 'live' } };
  it('writes files it can read back', () => {
    const s = readSetsCsv(strongCsv([e], 'kg'), 'kg').list[0]; expect(s).toMatchObject({ at: e.at, title: e.title, minutes: 30, log: [{ id: 'curl', sets: [{ r: 10, v: 9.07, u: 'kg' }] }] });
    const t = readTrack(tcx([e], 80), 'kg')[0]; expect(t).toMatchObject({ at: e.at, minutes: 30 }); expect(tcx([e], 80)).toContain('<Calories>200</Calories>'); expect(tcx([e])).toContain('A &amp; B');
  });
  it('reads runs from GPX', () => {
    const pt = (i: number) => `<trkpt lat="${43 + i * 0.001}" lon="-79"><time>2026-06-01T10:0${i}:00Z</time><extensions><gpxtpx:TrackPointExtension><gpxtpx:hr>${120 + i}</gpxtpx:hr></gpxtpx:TrackPointExtension></extensions></trkpt>`, l = readTrack(`<?xml version="1.0"?><gpx version="1.1"><trk><name>Morning run</name><type>running</type><trkseg>${[0, 1, 2, 3, 4, 5].map(pt).join('')}</trkseg></trk></gpx>`, 'kg');
    expect(l).toHaveLength(1); expect(l[0]).toMatchObject({ at: '2026-06-01T10:05:00.000Z', title: 'Morning run', focus: 'cardio', minutes: 5, notes: '0.56 km' }); expect(l[0].heart!.max).toBe(125); expect(readTrack('<gpx></gpx>', 'kg')).toEqual([]);
  });
  it('adds nothing twice', () => { const at = (iso: string, m: number, t = 'W'): Entry => ({ at: iso, title: t, focus: 'cardio', minutes: m, ex: [], lifts: {} }); expect(addHistory([e], [e]).n).toBe(0); expect(addHistory([e], [at('2026-12-01T18:34:00.000Z', 36, 'Watch')]).n).toBe(0); expect(addHistory([e], [at('2026-12-01T19:30:00.000Z', 30)]).n).toBe(1); });
  it('tells files apart', async () => {
    const was = get(); set({ history: [], food: [], body: [] });
    expect(await bringIn('a.csv', strong)).toMatch(/^Added 2 workouts\. 1 move /); expect(await bringIn('a.csv', strong)).toMatch(/already have/); expect(await bringIn('b.csv', 'date,weight,calories\n2026-01-01,80,1800')).toBe('Added 1 weigh-in.'); expect(await bringIn('c.csv', 'date,food,calories\n2026-01-01,Soup,200')).toBe('Added 1 food entry.'); expect(get().settings.eat.on).toBe(true); expect(await bringIn('d.csv', 'a,b\n1,2')).toMatch(/Nothing was found/); expect(await bringIn('e.json', '{"x":1}')).toMatch(/cannot read/); set({ ...was });
  });
});

describe('foods the user makes', () => {
  it('keep their portion, with or without a weight', () => {
    const bowl = ownFood('a1', 'My chili', { k: 420, p: 32, c: 38, f: 14 }, '1 bowl', 350), shake = ownFood('a2', 'Mass shake', { k: 1200, p: 60, c: 180, f: 25 }, '');
    expect(readFoods([bowl, shake])).toEqual([bowl, shake]); expect(portion(bowl, 350)).toMatchObject({ k: 420, p: 32, c: 38, f: 14 }); expect(portion(bowl, 175).k).toBe(210); expect(portion(shake, 100).k).toBe(1200); expect(shake.s).toBe('1 serving');
    expect(ownFood(bowl.id, 'My chili', { k: 400, p: 30, c: 38, f: 14 }, '1 bowl', 350).id).toBe(bowl.id); expect(findFoods([bowl, { id: 'u1', n: 'Chili', k: 100, p: 5, c: 10, f: 4 }], 'chili')[0].id).toBe(bowl.id);
  });
});
