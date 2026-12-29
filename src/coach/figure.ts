import { packAble, plain, unpackAble, type Able } from '../engine/able.ts';
// Who the coach is and how they are drawn. A figure travels as one short text, so a phone, a TV and a Roku show the same person.
export const STYLES = { studio: 'Studio', real: 'Realistic', cartoon: '3D cartoon', comic: 'Comic book', water: 'Watercolor', pencil: 'Pencil drawing', ink: 'Ink drawing', sketch: 'Sketch', wire: 'Wireframe', classic: 'Classic' } as const;
export type Style = keyof typeof STYLES;
export const BUILDS = ['Lean', 'Athletic', 'Strong'] as const;
export const SKINS = ['#ecc3a7', '#dda983', '#cf9466', '#a86b43', '#7a4a2d', '#4f2f1f'] as const;
export const HAIRS = { bald: 'Bald', buzz: 'Buzz cut', short: 'Short', curls: 'Short curls', afro: 'Afro', knot: 'Top knot', bun: 'Bun', tail: 'Ponytail', curlytail: 'Curly ponytail', long: 'Long and straight', waves: 'Long waves', ringlets: 'Long curls', bob: 'Bob', curlybob: 'Curly bob', braid: 'Braid' } as const;
export type Hair = keyof typeof HAIRS;
export const HAIR_COLORS = ['#17130f', '#3a2417', '#6d4425', '#a5552a', '#c99a55', '#a9a9ab'] as const;
export const OUTFITS = { tank: 'Tank and shorts', tee: 'T-shirt and shorts', fit: 'Compression set', long: 'Long sleeves and leggings', bra: 'Sports bra and leggings', set: 'Tank and leggings' } as const;
export type Outfit = keyof typeof OUTFITS;
/** Top, bottom and accent. */
export const COLORS = [['#31363e', '#1d2025', '#e8e8e6'], ['#1f3f78', '#141b2b', '#9fc4ff'], ['#8f2433', '#24171b', '#ffb3a8'], ['#1d6a5c', '#13241f', '#a7f0d6'], ['#6a4a94', '#1f1a2a', '#dcc5ff'], ['#e9e7e2', '#3c424b', '#2f6fe4']] as const;
export const COLOR_NAMES = ['Charcoal', 'Navy', 'Burgundy', 'Teal', 'Violet', 'White'] as const;
/** The color of working muscles. */
export const GLOWS = { red: '#ff4b1f', yellow: '#ffcf1a', green: '#35d07f', blue: '#3f9bff' } as const;
export type Glow = keyof typeof GLOWS;
export type Sex = 'm' | 'f';
export interface Look { build: number; skin: number; hair: Hair; tone: number; outfit: Outfit; color: number }
export interface Spec extends Look { sex: Sex; style: Style; glow: Glow; /** A body like the user's, when they set one. */ able?: Able }
export const LOOKS: { name: string; sex: Sex; look: Look }[] = [
  { name: 'Maya', sex: 'f', look: { build: 1, skin: 2, hair: 'tail', tone: 1, outfit: 'set', color: 3 } }, { name: 'Ingrid', sex: 'f', look: { build: 1, skin: 0, hair: 'long', tone: 4, outfit: 'bra', color: 1 } }, { name: 'Zola', sex: 'f', look: { build: 2, skin: 4, hair: 'ringlets', tone: 0, outfit: 'bra', color: 4 } }, { name: 'Mei', sex: 'f', look: { build: 0, skin: 1, hair: 'bob', tone: 0, outfit: 'tee', color: 5 } }, { name: 'Ruth', sex: 'f', look: { build: 0, skin: 1, hair: 'bun', tone: 5, outfit: 'long', color: 2 } },
  { name: 'Sofia', sex: 'f', look: { build: 0, skin: 3, hair: 'waves', tone: 1, outfit: 'bra', color: 2 } }, { name: 'Amara', sex: 'f', look: { build: 1, skin: 5, hair: 'afro', tone: 0, outfit: 'set', color: 4 } }, { name: 'Nora', sex: 'f', look: { build: 0, skin: 0, hair: 'curlybob', tone: 3, outfit: 'set', color: 0 } }, { name: 'Lena', sex: 'f', look: { build: 1, skin: 1, hair: 'braid', tone: 2, outfit: 'bra', color: 3 } }, { name: 'Camila', sex: 'f', look: { build: 1, skin: 2, hair: 'curlytail', tone: 2, outfit: 'bra', color: 5 } },
  { name: 'Leo', sex: 'm', look: { build: 1, skin: 2, hair: 'short', tone: 1, outfit: 'tee', color: 1 } }, { name: 'Kofi', sex: 'm', look: { build: 2, skin: 5, hair: 'buzz', tone: 0, outfit: 'tank', color: 2 } }, { name: 'Erik', sex: 'm', look: { build: 1, skin: 0, hair: 'knot', tone: 4, outfit: 'fit', color: 0 } }, { name: 'Ravi', sex: 'm', look: { build: 0, skin: 3, hair: 'curls', tone: 0, outfit: 'tee', color: 3 } }, { name: 'Sam', sex: 'm', look: { build: 1, skin: 1, hair: 'bald', tone: 5, outfit: 'long', color: 5 } },
];
export const FIRST: Record<Sex, Look> = { f: LOOKS[0].look, m: LOOKS.find((l) => l.sex === 'm')!.look };
export type Figure = string;
const at = (v: string | undefined, n: number, or: number) => { const i = Number(v); return v && Number.isInteger(i) && i >= 0 && i < n ? i : or; }, key = <T extends string>(v: string | undefined, o: Record<T, unknown>, or: T): T => (v !== undefined && Object.prototype.hasOwnProperty.call(o, v) ? (v as T) : or);
export const encode = (s: Spec): Figure => [s.sex, s.build, s.skin, s.hair, s.tone, s.outfit, s.color, s.style, s.glow, ...(s.able && !plain(s.able) ? [packAble(s.able)] : [])].join('.');
/** Reads a figure from another device too, so anything unknown falls back. Older versions send only m or f. */
export function decode(t: unknown): Spec {
  const p = typeof t === 'string' ? t.slice(0, 100).split('.') : [], able = unpackAble(p[9]), sex: Sex = p[0] === 'f' || able.preg ? 'f' : 'm', d = p[0] === sex ? FIRST[sex] : FIRST.f;
  return { sex, build: at(p[1], BUILDS.length, d.build), skin: at(p[2], SKINS.length, d.skin), hair: key(p[3], HAIRS, d.hair), tone: at(p[4], HAIR_COLORS.length, d.tone), outfit: key(p[5], OUTFITS, d.outfit), color: at(p[6], COLORS.length, d.color), style: key(p[7], STYLES, 'studio'), glow: key(p[8], GLOWS, 'red'), ...(plain(able) ? {} : { able }) };
}
export type CoachPref = Sex | 'random';
export interface Cast { coach: CoachPref; /** The look of each coach. */ looks: Record<Sex, Look>; /** A different ready-made look for each workout. */ mix: boolean; style: Style; glow: Glow; able?: Able }
export const CAST: Cast = { coach: 'random', looks: FIRST, mix: false, style: 'studio', glow: 'red' };
const hash = (k: string | number) => { let h = 2166136261; for (const c of String(k)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h ^ (h >>> 15); };
/** During pregnancy and after birth the coach is always a woman, whatever was chosen before. */
export const sexOf = (c: Pick<Cast, 'coach' | 'able'>): CoachPref => (c.able?.preg ? 'f' : c.coach);
/** Random picks by key, so a workout keeps one coach throughout and the phone and TV agree. */
export function figureFor(c: Cast, k: string | number): Figure {
  const h = hash(k), own = sexOf(c), sex: Sex = own !== 'random' ? own : (Math.imul(h, 2246822519) >>> 13) & 1 ? 'f' : 'm', all = LOOKS.filter((l) => l.sex === sex);
  return encode({ sex, ...(c.mix ? all[(Math.imul(h, 3266489917) >>> 11) % all.length].look : c.looks[sex]), style: c.style, glow: c.glow, able: c.able });
}
