// Dresses and draws one body: skin, clothes, shoes, hair and face, in one of five styles. All styles share the skeleton, so every move works with each.
import { BackSide, BufferGeometry, Color, DataTexture, DoubleSide, Group, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, MeshToonMaterial, NearestFilter, RedFormat, Skeleton, SkinnedMesh, Vector2, Vector3, Vector4, type Material } from 'three';
import { makeBody, type Body } from './body.ts';
import { COLORS, GLOWS, HAIR_COLORS, SKINS, type Outfit, type Spec, type Style } from './figure.ts';
import { classicMaterial, makeClassic } from './classic.ts';
import { measure, type Shape } from './touch.ts';
import { makeHair } from './hair.ts';
import type { Muscle } from '../data/exercises.ts';

/** Sleeve length along the arm, hem and leg heights, neckline depth. A sleeve below 0 means bare shoulders. */
const CUT: Record<Outfit, { sleeve: number; hem: number; leg: number; neck: number; waist: number; loose: number; flare: number }> = {
  tank: { sleeve: -1, hem: 0.96, leg: 0.64, neck: 0.07, waist: 1.03, loose: 0.009, flare: 0.016 }, tee: { sleeve: 0.155, hem: 0.95, leg: 0.63, neck: 0.03, waist: 1.03, loose: 0.011, flare: 0.016 }, fit: { sleeve: 0.13, hem: 1.0, leg: 0.6, neck: 0.03, waist: 1.03, loose: 0.0035, flare: 0.0035 },
  long: { sleeve: 0.5, hem: 0.99, leg: 0.15, neck: 0.02, waist: 1.04, loose: 0.004, flare: 0.0035 }, bra: { sleeve: -1, hem: 1.19, leg: 0.15, neck: 0.075, waist: 1.06, loose: 0.0035, flare: 0.0035 }, set: { sleeve: -1, hem: 0.985, leg: 0.15, neck: 0.075, waist: 1.05, loose: 0.0045, flare: 0.0035 },
};
const COMMON = `
uniform vec3 uSkin, uTop, uBottom, uAccent, uHair, uHot, uEye; uniform vec4 uCut, uFit; uniform float uToon, uPart, uWide, uFem; varying vec3 vRest; varying float vHeat, vPart, vNoise; varying vec4 vTint;
float armOf(vec3 p) { return step(0.17 + max(0.0, 1.36 - p.y) * 0.75, abs(p.x)); }
float alongOf(vec3 p) { return (abs(p.x) - 0.185 + 1.42 - p.y) * 0.7071; }
// 1 where the top covers, 2 where the shorts or leggings do, 0 on bare skin.
float wearOf(vec3 p) {
  float ax = abs(p.x), arm = armOf(p), al = alongOf(p);
  if (arm < 0.5 && p.y < uFit.x && p.y > uCut.z) return p.y > uCut.y && uFit.w > 0.0 && p.y > uFit.x - 0.03 ? 1.0 : 2.0;
  // The neckline is an oval seen from above: high at the back, lower in front, and wider for straps.
  float bare = uCut.x < 0.0 ? 1.0 : 0.0, line = 1.462 + 0.012 * bare - (p.z > 0.0 ? uCut.w : 0.016) * smoothstep(p.z > 0.0 ? 0.105 : 0.12, 0.0, ax) + smoothstep(0.06, 0.105, ax) * 0.06;
  if (p.y > line && ax < 0.088 + 0.037 * (1.0 - bare)) return 0.0;
  if (p.y > 1.52) return 0.0;
  if (uCut.x < 0.0) {
    float edge = 0.133 + max(0.0, 1.38 - p.y) * (p.z < 0.0 ? 0.12 : 0.36); if (p.z < 0.0) edge -= 0.03 * smoothstep(1.3, 1.36, p.y) * (1.0 - smoothstep(1.4, 1.46, p.y));
    if (p.z > 0.0 && length(vec2(ax / 0.088, max(0.0, 1.462 - p.y) / 0.098)) < 1.0) return 0.0;
    return p.y > uCut.y && arm < 0.5 && (ax < edge || p.y < 1.26) ? 1.0 : 0.0; }
  if (arm > 0.5 || (al > 0.02 && ax > 0.17)) return al < uCut.x ? 1.0 : 0.0; return p.y > uCut.y ? 1.0 : 0.0; }
float hairLine(vec3 p) { float ax = abs(p.x), t = max(0.0, ax - 0.02); return p.y - (p.z > 0.02 ? mix(1.702, 1.737 - 0.009 * uFem - 11.0 * t * t, smoothstep(0.02, 0.05, p.z)) - 0.03 * uFem * smoothstep(0.058, 0.072, ax) * (1.0 - smoothstep(0.045, 0.07, p.z)) : p.z > -0.02 ? 1.702 : max(1.585, 1.702 + (p.z + 0.02) * 2.7)); }`;
const VERT_HEAD = `attribute float heat, part; attribute vec3 fist, fistN; attribute vec4 tint; uniform vec2 uGrip; uniform float uPuff;\n${COMMON}`;
const swell = `
  if (uToon > 0.0 && transformed.y > 1.46) { float k = smoothstep(1.47, 1.56, transformed.y); vec3 c = vec3(0.0, 1.6, 0.02); vec3 q = transformed; q.x = abs(q.x); vec3 d = q - uEye; float g = exp(-dot(d, d) / 0.0011) * smoothstep(0.004, 0.018, q.x); q += vec3(d.xy, 0.0) * g * 0.42 * uToon; q.x *= sign(transformed.x + 1e-6); transformed = c + (q - c) * (1.0 + 0.13 * uToon * k); }`;
