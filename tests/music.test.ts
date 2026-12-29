import { describe, expect, it } from 'vitest';
import { bar, feel, MOODS, MUSIC, placeOf, readMusic, type Mood } from '../src/engine/music.ts';
import { forTv, readToTv } from '../src/tv/protocol.ts';
import { googleEvent, icsOne } from '../src/engine/export.ts';
import type { Workout } from '../src/engine/generate.ts';

describe('music', () => {
  it('writes sane notes for every style, and never the same eight bars over and over', () => {
    for (const m of Object.keys(MOODS) as Mood[]) {
      const parts = new Set<string>();
      for (let p = 0; p < 12; p++) { const l = Array.from({ length: 8 }, (_, i) => bar(m, p * 8 + i, 5)).flat(); parts.add(JSON.stringify(l)); for (const n of l) { expect(n.at).toBeGreaterThanOrEqual(0); expect(n.at).toBeLessThan(4.2); expect(n.f).toBeGreaterThan(25); expect(n.f).toBeLessThan(5000); expect(n.g).toBeGreaterThan(0); expect(n.g).toBeLessThanOrEqual(1); expect(n.len).toBeGreaterThan(0); } }
      expect(parts.size, m).toBe(12); expect(bar(m, 3, 9)).toEqual(bar(m, 3, 9)); expect(bar(m, 0, 5, 0.3).length).toBeLessThanOrEqual(bar(m, 0, 5, 1).length);
    }
  });
  it('follows the workout, and a chosen style stays', () => {
    const w = { focus: 'hiit', blocks: [{ kind: 'warm' }, { kind: 'main' }, { kind: 'cool' }] } as unknown as Workout, s = (block: number, kind: 'warm' | 'work' | 'rest' | 'cool') => ({ block, kind, sec: 30 });
    expect([s(0, 'warm'), s(1, 'work'), s(2, 'cool')].map((x) => feel(MUSIC, w, x).mood)).toEqual(['urban', 'high', 'stretch']); expect(feel(MUSIC, w, s(1, 'rest')).force).toBeLessThan(0.5); expect(feel({ ...MUSIC, mood: 'chill' }, w, s(1, 'work')).mood).toBe('chill');
  });
  it('is off by default and only keeps links to music apps', () => {
    expect(readMusic(undefined)).toEqual(MUSIC); expect(MUSIC.from).toBe('off'); expect(placeOf('https://open.spotify.com/playlist/1')).toBe('Spotify'); expect(placeOf('https://music.youtube.com/playlist?list=1')).toBe('YouTube Music');
    for (const u of ['http://open.spotify.com/x', 'javascript:alert(1)', 'https://open.spotify.com.evil.example/x', 'https://notyoutube.com/x', 'https://me@youtube.com/']) expect(placeOf(u), u).toBeNull();
    expect(readMusic({ from: 'x', volume: 9, lists: [{ url: 'https://evil.example', name: 'a' }, { url: 'https://youtu.be/1', name: '' }] })).toEqual({ ...MUSIC, lists: [{ url: 'https://youtu.be/1', name: 'YouTube' }] });
  });
  it('keeps playlist links and songs off the TV', () => { const m = { ...MUSIC, from: 'app' as const, lists: [{ name: 'a', url: 'https://youtu.be/1' }] }; expect(forTv(m)).toEqual(MUSIC); expect(readToTv(JSON.stringify({ t: 'music', m }))).toEqual({ t: 'music', m: MUSIC }); });
});
describe('one workout in a calendar', () => {
  it('has a start, an end and an alarm', () => { const c = icsOne('a', 'Legs, now', 'x', '2026-12-31', 1425, 30, 15); expect(c).toContain('DTSTART:20261231T234500'); expect(c).toContain('DTEND:20270101T001500'); expect(c).toContain('TRIGGER:-PT15M'); expect(c).toContain('SUMMARY:Legs\\, now'); expect(googleEvent('Legs & arms', 'x', '2026-12-31', 1080, 30)).toContain('dates=20261231T180000%2F20261231T183000'); });
});
