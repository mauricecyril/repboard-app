// The first two Repboard figures: a pale mannequin with painted-on kit. The data comes from scripts/build-body.ts.
import { BufferAttribute, BufferGeometry, Color, MeshStandardMaterial, Uint16BufferAttribute } from 'three';
import { shape, warm } from './body.ts';
import { CLASSIC, SCALE } from './classic-data.ts';
import type { Able } from '../engine/able.ts';
import type { Sex } from './figure.ts';
import type { Muscle } from '../data/exercises.ts';

const bytes = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
export function makeClassic(sex: Sex, able?: Able) {
  const D = CLASSIC[sex], geo = new BufferGeometry(), pos = Float32Array.from(new Int16Array(bytes(D.P).buffer), (v) => v * SCALE), SI = bytes(D.SI), SW = bytes(D.SW); if (able) shape(pos, SI, SW, able);
  geo.setAttribute('position', new BufferAttribute(pos, 3)); geo.setAttribute('normal', new BufferAttribute(Float32Array.from(new Int8Array(bytes(D.N).buffer), (v) => v / 127), 3));
  geo.setAttribute('skinIndex', new Uint16BufferAttribute(Array.from(SI), 4)); geo.setAttribute('skinWeight', new BufferAttribute(SW, 4, true));
  geo.setAttribute('heat', new BufferAttribute(new Float32Array(pos.length / 3), 1)); geo.setIndex(new BufferAttribute(new Uint16Array(bytes(D.I).buffer), 1)); if (able) geo.computeVertexNormals();
  return { geo, setLevels(l: Partial<Record<Muscle, number>>) { warm(geo, Object.entries(l) as [Muscle, number][], 'classic'); }, dispose() { geo.dispose(); } };
}
/** Clothing is painted from the rest position, so its edges stay crisp at any size. */
export function classicMaterial(sex: Sex, hot: Color) {
  const m = new MeshStandardMaterial({ color: 0xffffff, roughness: 0.62, metalness: 0 }), u = { uHot: { value: hot }, uBody: { value: new Color('#f1efe9') }, uKit: { value: new Color('#24272c') }, uHair: { value: new Color(sex === 'f' ? '#4a2c20' : '#2b2d33') }, uTop: { value: new Color('#555c66') }, uWoman: { value: sex === 'f' ? 1 : 0 } };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float heat; varying float vHeat; varying vec3 vRest;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvHeat = heat; vRest = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uHot, uBody, uKit, uHair, uTop; uniform float uWoman; varying float vHeat; varying vec3 vRest;')
      .replace('#include <color_fragment>', `
        float ax = abs(vRest.x), e = 0.004;
        float arm = step(0.36, ax);
        float shorts = (1.0 - arm) * smoothstep(-e, e, vRest.y - ax * 0.12 - mix(0.655, 0.155, uWoman)) * (1.0 - smoothstep(1.035 - e, 1.035 + e, vRest.y));
        float shoe = 1.0 - smoothstep(0.088, 0.094, vRest.y + vRest.z * 0.12);
        float sole = 1.0 - smoothstep(0.017, 0.021, vRest.y);
        float hair = smoothstep(1.688, 1.694, vRest.y - vRest.z * 0.42) * (1.0 - smoothstep(0.066, 0.072, vRest.z - (vRest.y - 1.70) * 0.45));
        // Leggings and a bun for her, shorts and a crop for him.
        hair = max(hair, uWoman * smoothstep(0.05, 0.054, -vRest.z) * step(1.7, vRest.y));
        float neck = 1.455 - 0.055 * smoothstep(0.13, 0.05, ax) - (vRest.z > 0.0 ? 0.035 * smoothstep(0.10, 0.0, ax) : 0.0);
        float top = smoothstep(1.03, 1.034, vRest.y) * (1.0 - smoothstep(neck, neck + 0.005, vRest.y)) * (1.0 - smoothstep(0.158, 0.163, ax - max(0.0, 1.40 - vRest.y) * 0.16));
        vec3 c = mix(uBody, uTop, top);
        c = mix(c, uKit, max(shorts, shoe)); c = mix(c, uBody, sole); c = mix(c, uHair, hair);
        c = mix(c, uHot, smoothstep(0.12, 0.75, vHeat) * (1.0 - shoe));
        diffuseColor.rgb = c;`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += uHot * smoothstep(0.3, 1.0, vHeat) * 0.16;');
  };
  m.customProgramCacheKey = () => 'coach-classic'; return m;
}