interface Uni { [k: string]: { value: unknown } }
type Kind = 'body' | 'cloth' | 'hair' | 'line';
/** What the drawn styles share: how light falls (lum), how dark the color is (dark), and lines for the face and the hair (mark). */
const marks = (kind: Kind) => `
      vec3 W3 = vec3(0.3, 0.59, 0.11), P3 = vRest, own = pow(diffuseColor.rgb, vec3(0.4545)); float hots = ${kind === 'hair' ? '0.0' : 'hot'}, lum = clamp(dot(outgoingLight, W3) / max(0.05, dot(diffuseColor.rgb, W3)) * 0.62, 0.0, 1.2), dark = 1.0 - dot(own, W3), mark = 0.0, head = smoothstep(1.5, 1.56, P3.y);
      vec2 px = gl_FragCoord.xy / uPart; float grain = fract(sin(dot(floor(px * 1.3), vec2(12.9898, 78.233))) * 43758.5453);
      ${kind === 'hair' ? 'mark = smoothstep(0.35, 0.95, sin(atan(P3.x, P3.z + 0.02) * 46.0 + P3.y * 18.0)) * 0.75;' : kind === 'body' ? 'if (vPart > 0.5 && vPart < 1.5) mark = smoothstep(0.25, 0.6, dark); else if (vPart < 0.5) mark = head * smoothstep(0.2, 0.62, 1.0 - dot(diffuseColor.rgb, W3) / dot(uSkin, W3));' : ''}
      bool skin = ${kind === 'body' ? 'vPart < 1.5 && wearOf(P3) < 0.5' : 'false'}; vec3 paper = vec3(0.965, 0.95, 0.915), out3 = paper;
      float edge = 1.0 - clamp(dot(normalize(vViewPosition), normal), 0.0, 1.0);`;
/** The drawn styles: the width and color of the outline, and how the inside is filled. Colors here are as seen on screen. */
const DRAWN: Partial<Record<Style, { line: number; color: number; paint: string }>> = {
  sketch: { line: 0.0036, color: 0x23252b, paint: `
      // Pencil hatching gets denser as the light falls off. The face stays clear, so its features read.
      float wob = sin(px.y * 0.045 + P3.y * 30.0) * 1.1, a = abs(fract((px.x + px.y + wob) / 6.5) - 0.5), b = abs(fract((px.x - px.y + wob) / 6.5) - 0.5), k = abs(fract((px.x * 0.4 + px.y + wob) / 4.5) - 0.5), l2 = lum + (skin ? 0.12 + 0.2 * head : 0.05);
      float ink = smoothstep(0.52, 0.34, l2) * smoothstep(0.2, 0.1, a) * 0.8; ink = max(ink, smoothstep(0.34, 0.18, l2) * smoothstep(0.2, 0.1, b) * 0.8); if (!skin) ink = max(ink, smoothstep(0.45, 0.75, dark) * smoothstep(0.32, 0.2, k) * 0.72);
      ink = max(ink, mark); out3 = mix(mix(paper, uHot, hots * 0.72), mix(vec3(0.16, 0.17, 0.2), uHot * 0.45, hots), ink * 0.88); outgoingLight = pow(out3, vec3(2.2));` },
  pencil: { line: 0.0026, color: 0x3a3a3e, paint: `
      // Soft graphite: one gray for the color and one for the shade, with fine strokes and the grain of the paper.
      float stroke = sin((px.x * 0.8 + px.y) * 1.5 + sin(px.y * 0.06) * 2.0) * 0.5 + 0.5, shade = smoothstep(0.75, 0.15, lum) * 0.42 + (skin ? dark * 0.22 : 0.06 + dark * 0.62) + edge * edge * 0.16;
      shade = clamp(shade * (0.86 + 0.2 * stroke) + (grain - 0.5) * 0.09, 0.0, 0.86); shade = max(shade, mark * 0.84); out3 = mix(paper, vec3(0.17, 0.17, 0.19), shade); out3 = mix(out3, uHot * (1.0 - shade * 0.45), hots * (0.62 + 0.2 * stroke)); outgoingLight = pow(out3, vec3(2.2));` },
  ink: { line: 0.0046, color: 0x08090b, paint: `
      // Brush and ink: white paper, black shadows, and black for dark cloth and hair with a band of light on it.
      float l2 = lum + 0.05 * vNoise, black = skin ? smoothstep(0.235, 0.215, l2 + head * 0.1) : 0.0; if (!skin) black = dark > 0.52 ? 1.0 - 0.9 * smoothstep(0.6, 0.63, l2 + mark * 0.12) : smoothstep(0.3, 0.27, l2);
      black = max(black, ${'mark'} * step(dark, 0.52)); if (skin) black = max(black, smoothstep(0.25, 0.6, mark)); out3 = mix(vec3(0.985), vec3(0.03, 0.03, 0.04), black); out3 = mix(out3, uHot, hots * (black > 0.5 ? 0.78 : 0.9)); outgoingLight = pow(out3, vec3(2.2));` },
  comic: { line: 0.0044, color: 0x120c10, paint: `
      // Printed color: flat inks, and rows of dots where it gets darker.
      vec3 flat3 = pow(own, vec3(0.86)); float g3 = dot(flat3, W3); flat3 = clamp(g3 + (flat3 - g3) * 1.32, 0.0, 1.0); if (!skin) flat3 = max(flat3, vec3(0.09, 0.09, 0.12));
      vec2 cell2 = fract(mat2(0.7071, -0.7071, 0.7071, 0.7071) * px / 4.6) - 0.5; float size = smoothstep(0.62, 0.22, lum + head * 0.08) * 0.62, dots = smoothstep(size + 0.07, size - 0.07, length(cell2)) * step(0.04, size);
      out3 = mix(flat3, flat3 * vec3(0.6, 0.5, 0.62), dots); out3 = mix(out3, vec3(1.0), smoothstep(0.93, 0.96, lum) * 0.35); ${'out3 = mix(out3, out3 * 0.35, mark * (skin ? 0.35 : 0.8));'} outgoingLight = pow(out3, vec3(2.2));` },
  water: { line: 0.0017, color: 0x5a4a48, paint: `
      // Thin washes: color pools at the edges and in the shade, and the paper shows through.
      float blot = sin(P3.x * 23.0 + sin(P3.y * 17.0) * 2.0) * sin(P3.y * 21.0 + sin(P3.z * 26.0 + P3.x * 9.0) * 1.7); vec3 wash = mix(own, vec3(dot(own, W3)), 0.06); if (!skin) wash = mix(wash, vec3(0.5, 0.52, 0.6), 0.2);
      float load = (skin ? 0.6 : 0.68) + smoothstep(0.62, 0.3, lum) * 0.24 + smoothstep(0.45, 0.85, edge) * 0.24 + blot * 0.09 + (grain - 0.5) * 0.05 - smoothstep(0.7, 0.95, lum) * 0.22; load = clamp(load, 0.2, 1.05);
      out3 = mix(paper + 0.02, wash, load); out3 = mix(out3, wash * 0.62, mark * 0.55); outgoingLight = pow(clamp(out3, 0.0, 1.0), vec3(2.2));` },
  wire: { line: 0, color: 0, paint: `
      // A smooth net: rings along the body and lines around it, on a dark glass figure.
      vec3 q3 = vec3(abs(P3.x), P3.yz); float arm = armOf(P3) + step(0.02, alongOf(P3)) * step(0.17, q3.x) > 0.5 ? 1.0 : 0.0, al = alongOf(P3), ring = P3.y / 0.0275, turn = atan(q3.x, q3.z - (P3.y > 1.52 ? 0.02 : 0.0)) / 3.14159 * 11.0;
      if (P3.y > 1.52) ring = P3.y / 0.0165; else if (arm > 0.5) { ring = al / 0.0225; turn = atan(abs((q3.x - 0.185 + P3.y - 1.42) * 0.7071), P3.z) / 3.14159 * 5.0; } else if (P3.y < 0.86) { ring = P3.y / (P3.y < 0.1 ? 0.0175 : 0.0275); turn = atan(abs(q3.x - 0.095 - (0.92 - P3.y) * 0.1405), P3.z) / 3.14159 * 7.0; }
      vec2 net = vec2(ring, turn), fw = min(fwidth(net) * 1.1, vec2(0.45)), nl = abs(fract(net) - 0.5); nl = smoothstep(vec2(0.5) - fw, vec2(0.5) - fw * 0.35, nl); float line = max(nl.x, nl.y) * 0.8; ${'line = max(line, mark);'}
      vec3 tone = skin ? vec3(0.05, 0.075, 0.11) : mix(vec3(0.045, 0.06, 0.09), own, 0.3); tone += vec3(0.16, 0.21, 0.28) * edge * edge + lum * 0.05; out3 = mix(tone, mix(vec3(0.78, 0.89, 1.0), vec3(1.0), mark), line * 0.82); out3 = mix(out3, uHot * (0.62 + 0.5 * line), hots * 0.85); outgoingLight = pow(clamp(out3, 0.0, 1.0), vec3(2.2));` },
};
/** Adds the parts that every style shares to one of the renderer's own materials. */
function patch<M extends Material>(m: M, u: Uni, kind: Kind, style: Style): M {
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${kind === 'hair' ? `attribute float cap; uniform float uPuff; ${COMMON}` : VERT_HEAD}`);
    if (kind !== 'hair') s.vertexShader = s.vertexShader.replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nfloat grip = position.x > 0.0 ? uGrip.x : uGrip.y; if (dot(fist, fist) > 0.0) objectNormal = normalize(mix(objectNormal, fistN, grip));');
    s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vRest = position; ${kind === 'hair' ? 'vHeat = 0.0; vPart = 3.0 + cap; vTint = vec4(0.5, 0.5, 0.5, 0.0);' : 'vHeat = heat; vPart = part; vTint = tint; transformed += fist * grip;'} vNoise = sin(position.x * 71.0) * sin(position.y * 53.0 + position.z * 47.0);
      ${kind === 'cloth' ? `float low = position.y < uFit.x ? uFit.z * (0.35 + 0.65 * smoothstep(0.95, uCut.z, position.y)) : uFit.y * (0.45 + 0.55 * smoothstep(1.4, uCut.y, position.y));
      if (position.y < 0.22) low = max(low, 0.0065); transformed += normal * low;` : ''} ${swell}
      ${kind === 'line' ? 'transformed += normalize(normal) * uWide * (1.0 + 0.55 * vNoise) * (part > 0.5 && part < 1.5 ? 0.0 : 1.0) * (position.y > 1.56 && position.z > 0.045 && abs(position.x) < 0.058 ? 0.0 : 1.0);' : ''}`);
    if (kind === 'line') return;
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${COMMON}`).replace('#include <color_fragment>', `
      vec3 p = vRest; vec3 c = uSkin; float hot = smoothstep(0.1, 0.8, vHeat);
      ${kind === 'hair' ? `if (vPart > 3.5 && hairLine(p) < 0.0) discard; c = uHair * (0.86 + 0.16 * sin(atan(p.x, p.z + 0.02) * 46.0 + p.y * 18.0) * step(1.5, p.y));` : kind === 'cloth' ? `
      float w = wearOf(p); if (w < 0.5) discard;
      c = w > 1.5 ? uBottom : uTop; float ax = abs(p.x);
      float leg = 0.095 + (0.92 - p.y) * 0.1405; if (w > 1.5) { c = mix(c, uAccent, step(abs(p.z + 0.004), 0.006) * step(leg, ax) * step(uCut.z + 0.02, p.y)); }
      c *= 0.96 + 0.05 * vNoise; ` : `
      if (vPart > 1.5) { float sole = 1.0 - smoothstep(0.024, 0.026, p.y - p.z * 0.03); float sock = smoothstep(0.098, 0.1, p.y); c = mix(mix(uAccent * 0.92, uBottom, step(0.055, p.y - p.z * 0.1) * 0.0), vec3(0.93), sole); c = mix(c, p.y > uCut.z ? uBottom : vec3(0.9), sock); c = mix(c, uBottom, (1.0 - sole) * (1.0 - sock) * step(abs(p.z - 0.012 - p.y * 0.35), 0.009)); hot = 0.0; }
      else if (vPart > 0.5) { vec2 e = vec2(abs(p.x), p.y) - uEye.xy; float r = length(e) * (1.0 - 0.13 * uFem); c = vec3(0.93 - 0.1 * uFem); c = mix(vec3(0.24, 0.13, 0.07), c, smoothstep(0.0058, 0.0066, r)); c = mix(vec3(0.015), c, smoothstep(0.0024, 0.003, r)); c *= 1.0 - 0.45 * uFem * smoothstep(0.001, 0.0065, e.y); c = mix(vec3(1.0), c, smoothstep(0.0008, 0.0014, length(e - vec2(-0.0016, 0.0019)))); hot = 0.0; }
      else {
        vec2 f = vec2(abs(p.x), p.y - uEye.y); float brow = uFem * step(0.05, p.z);
        // Women get one clean, arched brow instead of the photo's.
        c = uSkin * mix(vec3(1.0), vTint.rgb * 2.0, 0.6 * (1.0 - brow * smoothstep(0.009, 0.014, f.y) * (1.0 - smoothstep(0.05, 0.06, f.y)))); c = mix(c, uHair * 0.8, vTint.a * 0.85 * (1.0 - brow));
        float bt = clamp((f.x - 0.0135) / 0.039, 0.0, 1.0), by = 0.0185 + 0.0062 * sin(min(bt * 1.45, 1.0) * 1.5708) - 0.0075 * bt * bt * bt;
        c = mix(c, uHair * 0.5, brow * 0.85 * smoothstep(0.0, 0.12, bt) * (1.0 - smoothstep(0.93, 1.0, bt)) * (1.0 - smoothstep(0.55, 1.0, abs(f.y - by) / (0.0032 * (1.0 - 0.6 * bt))))); if (uFem > 0.5 && p.z > 0.05) { vec2 e = vec2(abs(p.x), p.y) - uEye.xy; e.y += e.x * -0.22; float r = length(e * vec2(0.66, 1.25)); float lid = 1.0 - smoothstep(0.0098, 0.0118, r); c = mix(c, vec3(0.06, 0.035, 0.03), lid * smoothstep(-0.001, 0.0035, e.y) * 0.9); c = mix(c, c * vec3(0.72, 0.58, 0.55), (1.0 - smoothstep(0.011, 0.019, r)) * step(0.0, e.y) * 0.55); vec2 b = vec2(abs(p.x) - 0.046, (p.y - 1.63) * 1.3); c = mix(c, c * vec3(1.06, 0.72, 0.7), exp(-dot(b, b) / 0.00028) * 0.5); } float under = wearOf(p); if (under > 0.5) c = under > 1.5 ? uBottom : uTop; hot *= step(p.y, 1.5); }`}
      c = mix(c, uHot, hot * ${kind === 'cloth' ? '0.92' : '0.88'});
      ${style === 'studio' ? `c = ${kind === 'hair' ? 'vec3(0.17, 0.18, 0.2)' : kind === 'cloth' ? 'mix(w > 1.5 ? vec3(0.02) : vec3(0.075), uHot, hot)' : 'mix(vPart > 0.5 ? c : wearOf(p) > 0.5 ? vec3(wearOf(p) > 1.5 ? 0.02 : 0.075) : vec3(0.86, 0.84, 0.8) * mix(1.0, clamp(dot(c, vec3(0.34)) / dot(uSkin, vec3(0.34)), 0.1, 1.0), smoothstep(1.54, 1.57, p.y) * 0.8), uHot, hot)'};` : ''}
      diffuseColor.rgb = c${style === 'cartoon' ? ' * 0.86' : ''};`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\ntotalEmissiveRadiance += uHot * hot * 0.14;${style === 'real' || style === 'studio' ? ' { float rim = pow(1.0 - clamp(dot(normalize(vViewPosition), normal), 0.0, 1.0), 3.0); totalEmissiveRadiance += c * rim * 0.22; }' : ''}`);
    if (DRAWN[style]) s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `${marks(kind)}\n${DRAWN[style]!.paint}\n      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => `coach-${kind}-${style}`; return m;
}
const STEPS = () => { const t = new DataTexture(new Uint8Array([105, 170, 232, 232]), 4, 1, RedFormat); t.minFilter = t.magFilter = NearestFilter; t.needsUpdate = true; return t; };
/** One dressed, drawable coach. */
export class Model extends Group {
  private body: Pick<Body, 'geo' | 'setLevels' | 'dispose'>; private made: { geometry?: BufferGeometry; material: Material }[] = []; private grip = new Vector2(); private hotNow: Partial<Record<Muscle, number>> = {};
  private dpr = { value: 1 };
  constructor(readonly spec: Spec, skeleton: Skeleton) {
    super(); const { style } = spec, cut = CUT[spec.outfit], col = COLORS[spec.color], c = (h: string) => new Color(h), female = spec.sex === 'f';
    if (style === 'classic') { const b = makeClassic(spec.sex, spec.able), m = classicMaterial(spec.sex, c(GLOWS[spec.glow])), x = new SkinnedMesh(b.geo, m); this.body = b; x.bind(skeleton, new Matrix4()); x.frustumCulled = false; x.castShadow = x.receiveShadow = true; this.add(x); this.made.push({ material: m }); return; }
    const body = makeBody(spec.sex, spec.build, spec.able); this.body = body;
    const u: Uni = { uFem: { value: spec.sex === 'f' ? 1 : 0 }, uSkin: { value: c(SKINS[spec.skin]) }, uTop: { value: c(col[0]) }, uBottom: { value: c(col[1]) }, uAccent: { value: c(col[2]) }, uHair: { value: c(HAIR_COLORS[spec.tone]) }, uHot: { value: c(GLOWS[spec.glow]) }, uEye: { value: new Vector3(...(body.eye.slice(0, 3) as [number, number, number])) }, uCut: { value: new Vector4(cut.sleeve, cut.hem, cut.leg, cut.neck) }, uFit: { value: new Vector4(cut.waist, cut.loose * (female ? 0.7 : 1), cut.flare, cut.hem < cut.waist ? 1 : 0) }, uGrip: { value: this.grip }, uPuff: { value: 0 }, uWide: { value: DRAWN[style]?.line || 0.0032 }, uToon: { value: style === 'cartoon' ? 1 : 0 }, uPart: this.dpr };
    const add = (g: BufferGeometry, m: Material, own = false) => { const x = new SkinnedMesh(g, m); x.bind(skeleton, new Matrix4()); x.frustumCulled = false; x.castShadow = m.side !== BackSide; x.receiveShadow = !DRAWN[style] && m.side !== BackSide; this.add(x); this.made.push({ material: m, ...(own ? { geometry: g } : {}) }); return x; };
    const mat = (kind: Kind, rough: number) => patch(style === 'cartoon' ? new MeshToonMaterial({ gradientMap: STEPS() }) : new MeshStandardMaterial({ roughness: rough, metalness: 0 }), u, kind, style);
    add(this.body.geo, mat('body', style === 'studio' ? 0.62 : 0.56)); const wear = mat('cloth', 0.85); wear.side = DoubleSide; add(body.cloth, wear);
    const hair = makeHair(spec.hair, this.body.geo, spec.sex === 'f'); if (hair) { const m = mat('hair', 0.5); m.side = DoubleSide; add(hair, m, true); }
    if (style === 'cartoon' || DRAWN[style]?.line) { const ink = () => new MeshBasicMaterial({ color: DRAWN[style]?.color ?? 0x2a1a16, side: BackSide }); add(this.body.geo, patch(ink(), u, 'line', style)); if (hair) { const m = ink(); m.onBeforeCompile = (s) => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute float cap; uniform float uPuff; ${COMMON}`).replace('#include <begin_vertex>', `#include <begin_vertex>\n${swell}\nif (cap < 0.5 || hairLine(position) > 0.0) transformed += normalize(normal) * uWide;`); }; m.customProgramCacheKey = () => 'coach-hairline'; add(hair, m); } }
  }
  /** How far each hand is closed, 0 to 1. */
  hold(l: number, r: number) { this.grip.set(l, r); }
  /** The body's size and form at rest, for keeping hands out of it. */
  get shape(): Shape { if (!this.form) { const a = this.body.geo.attributes, part = a.part?.array, p = a.position.array; this.form = measure(p, a.skinIndex.array, a.skinWeight.array, (i) => (part ? part[i] === 0 : p[i * 3 + 1] > 0.09)); } return this.form; }
  private form?: Shape;
  ratio(v: number) { this.dpr.value = v; }
  setLevels(l: Partial<Record<Muscle, number>>) { this.hotNow = l; this.body.setLevels(l); }
  get levels() { return this.hotNow; }
  dispose() { for (const m of this.made) { m.geometry?.dispose(); const g = (m.material as MeshToonMaterial).gradientMap; g?.dispose(); m.material.dispose(); } this.body.dispose(); this.clear(); }
}
export type { Mesh };
